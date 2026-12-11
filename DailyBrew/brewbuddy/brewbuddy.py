"""Brew Buddy, cheaper version.
Layers, cheapest first:
  1. cache            -> repeated question: 0 tokens
  2. order-status     -> fixed hand-over message: 0 tokens
  3. no KB match      -> fixed "not sure / off-topic" message: 0 tokens
  4. retrieval (BM25) -> send only top-K KB entries (main saving)
  5. routing          -> small model by default; big model for medical / upset customers
"""
import json, os, re, time
from config import *
from llm import call_llm
from retriever import KB, tokens
import json, os, re, time, difflib, hashlib

_HERE = os.path.dirname(os.path.abspath(__file__))
KB_INDEX = KB(os.path.join(_HERE, "kb"))
CACHE_FILE = os.environ.get("BREW_CACHE_FILE", os.path.join(_HERE, "cache.json"))

# Cache rules (fix for the "stale / poisoned cache" bug):
#  1. The cache is tied to a fingerprint of the KB + system prompt. Edit the KB -> old answers are dropped.
#  2. "I'm not sure / connect you to support" replies are NEVER cached (they would be served forever,
#     even after the KB gets the missing fact).
#  3. Always read/write as UTF-8 (the old code used the OS default and broke on non-Windows machines).
FALLBACK = re.compile(r"not sure|connect you|connect me|don.?t have that information", re.I)

def _kb_fingerprint():
    h = hashlib.sha256(SYSTEM.encode("utf-8"))
    for e in KB_INDEX.entries:
        h.update(json.dumps(e, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    return h.hexdigest()[:16]

def _load_cache():
    try:
        with open(CACHE_FILE, encoding="utf-8") as f:
            data = json.load(f)
        if data.get("kb_hash") == _kb_fingerprint() and isinstance(data.get("entries"), dict):
            return data["entries"]
    except (OSError, ValueError):       # missing, wrong encoding, or old format -> start clean
        pass
    return {}

def _save_cache():
    with open(CACHE_FILE, "w", encoding="utf-8") as f:
        json.dump({"kb_hash": _kb_fingerprint(), "entries": _cache}, f, ensure_ascii=False, indent=1)

SYSTEM = """You are Brew Buddy, the friendly assistant for Daily Brew coffee.
Answer ONLY using the knowledge base entries below. If the answer is not in them, say you are not sure and offer to connect the customer to the support team.
Never give medical advice; for health questions tell them to consult their doctor.
Reply in the customer's own language (English, Hinglish...) in 2-4 short sentences. If the customer is upset, apologise first.
KNOWLEDGE BASE:
{kb}
"""

_cache = _load_cache()

MEDICAL = re.compile(r"pregnan|garbh|heart|blood pressure|\bbp\b|diabet|medic|doctor|dawai|tablet|breastfeed|anxiety|asthma|ulcer|reflux|health|allerg", re.I)
ANGRY = re.compile(r"worst|terrible|useless|pathetic|scam|fraud|refund|furious|disgust|unacceptable|cheat|!!|leak", re.I)
ORDER_STATUS = re.compile(
    r"(hasn.?t|has not|have not|haven.?t|not|never|nahi|nahin)\s+(yet\s+)?(arrived|come|delivered|received|aaya|mila)"
    r"|where.{0,20}order|order status|track(ing)?\b|kab aayega|late delivery|delayed", re.I)

ORDER_MSG = ("I'm sorry your order hasn't reached you yet. Please share your order number and "
             "I'll hand this over to our support team, who can check the status for you.")
NO_MATCH_MSG = ("I'm not sure about that one. I can help with Daily Brew questions (brewing, storage, "
                "caffeine, flavours, offers, orders). Would you like me to connect you with our support team?")

# Questions the KB could not answer are logged here (review weekly, then extend the KB)
MISS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "misses.txt")

# ---- Small talk: fixed replies, 0 tokens ----
CAPABILITIES = ("I can help with Daily Brew questions: brewing, storage, caffeine, flavours, "
                "offers and your order. What would you like to know?")

SMALL_TALK = [
    (re.compile(r"(hi+|hello+|hey+|hola|namaste|namaskar|good (morning|afternoon|evening))( there| buddy| brew buddy)?"),
     "Hi, I'm Brew Buddy! " + CAPABILITIES),
    (re.compile(r"(how are you|how r u|kaise ho|kya haal hai|what s up|whats up|sup)"),
     "Doing great, thanks for asking! " + CAPABILITIES),
    (re.compile(r"(who are you|what are you|what is your name|what s your name|whats your name|what can you do|help|can you help me|i need help)"),
     "I'm Brew Buddy, the Daily Brew assistant. " + CAPABILITIES),
    (re.compile(r"(thanks?|thank you|thank you so much|thanks a lot|thx|ty|shukriya|dhanyavaad)( brew buddy| buddy)?"),
     "You're welcome! Anything else I can help with?"),
    (re.compile(r"(ok|okay|k|cool|great|nice|got it|fine|theek hai|thik hai|acha|accha)"),
     "Great! Let me know if you have any other questions."),
    (re.compile(r"(bye|bye bye|goodbye|see you|see ya|alvida|tata)"),
     "Bye! Enjoy your cold brew."),
]

# ---- Query normalizer: spelling + Hinglish (used for retrieval only) ----
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

BASE_VOCAB = {
    "brew", "cold", "coffee", "caffeine", "hazelnut", "caramel", "mocha", "classic", "flavour", "flavor",
    "storage", "store", "fridge", "refrigerate", "expiry", "shelf", "opened", "opening", "bottle",
    "pregnant", "pregnancy", "diabetes", "sugar", "vegan", "milk", "water", "serve", "pack", "price",
    "offer", "discount", "coupon", "delivery", "shipping", "order", "refund", "return", "payment",
    "ingredients", "arabica", "calories", "strength", "recipe", "healthy", "allergy", "doctor",
}

HINGLISH = {
    "kitna": "how long how much", "kitne": "how many", "kitni": "how much", "din": "days", "dino": "days",
    "chalega": "last", "chalta": "last", "tikega": "last", "kab": "when", "kaise": "how", "kya": "what",
    "kahan": "where", "kyun": "why", "kyu": "why", "banaye": "make", "banao": "make", "banana": "make",
    "banau": "make", "rakhe": "store", "rakho": "store", "rakhna": "store", "thanda": "cold", "thandi": "cold",
    "garam": "hot", "kimat": "price", "keemat": "price", "daam": "price", "dam": "price", "kharidna": "buy",
    "milega": "available", "milta": "available", "chahiye": "need", "cheeni": "sugar", "chini": "sugar",
    "doodh": "milk", "paani": "water", "kaafi": "coffee", "swaad": "taste", "svaad": "taste",
    "nuksan": "harmful side effects", "fayda": "benefits", "wapas": "return refund", "paisa": "refund money",
    "bhejna": "delivery", "pahuchega": "delivery", "kitni der": "how long", "khatam": "expiry",
}

def _load_vocab():
    words = set(BASE_VOCAB)
    kb_dir = os.path.join(BASE_DIR, "kb")
    if os.path.isdir(kb_dir):
        for name in os.listdir(kb_dir):
            try:
                with open(os.path.join(kb_dir, name), encoding="utf-8") as f:
                    words.update(re.findall(r"[a-z]{4,}", f.read().lower()))
            except (OSError, UnicodeDecodeError):
                pass
    return words

VOCAB = _load_vocab()
VOCAB_LIST = sorted(VOCAB)

def normalize(q):
    out = []
    for w in re.findall(r"[a-z0-9]+", q.lower()):
        if w in HINGLISH:
            out.append(w)
            out.extend(HINGLISH[w].split())
        elif len(w) >= 5 and w not in VOCAB:
            m = difflib.get_close_matches(w, VOCAB_LIST, n=1, cutoff=0.8)
            out.append(m[0] if m else w)
        else:
            out.append(w)
    return " ".join(out)

def _small_talk(q):
    t = " ".join(re.sub(r"[^\w\s]", " ", q.lower()).split())
    for pat, reply in SMALL_TALK:
        if pat.fullmatch(t):
            return reply
    return None

def _log_miss(q):
    try:
        with open(MISS_FILE, "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%d %H:%M')}\t{q.strip()}\n")
    except OSError:
        pass  # logging must never break the chat reply

def _upset(q):
    letters = [c for c in q if c.isalpha()]
    shouting = len(letters) > 12 and sum(c.isupper() for c in letters) / len(letters) > 0.5
    return bool(ANGRY.search(q)) or shouting

def _result(q, text, tin, tout, start, model, route, ids):
    return {"question": q, "answer": text, "input_tokens": tin, "output_tokens": tout,
            "latency_s": round(time.time() - start, 2), "model": model, "route": route, "kb_ids": ids}

def answer(question, use_cache=True):
    start = time.time()

    reply = _small_talk(question)
    if reply:
        return _result(question, reply, 0, 0, start, None, "small-talk", [])

    norm = normalize(question)
    probe = question + " " + norm          # rules see both the raw and the corrected text
    upset, medical = _upset(question), bool(MEDICAL.search(probe))
    key = " ".join(sorted(set(tokens(norm))))

    if use_cache and key in _cache and not upset:
        return _result(question, _cache[key], 0, 0, start, None, "cache", [])

    if ORDER_STATUS.search(probe) and not upset:
        return _result(question, ORDER_MSG, 0, 0, start, None, "order-handover", ["kb-004"])

    hits = KB_INDEX.search(norm, TOP_K)
    if not medical and (not hits or hits[0][0] < MIN_SCORE):
        _log_miss(question)
        return _result(question, NO_MATCH_MSG, 0, 0, start, None, "no-match", [])

    entries = [e for _, e in hits]
    if medical and not any(e["id"] == "kb-003" for e in entries):
        entries.insert(0, KB_INDEX.get("kb-003"))          # safety rule is always included
    kb_text = "\n".join(f"[{e['id']}] ({e['topic']}) {e['text']}" for e in entries)

    big = medical or upset
    model = BIG_MODEL if big else SMALL_MODEL
    text, tin, tout = call_llm(SYSTEM.format(kb=kb_text), question, model, MAX_OUTPUT_TOKENS)

    if use_cache and not upset and text and not FALLBACK.search(text):
        _cache[key] = text
        _save_cache()
    return _result(question, text, tin, tout, start, model, "llm-big" if big else "llm-small", [e["id"] for e in entries])

if __name__ == "__main__":
    qs = [q.strip() for q in open("eval/questions.txt", encoding="utf-8") if q.strip()]
    out = [answer(q, use_cache=False) for q in qs]
    json.dump(out, open("results_mine.json", "w"), indent=2, ensure_ascii=False)
    print("done:", len(out))