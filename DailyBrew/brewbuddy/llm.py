"""One place to plug in the provider. Returns (answer_text, input_tokens, output_tokens)."""
import os
from dotenv import load_dotenv

# Load .env from the same folder as this file, no matter where you run from
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

from config import BIG_MODEL
import time

_client = None

def estimate_tokens(text):
    return max(1, len(text) // 4)   # rough rule of thumb, used ONLY in dry-run

def call_llm(system, user, model=BIG_MODEL, max_tokens=600):
    if os.getenv("DRY_RUN") == "1":
        text = f"[dry-run answer from {model}]"
        return text, estimate_tokens(system + user), estimate_tokens(text)
    global _client
    if _client is None:
        from google import genai
        _client = genai.Client()
    from google.genai import types, errors
    for attempt in range(4):
        try:
            r = _client.models.generate_content(
                model=model,
                contents=user,
                config=types.GenerateContentConfig(
                    system_instruction=system,
                    max_output_tokens=max_tokens,
                ),
            )
            break
        except errors.APIError as e:
            # 429 = rate limit, 503 = model overloaded: wait and retry
            if e.code in (429, 503) and attempt < 3:
                time.sleep(20 * (attempt + 1))
                continue
            raise
    u = r.usage_metadata
    out_tokens = (u.candidates_token_count or 0) + (u.thoughts_token_count or 0)
    return r.text or "", (u.prompt_token_count or 0), out_tokens