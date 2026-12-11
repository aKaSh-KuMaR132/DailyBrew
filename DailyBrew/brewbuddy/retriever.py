"""Tiny BM25 retriever (no dependencies) with Hinglish -> English term mapping."""
import glob, math, re, sys
from collections import Counter

STOP = set("a an the is are was of to in on for and or my me i do does can how what it this that with be at by from you your we our there any right now so if".split())

# Hinglish / common variants -> KB vocabulary
SYN = {
    "kitne": "how long", "kitna": "how much", "din": "days", "chalega": "last fresh", "chalta": "last fresh",
    "rakhna": "store", "rakhein": "store", "rakhe": "store", "kaise": "how", "banaye": "make",
    "banau": "make", "banate": "make", "bottle": "bottle", "khulne": "opened", "khol": "opened",
    "paise": "price cost", "daam": "price cost", "kimat": "price cost", "kitne": "how long",
    "dawai": "medicine", "garbh": "pregnancy", "pregnant": "pregnancy", "nahi": "not", "aaya": "arrived",
    "mila": "arrived", "kab": "when", "kya": "what", "mein": "in", "hota": "has", "hoti": "has",
    "discount": "offer", "coupon": "offer", "promo": "offer", "code": "offer code",
    "flavour": "flavours", "flavor": "flavours", "taste": "flavours", "allergic": "allergy allergen",
    "nuts": "nut", "nut": "nut allergen", "refrigerator": "fridge", "chilled": "fridge",
    "expire": "last fresh", "expiry": "last fresh", "shelf": "fresh last", "stays": "last",
    "lasts": "last", "keep": "store", "beans": "beans", "grounds": "beans",
}

def stem(w):
    for suf in ("ing", "ed", "es", "s"):
        if len(w) > 4 and w.endswith(suf):
            return w[: -len(suf)]
    return w

def tokens(text):
    out = []
    for w in re.findall(r"[a-z0-9]+", text.lower()):
        for x in SYN.get(w, w).split():
            if x not in STOP:
                out.append(stem(x))
    return out

PLACEHOLDER = re.compile(r"[\u27e8\u27e9]|<FILL|\bTODO\b|confirm this")   # unfinished KB text, e.g. ⟨FILL: ...⟩

def parse(path):
    d = {"id": "", "topic": "", "text": ""}
    for line in open(path, encoding="utf-8"):
        for key in d:
            if line.startswith(key + ":"):
                d[key] = line.split(":", 1)[1].strip()
                break
    return d

class KB:
    def __init__(self, folder="kb"):
        all_entries = [parse(p) for p in sorted(glob.glob(f"{folder}/*"))]
        # Safety: never let the bot read (and guess from) an unfinished entry. Skipped entries are
        # reported; the questions they would answer fall through to the "connect you to support" reply.
        self.skipped = [e["id"] for e in all_entries if PLACEHOLDER.search(e["text"])]
        if self.skipped:
            print(f"[KB] WARNING: {len(self.skipped)} entries have unfilled placeholders and are NOT used: "
                  f"{', '.join(self.skipped)}  (run: python audit.py)", file=sys.stderr)
        self.entries = [e for e in all_entries if e["id"] not in self.skipped]
        self.docs = [tokens(e["topic"] + " " + e["topic"] + " " + e["text"]) for e in self.entries]
        self.N = len(self.docs)
        self.avg = sum(len(d) for d in self.docs) / max(1, self.N)
        df = Counter(t for d in self.docs for t in set(d))
        self.idf = {t: math.log(1 + (self.N - n + 0.5) / (n + 0.5)) for t, n in df.items()}

    def get(self, kb_id):
        return next((e for e in self.entries if e["id"] == kb_id), None)

    def search(self, query, k=3, k1=1.5, b=0.75):
        q = tokens(query)
        scored = []
        for e, d in zip(self.entries, self.docs):
            tf = Counter(d)
            s = 0.0
            for t in set(q):
                if t in tf:
                    s += self.idf[t] * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * len(d) / self.avg))
            if s > 0:
                scored.append((round(s, 3), e))
        return sorted(scored, key=lambda x: -x[0])[:k]
