# MobileAPI Examples & SDKs

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![MobileAPI](https://img.shields.io/badge/Powered%20by-MobileAPI.dev-00c853)](https://mobileapi.dev)

Example applications and SDK wrappers for [MobileAPI.dev](https://mobileapi.dev) -- the REST API providing detailed specifications, images, and pricing data for **27,000+ mobile devices** including smartphones, tablets, smartwatches, and laptops from 200+ brands.

## What is MobileAPI?

MobileAPI.dev gives you a single, clean REST API to access device specifications for virtually every mobile device on the market. Use it to build comparison tools, e-commerce integrations, trade-in platforms, and more.

- **27,805+ devices** across 200+ brands
- **Fuzzy search** with typo tolerance and match confidence scores
- **Device images** -- thumbnails included in listings, full-resolution via dedicated endpoints
- **Free tier** -- 200 requests/month, no credit card required

**[Get your free API key](https://mobileapi.dev/signup/)** | **[Read the docs](https://mobileapi.dev/docs/)**

---

## Table of Contents

| Example | Language | Description |
|---------|----------|-------------|
| [Python SDK](#python-sdk) | Python | Lightweight wrapper class with type hints |
| [Device Comparison Tool (Flask)](#device-comparison-tool-flask) | Python | Side-by-side spec comparison web app |
| [Search Demo (CLI)](#search-demo-cli) | Python | Interactive terminal search with fuzzy matching |
| [JavaScript SDK](#javascript-sdk) | JavaScript | ES module wrapper for Node.js and browser |
| [Device Comparison Tool (Vanilla JS)](#device-comparison-tool-vanilla-js) | JavaScript | Single-page comparison app, no build step |
| [Trade-In Estimator](#trade-in-estimator) | JavaScript | Device trade-in value calculator |
| [curl Examples](#curl-examples) | Shell | Annotated examples for every endpoint |

---

## Quick Start

Sign up for a free API key at [mobileapi.dev/signup](https://mobileapi.dev/signup/), then:

```bash
# Set your API key
export MOBILEAPI_KEY="your_api_key_here"

# Search for a device
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/search/?name=samsung+galaxy+s25"

# Get device specs
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/1/"
```

---

## Examples

### Python SDK

A clean, typed wrapper class for every MobileAPI endpoint.

```python
from mobileapi import MobileAPI

api = MobileAPI()  # reads MOBILEAPI_KEY from environment
results = api.search_devices(name="iPhone 16 Pro")
for device in results["results"]:
    print(f"{device['name']} - {device['match_certainty']}% match")
```

[View Python SDK code and docs](./python/sdk/)

---

### Device Comparison Tool (Flask)

A polished web app for comparing two devices side by side. Search with autocomplete, select devices, and view a detailed spec comparison table with images.

<!-- Screenshot placeholder: add a screenshot of the comparison tool here -->
<!-- ![Comparison Tool Screenshot](./screenshots/comparison-tool.png) -->

```bash
cd python/comparison-tool
pip install -r requirements.txt
export MOBILEAPI_KEY="your_api_key_here"
python app.py
# Open http://localhost:5000
```

[View Comparison Tool code and docs](./python/comparison-tool/)

---

### Search Demo (CLI)

An interactive terminal tool demonstrating MobileAPI's fuzzy search and autocomplete. Type a query, see matching devices with confidence scores.

```bash
cd python/search-demo
pip install -r requirements.txt
export MOBILEAPI_KEY="your_api_key_here"
python search.py
```

[View Search Demo code and docs](./python/search-demo/)

---

### JavaScript SDK

An ES module wrapper that works in both Node.js and the browser.

```javascript
import { MobileAPI } from "./mobileapi.js";

const api = new MobileAPI("your_api_key_here");
const results = await api.searchDevices({ name: "Pixel 9" });
console.log(results);
```

[View JavaScript SDK code and docs](./javascript/sdk/)

---

### Device Comparison Tool (Vanilla JS)

A single-page comparison tool built with vanilla JavaScript -- no frameworks, no build step. Open `index.html` in your browser and start comparing.

<!-- Screenshot placeholder -->
<!-- ![JS Comparison Tool Screenshot](./screenshots/js-comparison-tool.png) -->

[View Comparison Tool code and docs](./javascript/comparison-tool/)

---

### Trade-In Estimator

Demonstrates how to combine MobileAPI device data with custom business logic to estimate trade-in values. Users search for a device, select its condition, and get an instant estimate.

<!-- Screenshot placeholder -->
<!-- ![Trade-In Estimator Screenshot](./screenshots/trade-in-estimator.png) -->

[View Trade-In Estimator code and docs](./javascript/trade-in-estimator/)

---

### curl Examples

Annotated shell examples covering every MobileAPI endpoint, with `jq` formatting tips.

```bash
cd curl
chmod +x examples.sh
export MOBILEAPI_KEY="your_api_key_here"
./examples.sh
```

[View curl examples](./curl/)

---

## API Overview

| Endpoint | Description |
|----------|-------------|
| `GET /devices/` | Paginated device listing |
| `GET /devices/{id}/` | Single device by ID |
| `GET /devices/search/?name=...` | Fuzzy search by name or model |
| `GET /devices/autocomplete/?name=...` | Type-ahead suggestions |
| `GET /devices/by-manufacturer/?manufacturer=...` | Filter by brand |
| `GET /devices/by-year/?year=...` | Filter by release year |
| `GET /devices/by-type/?type=...` | Filter by type (phone/tablet/laptop/wearable) |
| `GET /devices/{id}/images/` | Image gallery metadata |
| `GET /devices/{id}/image/` | Primary device image (binary) |
| `GET /manufacturers/` | List all brands |
| `GET /devices/{id}/{spec}/` | Individual spec category |

Full documentation: [mobileapi.dev/docs](https://mobileapi.dev/docs/)

---

## Built with MobileAPI

Using MobileAPI in your project? We'd love to feature it here! Open a PR to add your project to this list.

<!-- Add your project here:
- **[Your Project Name](https://your-project-url.com)** - Brief description of what it does
-->

*Your project could be the first one listed here.*

---

## Contributing

Contributions are welcome! Whether it's a new example app, an SDK in another language, or improvements to existing code:

1. Fork this repository
2. Create a feature branch: `git checkout -b my-new-example`
3. Make your changes and test them
4. Commit with a clear message: `git commit -m "Add Ruby SDK wrapper"`
5. Push to your fork: `git push origin my-new-example`
6. Open a Pull Request

### Ideas for contributions

- SDK wrappers in other languages (Ruby, Go, PHP, Java, C#, Rust)
- Framework-specific examples (React, Vue, Next.js, Django REST, FastAPI)
- Mobile app examples (React Native, Flutter, Swift, Kotlin)
- Integration examples (Zapier, n8n, Google Sheets)
- Data visualization dashboards

---

## Links

- **Website:** [mobileapi.dev](https://mobileapi.dev)
- **Documentation:** [mobileapi.dev/docs](https://mobileapi.dev/docs/)
- **Sign Up (free):** [mobileapi.dev/signup](https://mobileapi.dev/signup/)
- **API Status:** [mobileapi.cronitorstatus.com](https://mobileapi.cronitorstatus.com)
- **Support:** support@mobileapi.dev

---

## License

This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.
