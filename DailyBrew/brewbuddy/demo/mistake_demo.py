"""Video demo: the mistake and the fix.   python demo/mistake_demo.py   (no API key needed)

Shows exactly what knowledge the chatbot would hand to the LLM for an allergen / dairy question,
BEFORE the fix (unfinished KB entries are used) and AFTER (they are skipped)."""
import os, re, sys
os.environ["DRY_RUN"] = "1"
HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(HERE, ".."))
import retriever, brewbuddy

QUESTIONS = ["Does the Mocha cold brew contain dairy?", "Is the Classic sweetened?", "Do you deliver to Pune?"]

def show(title, kb):
    print(f"\n===== {title} =====")
    for q in QUESTIONS:
        hits = kb.search(brewbuddy.normalize(q), 1)
        print(f"\nQ: {q}")
        if hits:
            score, e = hits[0]
            print(f"   top KB entry sent to the LLM: [{e['id']}] (score {score})")
            print(f"   text: {e['text'][:150]}")
        else:
            print("   no KB entry -> bot says 'not sure, connecting you to support'")

old_rule = retriever.PLACEHOLDER
retriever.PLACEHOLDER = re.compile(r"(?!x)x")            # a rule that never matches = the OLD behaviour
show("BEFORE the fix: unfinished entries are used", retriever.KB(os.path.join(HERE, "..", "kb")))
retriever.PLACEHOLDER = old_rule
show("AFTER the fix: unfinished entries are skipped", retriever.KB(os.path.join(HERE, "..", "kb")))
