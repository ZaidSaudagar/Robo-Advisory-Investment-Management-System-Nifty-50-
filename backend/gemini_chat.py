import logging
import requests
from flask import Blueprint, request, jsonify

chat_bp = Blueprint('chat_bp', __name__)

GEMINI_API_KEY = "AIzaSyDwPFQZ7N7TyK01PIAo0OgTYnnR9ycmCBQ"
ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"



@chat_bp.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json() or {}
    user_message = data.get('message')
    if not user_message:
        return jsonify({"error": "Message is required"}), 400

    system_instruction = (
        "You are an AI investment assistant. Provide clear, concise, and educational explanations "
        "about stock market basics. Avoid direct buy/sell advice."
    )

    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": f"{system_instruction}\n\nQuestion: {user_message}"}]
            }
        ]
    }

    try:
        resp = requests.post(ENDPOINT, json=payload, timeout=30)
        if resp.status_code != 200:
            logging.error(f"Gemini API error {resp.status_code}: {resp.text}")
            return jsonify({"success": False, "error": resp.text}), resp.status_code

        result = resp.json()
        candidates = result.get("candidates", [])
        if not candidates:
            return jsonify({"success": False, "error": "No candidates returned"}), 500

        reply_text = candidates[0]["content"]["parts"][0]["text"]
        return jsonify({"success": True, "response": reply_text})

    except Exception as e:
        logging.exception("Gemini API error")
        return jsonify({"success": False, "error": str(e)}), 500
