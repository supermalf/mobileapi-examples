# Device Comparison Tool (Vanilla JavaScript)

A single-page device comparison tool built with vanilla JavaScript. No frameworks, no build step -- just open `index.html` in your browser.

## Features

- Search for devices with real-time autocomplete
- Compare two devices side by side
- Detailed spec comparison (display, battery, cameras, platform, and more)
- Device thumbnail images
- API key stored in localStorage for convenience
- Clean, responsive dark-themed UI
- Zero dependencies

## Setup

1. Get a free API key at [mobileapi.dev/signup](https://mobileapi.dev/signup/)

2. Open `index.html` in your browser (or serve it with any HTTP server)

3. Paste your API key into the input bar at the top of the page

That's it -- no installation, no build step.

## How It Works

The app makes requests directly from the browser to the MobileAPI.dev REST API:

1. Type a device name to trigger autocomplete suggestions
2. Select a device to load its full specifications
3. Repeat for the second device
4. The comparison table renders automatically

Your API key is stored in the browser's localStorage so you don't have to re-enter it.

**Note:** For production use, you should proxy API requests through your own backend to avoid exposing your API key in client-side code. See the [Flask comparison tool](../../python/comparison-tool/) for a server-side example.

## Files

| File | Description |
|------|-------------|
| `index.html` | Main HTML page |
| `style.css` | All styles (dark theme, responsive) |
| `app.js` | Application logic (autocomplete, fetching, rendering) |

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../../README.md)
