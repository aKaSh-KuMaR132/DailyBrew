"""API for the React widget.  python server.py  ->  http://localhost:8000/api/brew-buddy"""
import os
import sys

# 1. Insert the path FIRST
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# 2. Then do the imports
from flask import Flask, request, jsonify
import brewbuddy

app = Flask(__name__)
ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "*")     # set to your site URL in production

@app.after_request
def cors(r):
    r.headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN
    r.headers["Access-Control-Allow-Headers"] = "Content-Type"
    r.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    return r

@app.route("/api/brew-buddy", methods=["POST", "OPTIONS"])
def chat():
    if request.method == "OPTIONS":
        return "", 204
    msg = ((request.get_json(silent=True) or {}).get("message") or "").strip()[:500]
    if not msg:
        return jsonify(error="empty message"), 400
    try:
        r = brewbuddy.answer(msg)
    except Exception:
        app.logger.exception("Brew Buddy failed")
        return jsonify(answer="Sorry, I'm having trouble right now. Please contact our support team.", route="error")
    return jsonify(answer=r["answer"], route=r["route"])

if __name__ == "__main__":
    app.run(port=8000)