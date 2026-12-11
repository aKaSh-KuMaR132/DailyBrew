# Brew Buddy: cheaper and better

## Run
```bash
pip install -r requirements.txt     # includes google-genai and python-dotenv
python evaluate.py --dry-run        # no key: checks routing + input-token sizes
python evaluate.py                  # real run -> results_baseline.json, results_mine.json + table
python server.py                    # API for the website widget on :8000
```

### API key (Google Gemini)
The LLM provider is **Google Gemini** (`google-genai` SDK), wired in one place: `llm.py`.
1. Create a key at https://aistudio.google.com/apikey
2. Put it in a `.env` file in the project root (next to `llm.py`):
   ```
   GEMINI_API_KEY=your-key-here
   ```
3. `llm.py` loads this file automatically, so every script (`server.py`, `evaluate.py`, `baseline.py`, `brewbuddy.py`) picks it up. `GOOGLE_API_KEY` also works.
4. Never put the key in the React code, and keep `.env` out of git (add it to a `.gitignore` in the project root).

If you keep the file under a different name (for example `setup.env`), change the filename in the `load_dotenv(...)` line in `llm.py`.

### Setup notes
- Edit `config.py` first: set `BIG_MODEL` and the small-model constant to **Gemini model ids** (for example `gemini-2.5-flash`; check Google's model list for current names). Claude model names will fail.
- Model **prices** and the USD→INR rate in `config.py` are placeholders. Replace them with Gemini's current pricing.
- Install packages into the interpreter the project actually runs with. For the embedded Python:
  ```
  <path-to>\python-3.14.10-embed-amd64\python.exe -m pip install google-genai python-dotenv
  ```
  In `python314._pth`, `import site` must not be commented out, otherwise installed packages are not found.

## What I chose and why
**Main change: retrieval (BM25, no dependencies).** The baseline sends all KB entries on every call, so cost grows with every entry
we add. Retrieval sends only the top 3, so cost stays flat as the KB grows. I added three cheap layers on top (bonus):
1. **Cache** for repeated/near-identical questions (0 tokens).
2. **Order-status shortcut**: "my order hasn't arrived" gets the fixed hand-over message, no LLM.
3. **No-match shortcut**: if nothing in the KB matches (e.g. "Who won the IPL?") send the fixed "not sure / connect you to support" message.
4. **Routing**: small model by default; big model only for medical/allergy questions and upset customers.

Safety: medical/allergy words always force `kb-003` ("consult your doctor, never give medical advice") into the prompt.
My system prompt is slightly different from the baseline (adds "reply in the customer's language, 2–4 sentences, apologise if upset") and output is capped at 300 tokens, so
output-token savings come from both the prompt and the cap.

**Gemini-specific note:** on Gemini 2.5-style models, `max_output_tokens` also covers internal "thinking" tokens, and thinking tokens are billed as output. `llm.py` therefore counts `candidates_token_count + thoughts_token_count` as output tokens. If answers come back cut off or empty with the 300-token cap, raise the cap or limit thinking (for example `thinking_budget` in the generation config, where the model allows it). Token counts also come from Gemini's tokenizer, so they will not match numbers measured with Claude.

## Results
Cost formula: `cost = (input_tokens × input_price_per_M + output_tokens × output_price_per_M) / 1,000,000 × USD_TO_INR`, per call, averaged, × 1,000.

Measured with `--dry-run` on 11 Dec 2026 (token counts **estimated as chars ÷ 4**, 32 KB entries of which 26 are in use, 15 questions):

| Version | Avg input tokens | Avg output tokens | Est. cost / 1,000 q (Rs) | Avg latency (s) | Good answers (of 15) |
|---|---|---|---|---|---|
| Baseline | ~1,885 (est.) | run `evaluate.py` | run `evaluate.py` | run `evaluate.py` | score by hand |
| Mine | ~233 (est.) | run `evaluate.py` | run `evaluate.py` | run `evaluate.py` | score by hand |

Also measured: retrieval recall **12/13** (the KB entries each expected answer needs are in the top 3). The one miss: *"Which flavours do you have and what do they cost?"* does not retrieve `kb-010` (it has no word like "cost" or "price"). Routes on the 15 questions: 9 small model, 4 big model, 1 order hand-over (0 tokens), 1 no-match (0 tokens).
**Fill in the empty cells after a real run** with a Gemini key, then mark each answer 1/0 in `eval/scores.json` against `eval/expected.md` and run `evaluate.py` again. No real answers have been generated yet, so the input-token figures above are estimates from the dry run.

## Fixes after review (11 Dec 2026)
Found with `python audit.py`; demo with `python demo/mistake_demo.py` (no API key needed).
- **Unfinished KB entries.** `kb-020` to `kb-025` still contained `⟨FILL⟩` / `?` placeholders (dairy, sweetness, heating, delivery cities, flavour strength). Retrieval ranked them first for those questions, so the model would have been handed half-empty text as its only fact. `retriever.py` now skips any entry containing placeholder markers and prints a warning at startup; those questions get the "connect you to support" reply. **You still need to fill in the real facts** (then the entries are used automatically).
- **Cache.** "I'm not sure" replies were being cached and repeated forever (23 of 70 entries in the old cache; original kept in `demo/cache_before_fix.json`). They are no longer cached, and the cache is tied to a fingerprint of the KB + prompt so editing the KB clears it. The cache file is now read/written as UTF-8 (the old code used the OS default and crashed on non-Windows machines).
- `server.py` had a hard-coded `C:\Akash Projects\...` path; it now uses the script's own folder.
- Retrieval note: `kb-020` to `kb-025` use `title:`/`keywords:` instead of `topic:`, which the retriever ignores. Not changed (indexing keywords altered rankings), flagged by `audit.py`.

## Things to check
- `kb-001` says finish within **7 days** after opening, but the product pages on the site say **3 days**. Make them agree before launch.
- Entries marked `[P]` (cancellation, tracking, support contact, offer rules, homemade shelf life) are my placeholders. Replace them with real policy.
- Prices in `kb-010` are copied from the site JSON; the Caramel and Mocha ones are placeholders there too.
- Arabic questions currently get the "not sure" message (the retriever only tokenises Latin text). See below.
- `server.py` returns a friendly "having trouble" reply (HTTP 200) when the LLM call fails, so a wrong key or model name looks like a normal answer in the widget. Check the server console for the real traceback.

## Bonus: launching in Dubai
Split the setup into **shared content + per-market config**. Keep one KB where each entry has `market: all | IN | AE` and, for facts that differ, a short market-specific entry
(delivery 1–3 days, AED prices, VAT, support hours) instead of copy-pasted files. A `config/markets.json` holds currency, delivery times, languages, support contact and
price list; the retriever filters entries by the customer's market (from the site domain) and the prompt gets `{currency}` and `{country}` filled in.
For Arabic, add an Arabic tokenizer/embeddings for retrieval (or translate the question to English first), keep answers in the customer's language,
and have a native speaker score a separate Arabic test set. The code, routing and evaluation stay the same.