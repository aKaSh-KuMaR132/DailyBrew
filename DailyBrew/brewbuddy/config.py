# ---- Models ----
SMALL_MODEL = "gemini-3.5-flash-lite"   # cheap: simple questions   # cheap: simple questions
BIG_MODEL = "gemini-3.5-flash-lite"          # baseline + hard cases (medical, angry customer)

# ---- Pricing: USD per 1 MILLION tokens (input, output) ----
# EDIT THESE from Google's Gemini pricing page. The values below are PLACEHOLDERS.
PRICES = {
    SMALL_MODEL: (1.00, 5.00),
    BIG_MODEL: (3.00, 15.00),
}
USD_TO_INR = 95.0

# ---- Retrieval / limits ----
TOP_K = 3                           # KB entries sent to the LLM
MIN_SCORE = 1.5                     # below this BM25 score => "not in KB", no LLM call
MAX_OUTPUT_TOKENS = 300