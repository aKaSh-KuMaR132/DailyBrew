# AI_NOTES

How I used AI on this project and what I checked. Tools: Claude (chat + file/shell tools) and the code it produced earlier for the chatbot.

## 3 places the AI got something wrong or sub-optimal

### 1. Unfinished knowledge-base entries used as facts

- **What was wrong:** six KB files (`kb-020` to `kb-025`) still had template text such as `Mocha: ⟨FILL: contains dairy? yes/no⟩`. The bot is told to answer only from retrieved entries, and for "Does the Mocha cold brew contain dairy?" that unfinished entry was the top retrieval hit (score 8.3). For an allergen question this is a safety problem.
- **How it was caught:** reading the KB files during a review, then confirming with a script: `python demo/mistake_demo.py` prints the top entry for the question before and after the fix.
- **Fix:** `retriever.py` now skips any entry with placeholder markers and prints a startup warning; those questions get the "connect you to support" reply. `audit.py` checks for it. The real facts still need to be filled in by a person.

### 2. Cache stored "I'm not sure" forever, and used the OS default encoding

- **What was wrong:** the bot cached every LLM answer, including fallbacks. 23 of 70 cached answers were "I am not sure... connect you to support", so even after the KB gained the fact the bot would keep repeating the old non-answer. The cache file was also written without `encoding="utf-8"`, so it was saved in Windows encoding and crashed with `UnicodeDecodeError` when loaded on Linux.
- **How it was caught:** the crash when loading the project on Linux, then reading `cache.json` and counting fallback answers (`python audit.py demo/cache_before_fix.json`).
- **Fix:** fallback replies are never cached, the cache is tied to a fingerprint of the KB + prompt (editing the KB clears it), and the file is always UTF-8. Tested with a stub LLM: a normal answer is cached, a fallback is not. The old cache is kept in `brewbuddy/demo/cache_before_fix.json` as evidence.

### 3. README numbers were stale and a hard-coded path

- **What was wrong:** the README claimed retrieval recall 13/13 and ~987 baseline input tokens. After the KB grew to 32 entries the real dry-run values are 12/13 and ~1,885 tokens, and the one miss is "Which flavours do you have and what do they cost?" (kb-010 does not rank in the top 3). `server.py` also hard-coded `C:\Akash Projects\...`, which breaks on any other machine.
- **How it was caught:** re-running `python evaluate.py --dry-run` and comparing with the README; running `server.py` outside the original machine.
- **Fix:** README updated with the measured numbers and the miss stated openly; the path now uses the script's own folder.

### Bonus: the AI's own fix caused a regression, caught by the eval

While fixing the KB, the AI also made the retriever index the `keywords:` field. Re-running the evaluation showed recall changed (a "flavour strength" entry started outranking the price entry), so I reverted that change and left a note in `brewbuddy/README.md` instead.

## 1 decision I made against the AI's suggestion

# AI_NOTES

How I used AI on this project and what I checked. Tools: Claude (chat + file/shell tools) and the code it produced earlier for the chatbot.

## 3 places the AI got something wrong or sub-optimal

### 1. Unfinished knowledge-base entries used as facts

- **What was wrong:** six KB files (`kb-020` to `kb-025`) still had template text such as `Mocha: ⟨FILL: contains dairy? yes/no⟩`. The bot is told to answer only from retrieved entries, and for "Does the Mocha cold brew contain dairy?" that unfinished entry was the top retrieval hit (score 8.3). For an allergen question this is a safety problem.
- **How it was caught:** reading the KB files during a review, then confirming with a script: `python demo/mistake_demo.py` prints the top entry for the question before and after the fix.
- **Fix:** `retriever.py` now skips any entry with placeholder markers and prints a startup warning; those questions get the "connect you to support" reply. `audit.py` checks for it. The real facts still need to be filled in by a person.

### 2. Cache stored "I'm not sure" forever, and used the OS default encoding

- **What was wrong:** the bot cached every LLM answer, including fallbacks. 23 of 70 cached answers were "I am not sure... connect you to support", so even after the KB gained the fact the bot would keep repeating the old non-answer. The cache file was also written without `encoding="utf-8"`, so it was saved in Windows encoding and crashed with `UnicodeDecodeError` when loaded on Linux.
- **How it was caught:** the crash when loading the project on Linux, then reading `cache.json` and counting fallback answers (`python audit.py demo/cache_before_fix.json`).
- **Fix:** fallback replies are never cached, the cache is tied to a fingerprint of the KB + prompt (editing the KB clears it), and the file is always UTF-8. Tested with a stub LLM: a normal answer is cached, a fallback is not. The old cache is kept in `brewbuddy/demo/cache_before_fix.json` as evidence.

### 3. README numbers were stale and a hard-coded path

- **What was wrong:** the README claimed retrieval recall 13/13 and ~987 baseline input tokens. After the KB grew to 32 entries the real dry-run values are 12/13 and ~1,885 tokens, and the one miss is "Which flavours do you have and what do they cost?" (kb-010 does not rank in the top 3). `server.py` also hard-coded `C:\Akash Projects\...`, which breaks on any other machine.
- **How it was caught:** re-running `python evaluate.py --dry-run` and comparing with the README; running `server.py` outside the original machine.
- **Fix:** README updated with the measured numbers and the miss stated openly; the path now uses the script's own folder.

### Bonus: the AI's own fix caused a regression, caught by the eval

While fixing the KB, the AI also made the retriever index the `keywords:` field. Re-running the evaluation showed recall changed (a "flavour strength" entry started outranking the price entry), so I reverted that change and left a note in `brewbuddy/README.md` instead.

## 1 decision I made against the AI's direction

**Scope: I stopped the AI from building Part C and kept the submission to the chatbot (Part A) plus the product page.**

- **What the AI did:** when I asked it to "complete the incomplete points", it also started building the optional "Where is my order?" support tool (Part C): a generator for 1,000 orders, a SQLite database with indexes, a Flask web app with search, suggested replies and flags, plus tests and a 1-lakh-order benchmark. It was well along (tests passing, UI working) and kept going.
- **What I decided:** I interrupted it and told it to ignore Part C. Its work was removed from the submission.
- **Why:** the brief says to choose **A or C**, not both, and the chatbot (A) was already built and still had real problems to fix (unfinished KB entries, the cache bug, the unmeasured results table). I judged that a second large project would add code I had not reviewed, make the video harder to fit in 5 minutes, and take time away from checking the work that is being scored. "Does it run and does it do what it says" matters more to me than the amount built.
- **Cost of the decision:** I give up the bonus points for the order tool and its SQLite answer. The idea is listed under "What I'd do with another week" in `README.md`.
