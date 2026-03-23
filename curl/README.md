# MobileAPI curl Examples

Annotated shell examples covering every MobileAPI.dev endpoint.

## Setup

1. Get a free API key at [mobileapi.dev/signup](https://mobileapi.dev/signup/)

2. Set your API key:
   ```bash
   export MOBILEAPI_KEY="your_api_key_here"
   ```

3. Run the examples:
   ```bash
   chmod +x examples.sh
   ./examples.sh
   ```

## Requirements

- `curl` (installed by default on most systems)
- `jq` (optional, for formatted JSON output) -- [install jq](https://jqlang.github.io/jq/download/)

## Quick Reference

```bash
# Set your API key
export MOBILEAPI_KEY="your_api_key_here"

# List devices
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/?page=1&limit=10"

# Search with fuzzy matching
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/search/?name=iPhone+16+Pro"

# Autocomplete
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/autocomplete/?name=sam"

# Get a single device
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/1/"

# Get display specs
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/1/display/"

# Filter by brand
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/by-manufacturer/?manufacturer=Apple"

# Filter by year
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/by-year/?year=2026"

# Filter by type
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/devices/by-type/?type=tablet"

# List manufacturers
curl -s -H "Authorization: Bearer $MOBILEAPI_KEY" \
  "https://api.mobileapi.dev/manufacturers/"
```

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../README.md)
