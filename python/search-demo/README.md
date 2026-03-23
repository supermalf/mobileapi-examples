# MobileAPI Search Demo (CLI)

An interactive command-line tool demonstrating MobileAPI's fuzzy search and autocomplete capabilities.

## Features

- Interactive search mode with a simple prompt
- Autocomplete mode (prefix with `a:`)
- Displays match confidence scores and match types
- Single-query mode for scripting
- Shows how fuzzy matching handles typos and partial names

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

## Usage

### Interactive mode

```bash
python search.py
```

Then type queries at the prompt:

```
search> Samsung Galaxy S25
search> a:iph           # autocomplete mode
search> Pixl 9 Pro      # fuzzy matching handles typos
search> quit
```

### Single search

```bash
python search.py "iPhone 16 Pro Max"
```

## Example Output

```
  Searching for: "Samsung Galaxy S25"

  Found 5 device(s) (page 1/1)
------------------------------------------------------------

   1. Samsung Galaxy S25 Ultra
      ID: 12345  |  Match: 100% [EXACT]  |  Type: device name

   2. Samsung Galaxy S25+
      ID: 12346  |  Match: 95% [HIGH]   |  Type: device name

   3. Samsung Galaxy S25
      ID: 12347  |  Match: 92% [HIGH]   |  Type: device name
```

## Links

- [API Documentation](https://mobileapi.dev/docs/)
- [Get a Free API Key](https://mobileapi.dev/signup/)
- [Back to Examples](../../README.md)
