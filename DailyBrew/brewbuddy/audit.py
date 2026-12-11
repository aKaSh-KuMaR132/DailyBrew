"""Quick health check for Brew Buddy.   python audit.py [path/to/cache.json]

Finds the problems that make the bot confidently answer from unfinished data:
  1. KB entries that still contain template placeholders (e.g. ⟨FILL: ...⟩)
  2. KB entries that use title:/keywords: instead of topic: (retriever ignores keywords)
  3. Cached answers that are just "I'm not sure" fallbacks (they get served forever)
  4. Facts that disagree between the KB and the product-page JSON (shelf life)
"""
import glob, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from retriever import parse, PLACEHOLDER          # same rule the bot uses at startup

def kb_files():
    return sorted(glob.glob(os.path.join(HERE, "kb", "*")))

print("== 1. KB entries with unfinished placeholders ==")
bad = []
for p in kb_files():
    e = parse(p)
    if PLACEHOLDER.search(e["text"]):
        bad.append(e["id"]); print(f"  {e['id']}: {e['text'][:100]}...")
print(f"  -> {len(bad)} of {len(kb_files())} entries are unfinished (bot now skips them)\n")

print("== 2. KB entries not using the 'topic:' field ==")
odd = [parse(p)["id"] for p in kb_files() if not parse(p)["topic"]]
print(f"  -> {len(odd)} entries have no topic (retriever ignores title:/keywords:): {', '.join(odd) or 'none'}\n")

print("== 3. Cache: 'not sure' answers stored as if they were real answers ==")
cache_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "cache.json")
FALLBACK = re.compile(r"not sure|connect you|connect me|don.?t have that information", re.I)
try:
    raw = open(cache_path, "rb").read()
    try:
        data = json.loads(raw.decode("utf-8"))
    except UnicodeDecodeError:
        print("  (file is not UTF-8 - old Windows-encoding bug; reading as cp1252)")
        data = json.loads(raw.decode("cp1252", errors="replace"))
    entries = data.get("entries", data) if isinstance(data, dict) else {}
    if "kb_hash" in data: print(f"  (new-format cache, kb_hash={data['kb_hash']})")
    fb = {k: v for k, v in entries.items() if FALLBACK.search(v)}
    for k, v in list(fb.items())[:5]:
        print(f"  '{k}' -> {v[:80]}")
    print(f"  -> {len(fb)} of {len(entries)} cached answers are fallbacks that would be repeated forever\n")
except FileNotFoundError:
    print("  no cache file\n")

print("== 4. Shelf life after opening: KB vs product page ==")
kb_days = set()
for p in kb_files():
    e = parse(p)
    if "once opened" in e["text"].lower():
        kb_days |= set(re.findall(r"within (\d+) days", e["text"]))
web = set()
for p in glob.glob(os.path.join(HERE, "..", "webPage", "products", "*.json")):
    web |= set(re.findall(r"finish within (\d+) days|consume within (\d+) days", open(p, encoding="utf-8").read()))
web = {a or b for a, b in web}
print(f"  KB says {sorted(kb_days)} days, product pages say {sorted(web)} days ->",
      "MISMATCH, decide the true number" if kb_days != web else "ok")
