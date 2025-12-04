from flask import Flask, jsonify, request, send_from_directory, abort
from flask_cors import CORS
import os
import sys
import logging
import requests
import numpy as np

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

# Initialize Flask app and CORS
app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), '../frontend'))
CORS(app)

# Register Gemini Chat Blueprint
from gemini_chat import chat_bp
app.register_blueprint(chat_bp)

# Adjust the path to correctly import from the models directory
sys.path.append(os.path.join(os.path.dirname(__file__), 'models'))
try:
    from stock_model import analyze_stock
except ImportError:
    logging.error("Could not import 'analyze_stock' from 'stock_model'. Please ensure stock_model.py is in the 'models' directory and accessible.")
    sys.exit(1)

# Serve index.html from the frontend directory
@app.route('/')
def serve_frontend():
    return send_from_directory(app.static_folder, 'index.html')

# Serve favicon
@app.route('/favicon.ico')
def favicon():
    return send_from_directory(
        os.path.join(app.root_path, 'static'),
        'favicon.ico', mimetype='image/vnd.microsoft.icon'
    )

# Serve static assets
@app.route('/<path:path>')
def serve_static(path):
    try:
        return send_from_directory(app.static_folder, path)
    except Exception as e:
        logging.error(f"Error serving static file {path}: {e}")
        abort(404)

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "API is running"}), 200

# Main stock analysis route
@app.route('/api/analyze', methods=['POST'])
def analyze():
    if not request.is_json:
        logging.warning("Received non-JSON request to /api/analyze.")
        return jsonify({"success": False, "error": "Request must be JSON"}), 400

    try:
        data = request.get_json()
        if not data or 'symbol' not in data:
            logging.error("Missing 'symbol' parameter in request payload.")
            return jsonify({"success": False, "error": "Missing 'symbol' parameter"}), 400

        symbol = data.get('symbol')
        risk_level = data.get('risk_level', 'Medium')
        duration = data.get('duration', '1 month')

        logging.info(f"Received analysis request for symbol: {symbol}, risk_level: {risk_level}, duration: {duration}")
        result = analyze_stock(symbol, risk_level, duration)
        logging.info(f"Analysis completed for {symbol} with success: {result.get('success')}")
        return jsonify(result)

    except Exception as e:
        logging.exception("Server error during stock analysis.")
        return jsonify({"success": False, "error": f"Internal server error: {str(e)}"}), 500

# Comparison table helper

def build_comparison_table(df, forecasted_prices, dates):
    min_len = min(len(df), len(forecasted_prices), len(dates))
    data = []
    for i in range(min_len):
        actual = df['Close'].iloc[i]
        predicted = forecasted_prices[i]
        date = dates[i]
        diff = predicted - actual
        diff_pct = (diff / actual) * 100 if actual else 0
        data.append({
            "date": str(date),
            "actual": round(actual, 2),
            "forecasted": round(predicted, 2),
            "difference": round(diff, 2),
            "difference_pct": f"{diff_pct:.2f}%"
        })
    return data

# Run the application
if __name__ == '__main__':
    app.run(debug=True, port=5000)
