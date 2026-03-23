"""
MobileAPI Device Comparison Tool

A Flask web application for comparing mobile device specifications
side by side. Uses MobileAPI.dev for device data.

Usage:
    export MOBILEAPI_KEY="your_api_key_here"
    pip install -r requirements.txt
    python app.py

Then open http://localhost:5000 in your browser.

Get your free API key: https://mobileapi.dev/signup/
API docs: https://mobileapi.dev/docs/
"""

import os
import sys

from flask import Flask, jsonify, render_template, request

# Add parent directory to path so we can import the SDK
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "sdk"))
from mobileapi import MobileAPI, MobileAPIError

app = Flask(__name__)

# Initialize the API client
api_key = os.environ.get("MOBILEAPI_KEY")
if not api_key:
    print("WARNING: MOBILEAPI_KEY environment variable not set.")
    print("Get a free key at https://mobileapi.dev/signup/")
    print("Then run: export MOBILEAPI_KEY='your_key_here'")

api = None


def get_api() -> MobileAPI:
    """Lazy-initialize the API client."""
    global api
    if api is None:
        api = MobileAPI()
    return api


@app.route("/")
def index():
    """Render the main comparison page."""
    return render_template("index.html")


@app.route("/api/autocomplete")
def autocomplete():
    """
    Proxy autocomplete requests to MobileAPI.

    Query params:
        name: Search query string.
    """
    query = request.args.get("name", "").strip()
    if not query or len(query) < 2:
        return jsonify({"results": []})

    try:
        client = get_api()
        data = client.autocomplete(name=query, limit=8)
        return jsonify(data)
    except MobileAPIError as exc:
        return jsonify({"error": str(exc)}), getattr(exc, "status_code", 500) or 500


@app.route("/api/device/<int:device_id>")
def get_device(device_id: int):
    """
    Get full device details by ID.

    URL params:
        device_id: Numeric device ID.
    """
    try:
        client = get_api()
        device = client.get_device(device_id)
        return jsonify(device)
    except MobileAPIError as exc:
        return jsonify({"error": str(exc)}), getattr(exc, "status_code", 500) or 500


@app.route("/api/device/<int:device_id>/<spec>")
def get_device_spec(device_id: int, spec: str):
    """
    Get a specific specification category for a device.

    URL params:
        device_id: Numeric device ID.
        spec: Spec category (display, battery, cameras, etc.).
    """
    try:
        client = get_api()
        data = client.get_device_spec(device_id, spec)
        return jsonify(data)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except MobileAPIError as exc:
        return jsonify({"error": str(exc)}), getattr(exc, "status_code", 500) or 500


@app.route("/api/search")
def search():
    """
    Proxy search requests to MobileAPI.

    Query params:
        name: Search query string.
    """
    query = request.args.get("name", "").strip()
    if not query:
        return jsonify({"results": []})

    try:
        client = get_api()
        data = client.search_devices(name=query, limit=10)
        return jsonify(data)
    except MobileAPIError as exc:
        return jsonify({"error": str(exc)}), getattr(exc, "status_code", 500) or 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
