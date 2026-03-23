# MobileAPI JavaScript SDK

A lightweight ES module wrapper for the [MobileAPI.dev](https://mobileapi.dev) REST API. Works in both Node.js (18+) and modern browsers.

## Installation

Copy `mobileapi.js` into your project, or reference it directly:

```javascript
import { MobileAPI } from "./mobileapi.js";
```

## Usage

### Node.js

```javascript
import { MobileAPI } from "./mobileapi.js";

// Pass key directly or set MOBILEAPI_KEY env var
const api = new MobileAPI("your_api_key_here");

// Search for devices
const results = await api.searchDevices({ name: "iPhone 16 Pro" });
for (const device of results.results) {
  console.log(`${device.name} - ${device.match_certainty}% match`);
}

// Get a device by ID
const device = await api.getDevice(42);
console.log(device.name);

// Autocomplete
const suggestions = await api.autocomplete({ name: "sam gal" });

// Filter by brand, year, or type
const appleDevices = await api.devicesByManufacturer({ manufacturer: "Apple" });
const newDevices = await api.devicesByYear({ year: 2026 });
const tablets = await api.devicesByType({ type: "tablet" });

// Get specific specs
const display = await api.getDeviceDisplay(42);
const battery = await api.getDeviceBattery(42);
```

### Browser

```html
<script type="module">
  import { MobileAPI } from "./mobileapi.js";

  const api = new MobileAPI("your_api_key_here");
  const results = await api.searchDevices({ name: "Galaxy S25" });
  console.log(results);
</script>
```

## Error Handling

```javascript
import { MobileAPI, RateLimitError, AuthenticationError } from "./mobileapi.js";

const api = new MobileAPI("your_api_key_here");

try {
  const device = await api.getDevice(999999);
} catch (err) {
  if (err instanceof RateLimitError) {
    console.log(`Rate limited. Retry after: ${err.retryAfter}s`);
  } else if (err instanceof AuthenticationError) {
    console.log("Invalid API key");
  } else {
    console.log(`Error: ${err.message}`);
  }
}
```

## Rate Limit Info

After every request, rate limit details are available:

```javascript
const results = await api.searchDevices({ name: "Galaxy" });
console.log(api.lastRateLimit);
// { limit: 10, remaining: 9, reset: 1700000000 }
```

## Available Methods

| Method | Endpoint | Description |
|--------|----------|-------------|
| `listDevices({ page, limit })` | `GET /devices/` | Paginated listing |
| `getDevice(id)` | `GET /devices/{id}/` | Single device |
| `searchDevices({ name, modelNumber, exact })` | `GET /devices/search/` | Fuzzy search |
| `autocomplete({ name, limit })` | `GET /devices/autocomplete/` | Type-ahead |
| `devicesByManufacturer({ manufacturer })` | `GET /devices/by-manufacturer/` | By brand |
| `devicesByYear({ year })` | `GET /devices/by-year/` | By year |
| `devicesByType({ type })` | `GET /devices/by-type/` | By category |
| `getDeviceSpec(id, spec)` | `GET /devices/{id}/{spec}/` | Any spec |
| `getDeviceDisplay(id)` | `GET /devices/{id}/display/` | Display |
| `getDeviceBattery(id)` | `GET /devices/{id}/battery/` | Battery |
| `getDeviceCameras(id)` | `GET /devices/{id}/cameras/` | Cameras |
| `getDevicePlatform(id)` | `GET /devices/{id}/platform/` | Platform |
| `getDeviceMemory(id)` | `GET /devices/{id}/memory/` | Memory |
| `getDeviceBody(id)` | `GET /devices/{id}/body/` | Body |
| `getDeviceImages(id)` | `GET /devices/{id}/images/` | Images |
| `listManufacturers({ page, limit })` | `GET /manufacturers/` | All brands |
| `getManufacturer(id)` | `GET /manufacturers/{id}/` | Brand details |

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../../README.md)
