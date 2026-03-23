# Device Comparison Tool (Flask)

A polished web application for comparing mobile device specifications side by side. Built with Flask and the MobileAPI Python SDK.

## Features

- Search for devices with real-time autocomplete
- Compare two devices side by side
- Detailed specification comparison table (display, battery, cameras, platform, memory, and more)
- Device thumbnail images
- Clean, responsive dark-themed UI
- No external CSS/JS frameworks required

## Setup

1. Get a free API key at [mobileapi.dev/signup](https://mobileapi.dev/signup/)

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Set your API key:
   ```bash
   export MOBILEAPI_KEY="your_api_key_here"
   ```

4. Run the app:
   ```bash
   python app.py
   ```

5. Open [http://localhost:5000](http://localhost:5000) in your browser.

## How It Works

The Flask app acts as a thin proxy between the browser and MobileAPI.dev:

1. The user types a device name into one of the two search boxes.
2. The browser sends autocomplete requests to the Flask backend.
3. Flask forwards these to the MobileAPI autocomplete endpoint.
4. When the user selects a device, the browser fetches full specs via the Flask proxy.
5. The comparison table is rendered client-side from the JSON data.

This proxy pattern keeps your API key on the server (never exposed to the browser).

## API Endpoints (Flask)

| Route | Description |
|-------|-------------|
| `GET /` | Main comparison page |
| `GET /api/autocomplete?name=...` | Autocomplete proxy |
| `GET /api/search?name=...` | Search proxy |
| `GET /api/device/{id}` | Get device details |
| `GET /api/device/{id}/{spec}` | Get specific spec category |

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../../README.md)
