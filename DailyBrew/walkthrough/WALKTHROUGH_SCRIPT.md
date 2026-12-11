# Video walkthrough script (5 minutes max)

Flip to the matching slide, read the card for 2-3 seconds, then switch to the demo. Speaker notes in the .pptx hold the same text.

## 0:00 Title card
Say who you are and what you will show.

## 0:15 - 1:00  Step 1: The product page, built from a JSON file
**Say:** This is the Daily Brew Classic Cold Brew page. Nothing here is typed into the HTML - the price, benefits, FAQs and reviews are all read from one JSON file.

**Do on screen:**
- Open the page (cd webPage, python -m http.server 8080, open localhost:8080).
- Scroll once top to bottom: price/MRP, benefits, ingredients, serve steps, FAQs, reviews.
- Split screen or switch to products/classic-cold-brew.json and point at 'price': 540.

## 1:00 - 1:40  Step 2: Same template, second product + offer banner
**Say:** Click Hazelnut - different content, same template. The offer banner at the top is driven by offer.json with a start and end date. If I move the end date into the past and refresh, the banner hides itself.

**Do on screen:**
- Click the Hazelnut tab (then Caramel/Mocha quickly).
- Open config/offer.json, set endDate to 2025-01-01T00:00:00+05:30, refresh: banner gone.
- Put the original date back (2027-01-31) so the page is restored.

## 1:40 - 2:00  Step 3: Mobile-first at 375 px
**Say:** The page is mobile-first. At 375 pixels everything stacks in one column, the FAQs are tap-to-open and nothing scrolls sideways.

**Do on screen:**
- F12 → toggle device toolbar → width 375.
- Scroll the page once; open one FAQ.

## 2:00 - 2:50  Step 4: Brew Buddy, the support chatbot
**Say:** Brew Buddy answers from a knowledge base. Instead of sending all 32 entries on every call, it retrieves only the top 3, and cheap rules handle small talk, order-status and off-topic questions with zero tokens.

**Do on screen:**
- Terminal 1: cd brewbuddy && python server.py (needs GEMINI_API_KEY in .env).
- In the widget on the page ask the three questions on the card.
- Mention the layers: cache → rules → retrieval (BM25) → small/big model routing.

## 2:50 - 3:35  Step 5: Results table (Part B)
**Say:** Here is the baseline - every call sends the whole knowledge base - against my version. I'll be clear about what is measured: these token numbers are from a dry run, the cost and quality columns come from the real run with my Gemini key.

**Do on screen:**
- Run: python evaluate.py (real run) and show the printed table, or open README.md results section.
- Point at the input-token drop (~1,900 → ~230 in the dry run).
- Be upfront about the miss: the 'flavours and price' question does not retrieve kb-010 in the top 3.

## 3:35 - 4:35  Step 6: One mistake the AI made, that I caught
**Say:** While reviewing the knowledge base I found the AI had left template placeholders in six entries - including allergen and dairy facts. Retrieval ranked the unfinished dairy entry first, so that half-empty text would have been the 'source of truth' handed to the model for an allergy question.

**Do on screen:**
- Terminal: python audit.py demo/cache_before_fix.json  (shows 6 unfinished entries + 23 cached 'not sure' answers).
- Terminal: python demo/mistake_demo.py  (BEFORE vs AFTER, no API key needed).
- Show retriever.py: the PLACEHOLDER rule and the startup warning.

## 4:35 - 5:00  Step 7: Releasing it safely (bonus)
**Say:** To release on a live store: preview first, test the banner dates and the 375-pixel layout, roll out to a small share of traffic, and keep the old version one flag-flip away. A banner problem needs no code deploy - just set enabled to false.

**Do on screen:**
- Show the 'Safe release notes' section at the bottom of webPage/README.md.
- End by thanking the viewer.

## The mistake scenario (Step 6) in detail
**What happened:** the AI wrote six knowledge-base entries (`kb-020` to `kb-025`) with template markers it never filled in, e.g. `Mocha: ⟨FILL: contains dairy? yes/no⟩`. The bot's rule is "answer ONLY from the entries below", so for *"Does the Mocha cold brew contain dairy?"* the highest-scoring entry (score 8.3) was that unfinished text. For an allergen/dairy question that is a safety problem.

**How to show it (about 60 seconds):**
1. `cd brewbuddy` then `python audit.py demo/cache_before_fix.json` - shows 6 unfinished entries and 23 of 70 cached answers that are just "I'm not sure".
2. `python demo/mistake_demo.py` - BEFORE: top entry for the Mocha dairy question is the `⟨FILL⟩` text. AFTER: unfinished entries are skipped, and *"Do you deliver to Pune?"* now ends in the support hand-over.
3. Open `retriever.py`, point at `PLACEHOLDER = re.compile(...)` and the startup warning.

**What you say about the fix:** retrieval now refuses unfinished entries; "not sure" answers are no longer cached (and the cache resets when the KB changes); `audit.py` makes it a one-command check. Then be honest about what is left: the real facts (dairy, sweetness, delivery cities...) still have to be filled in by a person.

**Be truthful in the video:** say how *you* found it (reading the KB files, or running `audit.py`). Do not say you caught it earlier than you did.

**Alternative mistakes if you prefer (all verified in this project):**
- Cache stores "I'm not sure" forever (`audit.py` section 3).
- Shelf life disagrees: bot says 7 days after opening (kb-001) but the product page says 3 days (`audit.py` section 4). Decide the true number, then fix both.

## Before you record - checklist
- Put your real Gemini key in `brewbuddy/.env` and run `python evaluate.py` once so the results table has real cost/latency numbers (currently only the dry-run token estimates exist). Then mark answers 1/0 in `eval/scores.json` and re-run.
- Fill in `kb-020` to `kb-025`, or say in the video that they are intentionally skipped until the facts are confirmed.
