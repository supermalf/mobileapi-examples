# MobileAPI Python SDK

A lightweight Python wrapper for the [MobileAPI.dev](https://mobileapi.dev) REST API.

## Installation

```bash
pip install -r requirements.txt
```

## Setup

Get your free API key at [mobileapi.dev/signup](https://mobileapi.dev/signup/) and set it as an environment variable:

```bash
export MOBILEAPI_KEY="your_api_key_here"
```

## Usage

```python
from mobileapi import MobileAPI

# Initialize (reads MOBILEAPI_KEY from environment)
api = MobileAPI()

# Or pass the key directly
api = MobileAPI(api_key="your_api_key_here")

# Search for devices with fuzzy matching
results = api.search_devices(name="iPhone 16 Pro")
for device in results["results"]:
    print(f"{device['name']} - {device['match_certainty']}% match")

# Get a single device
device = api.get_device(42)
print(device["name"])

# Autocomplete (great for search-as-you-type)
suggestions = api.autocomplete("sam gal")
for s in suggestions["results"]:
    print(s["name"])

# Filter by brand
apple_devices = api.devices_by_manufacturer("Apple")

# Filter by year
new_devices = api.devices_by_year(2026)

# Filter by type
tablets = api.devices_by_type("tablet")

# Get specific specs
display = api.get_device_display(42)
battery = api.get_device_battery(42)
cameras = api.get_device_cameras(42)

# List manufacturers
brands = api.list_manufacturers()
```

## Error Handling

```python
from mobileapi import MobileAPI, RateLimitError, AuthenticationError, NotFoundError

api = MobileAPI()

try:
    device = api.get_device(999999)
except NotFoundError:
    print("Device not found")
except RateLimitError as e:
    print(f"Rate limited. Retry after: {e.retry_after}s")
except AuthenticationError:
    print("Invalid API key")
```

## Rate Limit Info

After every request, rate limit details are available:

```python
results = api.search_devices(name="Galaxy")
info = api.last_rate_limit
print(f"Remaining: {info.remaining}/{info.limit}")
print(f"Resets in: {info.seconds_until_reset}s")
```

## Available Methods

| Method | Endpoint | Description |
|--------|----------|-------------|
| `list_devices(page, limit)` | `GET /devices/` | Paginated device listing |
| `get_device(id)` | `GET /devices/{id}/` | Single device by ID |
| `search_devices(name, model_number, exact)` | `GET /devices/search/` | Fuzzy search |
| `autocomplete(name, limit)` | `GET /devices/autocomplete/` | Type-ahead suggestions |
| `devices_by_manufacturer(manufacturer)` | `GET /devices/by-manufacturer/` | Filter by brand |
| `devices_by_year(year)` | `GET /devices/by-year/` | Filter by release year |
| `devices_by_type(device_type)` | `GET /devices/by-type/` | Filter by category |
| `get_device_spec(id, spec)` | `GET /devices/{id}/{spec}/` | Any spec category |
| `get_device_display(id)` | `GET /devices/{id}/display/` | Display specs |
| `get_device_battery(id)` | `GET /devices/{id}/battery/` | Battery specs |
| `get_device_cameras(id)` | `GET /devices/{id}/cameras/` | Camera specs |
| `get_device_platform(id)` | `GET /devices/{id}/platform/` | Platform specs |
| `get_device_memory(id)` | `GET /devices/{id}/memory/` | Memory specs |
| `get_device_images(id)` | `GET /devices/{id}/images/` | Image gallery |
| `list_manufacturers(page, limit)` | `GET /manufacturers/` | All brands |
| `get_manufacturer(id)` | `GET /manufacturers/{id}/` | Brand details |

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../../README.md)
