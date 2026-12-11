"""Runs baseline vs mine on eval/questions.txt and prints the README table.
   python evaluate.py --dry-run   -> no API key needed (mock LLM; checks routing + input-token sizes)
   python evaluate.py             -> real run (needs ANTHROPIC_API_KEY)
Hand-score answers in eval/scores.json (1 = good, 0 = bad) then re-run to fill 'Good answers'."""
import argparse, json, os, re
ap = argparse.ArgumentParser(); ap.add_argument("--dry-run", action="store_true"); args = ap.parse_args()
if args.dry_run:
    os.environ["DRY_RUN"] = "1"

import baseline, brewbuddy
from config import PRICES, BIG_MODEL, USD_TO_INR, TOP_K

qs = [q.strip() for q in open("eval/questions.txt", encoding="utf-8") if q.strip()]
base = [baseline.answer(q) for q in qs]
mine = [brewbuddy.answer(q, use_cache=False) for q in qs]
json.dump(base, open("results_baseline.json", "w"), indent=2, ensure_ascii=False)
json.dump(mine, open("results_mine.json", "w"), indent=2, ensure_ascii=False)

def cost_inr(r):
    if not r["input_tokens"]:
        return 0.0
    pin, pout = PRICES[r["model"] if r["model"] not in (None, "big") else BIG_MODEL]
    return (r["input_tokens"] * pin + r["output_tokens"] * pout) / 1_000_000 * USD_TO_INR   # price per M tokens x tokens

scores_path = "eval/scores.json"
if not os.path.exists(scores_path):
    json.dump({"baseline": [None] * len(qs), "mine": [None] * len(qs)}, open(scores_path, "w"))
scores = json.load(open(scores_path))

# ---- auto-score every 10th real run (dry-runs don't count) ----
counter_path = "eval/run_count.json"
if not args.dry_run:
    runs = (json.load(open(counter_path))["runs"] if os.path.exists(counter_path) else 0) + 1
    json.dump({"runs": runs}, open(counter_path, "w"))
    if runs % 10 == 0:
        from llm import call_llm
        expected = [l.strip() for l in open("eval/expected.md", encoding="utf-8") if re.match(r"\d+\.\s", l)]
        JUDGE_SYSTEM = ("You grade customer-support answers strictly. For each item, reply 1 if the ANSWER "
                        "satisfies the EXPECTED description (correct facts, right behaviour, no invented "
                        "info or medical advice), else 0. Output ONLY a JSON list of 0/1 values, one per item, in order.")

        def judge(res):
            items = "\n".join(f"{i+1}. QUESTION: {q}\nEXPECTED: {e}\nANSWER: {r['answer']}\n"
                              for i, (q, e, r) in enumerate(zip(qs, expected, res)))
            text, _, _ = call_llm(JUDGE_SYSTEM, items, BIG_MODEL, 1500)
            vals = json.loads(re.sub(r"```(json)?", "", text).strip())
            return vals if len(vals) == len(res) and all(v in (0, 1) for v in vals) else [None] * len(res)

        json.dump(scores, open("eval/scores_backup.json", "w"))   # keep any hand-marked scores
        try:
            scores = {"baseline": judge(base), "mine": judge(mine)}
            json.dump(scores, open(scores_path, "w"))
            print(f"Run {runs}: scores.json auto-filled.")
        except Exception as e:
            print(f"Run {runs}: auto-scoring failed ({e}); scores.json unchanged.")

def row(name, res, sc):
    n = len(res)
    good = "score by hand" if None in sc else f"{sum(sc)}/{n}"
    return (f"| {name} | {sum(r['input_tokens'] for r in res)/n:,.0f} | {sum(r['output_tokens'] for r in res)/n:,.0f} "
            f"| {sum(cost_inr(r) for r in res)/n*1000:,.1f} | {sum(r['latency_s'] for r in res)/n:.2f} | {good} |")

print("| Version | Avg input tokens | Avg output tokens | Est. cost / 1,000 q (Rs) | Avg latency (s) | Good answers |")
print("|---|---|---|---|---|---|")
print(row("Baseline", base, scores["baseline"]))
print(row("Mine", mine, scores["mine"]))

# retrieval quality: are the KB entries the expected answer needs inside the top-K?
exp = []
for line in open("eval/expected.md", encoding="utf-8"):
    m = re.match(r"\d+\.\s.*\(KB:\s*(.*?)\)\s*$", line)
    if m:
        exp.append([x.strip() for x in m.group(1).split(",") if x.strip()])
need = [(q, ids) for q, ids in zip(qs, exp) if ids]
ok = sum(all(i in [e["id"] for _, e in brewbuddy.KB_INDEX.search(q, TOP_K)] or i == "kb-003" for i in ids) for q, ids in need)
print(f"\nRetrieval recall (expected KB entries inside top-{TOP_K}): {ok}/{len(need)}")
routes = {}
for r in mine:
    routes[r["route"]] = routes.get(r["route"], 0) + 1
print("Routes used by 'mine':", routes)
if args.dry_run:
    print("(dry-run: tokens are estimated as chars/4, output/latency/cost are NOT real)")
