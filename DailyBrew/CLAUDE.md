# Daily Brew: project context for AI coding tools

(Written at the end of the project, from what the project actually needs. It is the context to give an AI tool when working here.)

## What this repo is
A take-home project for a fictional D2C cold-brew brand.
- `webPage/` - product page section (plain HTML/CSS + React via CDN, no build step). Content comes from JSON.
- `brewbuddy/` - Python support chatbot "Brew Buddy" (Gemini), optimised to cost less than a baseline that sends the whole knowledge base.
- `walkthrough/` - slide deck + script for the 5-minute silent screen recording.

## How to run
- Page: `cd webPage && python -m http.server 5500` then open http://localhost:5500 (never open index.html by double-click, the JSON fetches fail).
- Bot API: `cd brewbuddy && pip install -r requirements.txt`, copy `.env.example` to `.env` and add `GEMINI_API_KEY`, then `python server.py` (port 8000).
- Evaluation: `python evaluate.py --dry-run` (no key, estimated tokens) or `python evaluate.py` (real, costs a few paise).
- Health check: `python audit.py` - lists unfinished KB entries, stale cache answers, KB-vs-page fact mismatches.
- Deck: `cd walkthrough && node build_deck.js` (needs pptxgenjs).

## Structure and conventions
- Page content lives ONLY in `webPage/products/*.json` and `webPage/config/offer.json`. Do not hard-code product text in `App.jsx`.
- Banner logic: `OfferBanner` in `App.jsx` compares now with `startDate`/`endDate` (ISO with +05:30) and `enabled`.
- Bot pipeline order in `brewbuddy.py`: small talk -> cache -> order-status hand-over -> BM25 retrieval (`retriever.py`) -> no-match reply -> small/big model routing (`config.py`). Cheap, free paths come first.
- Knowledge base: one file per fact in `brewbuddy/kb/` with `id:`, `topic:`, `text:`. Entries marked `[P]` are placeholders for real policy.
- All provider calls go through `llm.py`. Money values are Rs; prices live in `config.py`.
- Python 3.11+, files read/written as UTF-8.

## What NOT to do
- Never commit `.env` or any API key. Use `.env.example`.
- Never leave `⟨FILL⟩`, `?`, or "confirm this" text in a KB entry. The retriever skips such entries on purpose; fill in real facts instead.
- Do not cache "I'm not sure" / hand-over replies.
- Do not invent facts (allergens, dairy, delivery areas, offers, shelf life). If unknown, the bot must hand over to support.
- Do not give medical advice in bot answers; medical/allergy words must pull in `kb-003`.
- Do not change retrieval scoring (e.g. indexing `keywords:`) without re-running `evaluate.py` and comparing recall.
- Do not call the real LLM in tests; use `DRY_RUN=1` or stub `call_llm`.

## Known open items
- Shelf life after opening: KB says 7 days, product pages say 3. A human must decide.
- `kb-020`..`kb-025` need real facts.
- Real-run numbers in `brewbuddy/README.md` must be filled from `python evaluate.py`.
