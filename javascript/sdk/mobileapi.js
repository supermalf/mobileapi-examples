/**
 * MobileAPI JavaScript SDK
 *
 * A lightweight ES module wrapper for the MobileAPI.dev REST API,
 * providing access to specifications, images, and pricing data
 * for 27,000+ mobile devices.
 *
 * Works in both Node.js (18+) and modern browsers.
 *
 * @example
 * import { MobileAPI } from "./mobileapi.js";
 *
 * const api = new MobileAPI("YOUR_API_KEY");
 * const results = await api.searchDevices({ name: "iPhone 16 Pro" });
 * for (const device of results.results) {
 *   console.log(`${device.name} - ${device.match_certainty}% match`);
 * }
 *
 * @see https://mobileapi.dev/docs/
 * @see https://mobileapi.dev/signup/
 */

/**
 * Custom error class for MobileAPI errors.
 */
export class MobileAPIError extends Error {
  /**
   * @param {string} message - Error description.
   * @param {number|null} statusCode - HTTP status code, if applicable.
   * @param {object|null} response - Parsed response body, if available.
   */
  constructor(message, statusCode = null, response = null) {
    super(message);
    this.name = "MobileAPIError";
    this.statusCode = statusCode;
    this.response = response;
  }
}

/**
 * Error thrown when the API rate limit is exceeded (HTTP 429).
 */
export class RateLimitError extends MobileAPIError {
  /**
   * @param {string} message
   * @param {number|null} retryAfter - Seconds until the limit resets.
   */
  constructor(message, retryAfter = null) {
    super(message, 429);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

/**
 * Error thrown when authentication fails (HTTP 401).
 */
export class AuthenticationError extends MobileAPIError {
  constructor(message) {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

/**
 * Parsed rate limit information from response headers.
 * @typedef {Object} RateLimitInfo
 * @property {number|null} limit - Total requests allowed in the window.
 * @property {number|null} remaining - Requests remaining in the window.
 * @property {number|null} reset - Unix timestamp when the window resets.
 */

/**
 * Valid specification categories for device spec endpoints.
 * @type {string[]}
 */
const VALID_SPECS = [
  "network", "body", "display", "platform", "memory",
  "cameras", "sound", "communications", "features",
  "battery", "miscellaneous",
];

/**
 * MobileAPI client class.
 *
 * Provides async methods for every MobileAPI.dev endpoint.
 */
export class MobileAPI {
  /**
   * Create a new MobileAPI client.
   *
   * @param {string} apiKey - Your MobileAPI key. In Node.js, you can also
   *   set the MOBILEAPI_KEY environment variable.
   * @param {Object} [options]
   * @param {string} [options.baseUrl="https://api.mobileapi.dev"] - API base URL.
   * @param {number} [options.timeout=30000] - Request timeout in milliseconds.
   */
  constructor(apiKey, options = {}) {
    // In Node.js, fall back to environment variable
    if (!apiKey && typeof process !== "undefined" && process.env) {
      apiKey = process.env.MOBILEAPI_KEY;
    }

    if (!apiKey) {
      throw new AuthenticationError(
        "API key required. Pass it to the constructor or set MOBILEAPI_KEY. " +
        "Get a free key at https://mobileapi.dev/signup/"
      );
    }

    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl || "https://api.mobileapi.dev").replace(/\/+$/, "");
    this.timeout = options.timeout || 30000;

    /** @type {RateLimitInfo|null} */
    this.lastRateLimit = null;
  }

  /**
   * Parse rate limit headers from a fetch Response.
   * @param {Headers} headers
   * @returns {RateLimitInfo}
   * @private
   */
  _parseRateLimit(headers) {
    const get = (key) => {
      const val = headers.get(key);
      return val !== null ? Number(val) : null;
    };
    return {
      limit: get("X-RateLimit-Limit"),
      remaining: get("X-RateLimit-Remaining"),
      reset: get("X-RateLimit-Reset"),
    };
  }

  /**
   * Make an authenticated request to the API.
   *
   * @param {string} path - URL path (e.g., "/devices/").
   * @param {Object} [params] - Query parameters.
   * @returns {Promise<Object>} Parsed JSON response.
   * @throws {AuthenticationError} On 401 responses.
   * @throws {RateLimitError} On 429 responses.
   * @throws {MobileAPIError} On other error responses.
   * @private
   */
  async _request(path, params = {}) {
    // Build URL with query params (remove null/undefined values)
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    // Set up abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    let response;
    try {
      response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Accept": "application/json",
        },
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === "AbortError") {
        throw new MobileAPIError(`Request timed out after ${this.timeout}ms`);
      }
      throw new MobileAPIError(`Network error: ${err.message}`);
    } finally {
      clearTimeout(timeoutId);
    }

    // Parse rate limit headers
    this.lastRateLimit = this._parseRateLimit(response.headers);

    // Handle error responses
    if (response.status === 204) {
      throw new MobileAPIError("No content found", 204);
    }

    if (response.status === 401) {
      throw new AuthenticationError("Authentication failed. Check your API key.");
    }

    if (response.status === 403) {
      throw new MobileAPIError(
        "Permission denied. Your plan may not include this endpoint.",
        403
      );
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get("Retry-After");
      throw new RateLimitError(
        "Rate limit exceeded. Slow down or upgrade at https://mobileapi.dev/#pricing",
        retryAfter ? Number(retryAfter) : null
      );
    }

    if (!response.ok) {
      let body;
      try {
        body = await response.json();
      } catch {
        body = { detail: await response.text() };
      }
      throw new MobileAPIError(
        `API error ${response.status}: ${body.detail || JSON.stringify(body)}`,
        response.status,
        body
      );
    }

    return response.json();
  }

  // -----------------------------------------------------------------------
  // Device endpoints
  // -----------------------------------------------------------------------

  /**
   * List devices with pagination.
   *
   * @param {Object} [options]
   * @param {number} [options.page=1] - Page number.
   * @param {number} [options.limit=50] - Results per page (max 50).
   * @returns {Promise<Object>} Paginated device listing.
   */
  async listDevices({ page = 1, limit = 50 } = {}) {
    return this._request("/devices/", { page, limit });
  }

  /**
   * Get a single device by ID.
   *
   * @param {number} deviceId - The device ID.
   * @returns {Promise<Object>} Full device details.
   */
  async getDevice(deviceId) {
    return this._request(`/devices/${deviceId}/`);
  }

  /**
   * Search for devices by name or model number with fuzzy matching.
   *
   * Results include `match_certainty` (0-100%) and `match_type`.
   *
   * @param {Object} options
   * @param {string} [options.name] - Device name to search.
   * @param {string} [options.modelNumber] - Model number to search.
   * @param {boolean} [options.exact=false] - Only return exact matches.
   * @param {number} [options.page=1] - Page number.
   * @param {number} [options.limit=50] - Results per page (max 50).
   * @returns {Promise<Object>} Search results with match scores.
   */
  async searchDevices({ name, modelNumber, exact = false, page = 1, limit = 50 } = {}) {
    const params = { page, limit };
    if (name) params.name = name;
    if (modelNumber) params.model_number = modelNumber;
    if (exact) params.exact = "true";
    return this._request("/devices/search/", params);
  }

  /**
   * Get type-ahead autocomplete suggestions.
   *
   * @param {Object} options
   * @param {string} options.name - Partial device name.
   * @param {number} [options.limit=10] - Max suggestions (max 50).
   * @returns {Promise<Object>} Autocomplete results.
   */
  async autocomplete({ name, limit = 10 }) {
    return this._request("/devices/autocomplete/", { name, limit });
  }

  /**
   * List devices by manufacturer.
   *
   * @param {Object} options
   * @param {string} options.manufacturer - Brand name (e.g., "Apple").
   * @param {number} [options.page=1]
   * @param {number} [options.limit=50]
   * @returns {Promise<Object>} Filtered device listing.
   */
  async devicesByManufacturer({ manufacturer, page = 1, limit = 50 }) {
    return this._request("/devices/by-manufacturer/", { manufacturer, page, limit });
  }

  /**
   * List devices by release year.
   *
   * @param {Object} options
   * @param {number} options.year - Release year (e.g., 2026).
   * @param {number} [options.page=1]
   * @param {number} [options.limit=50]
   * @returns {Promise<Object>} Filtered device listing.
   */
  async devicesByYear({ year, page = 1, limit = 50 }) {
    return this._request("/devices/by-year/", { year, page, limit });
  }

  /**
   * List devices by type.
   *
   * @param {Object} options
   * @param {string} options.type - "phone", "tablet", "laptop", "wearable", or "other".
   * @param {number} [options.page=1]
   * @param {number} [options.limit=50]
   * @returns {Promise<Object>} Filtered device listing.
   */
  async devicesByType({ type, page = 1, limit = 50 }) {
    return this._request("/devices/by-type/", { type, page, limit });
  }

  // -----------------------------------------------------------------------
  // Specification endpoints
  // -----------------------------------------------------------------------

  /**
   * Get a specific specification category for a device.
   *
   * @param {number} deviceId - Device ID.
   * @param {string} spec - One of: network, body, display, platform, memory,
   *   cameras, sound, communications, features, battery, miscellaneous.
   * @returns {Promise<Object>} Specification data.
   */
  async getDeviceSpec(deviceId, spec) {
    if (!VALID_SPECS.includes(spec)) {
      throw new Error(`Invalid spec "${spec}". Must be one of: ${VALID_SPECS.join(", ")}`);
    }
    return this._request(`/devices/${deviceId}/${spec}/`);
  }

  /** Get display specifications. @param {number} id */
  async getDeviceDisplay(id) { return this.getDeviceSpec(id, "display"); }

  /** Get battery specifications. @param {number} id */
  async getDeviceBattery(id) { return this.getDeviceSpec(id, "battery"); }

  /** Get camera specifications. @param {number} id */
  async getDeviceCameras(id) { return this.getDeviceSpec(id, "cameras"); }

  /** Get platform/chipset specifications. @param {number} id */
  async getDevicePlatform(id) { return this.getDeviceSpec(id, "platform"); }

  /** Get memory/storage specifications. @param {number} id */
  async getDeviceMemory(id) { return this.getDeviceSpec(id, "memory"); }

  /** Get body/dimensions specifications. @param {number} id */
  async getDeviceBody(id) { return this.getDeviceSpec(id, "body"); }

  // -----------------------------------------------------------------------
  // Image endpoints
  // -----------------------------------------------------------------------

  /**
   * Get image gallery metadata for a device.
   *
   * @param {number} deviceId - Device ID.
   * @returns {Promise<Object>} Image gallery metadata.
   */
  async getDeviceImages(deviceId) {
    return this._request(`/devices/${deviceId}/images/`);
  }

  /**
   * Get the URL for a device's primary image.
   * Note: Fetching the image consumes 1 image credit.
   *
   * @param {number} deviceId - Device ID.
   * @returns {string} Image endpoint URL.
   */
  getDeviceImageUrl(deviceId) {
    return `${this.baseUrl}/devices/${deviceId}/image/`;
  }

  // -----------------------------------------------------------------------
  // Manufacturer endpoints
  // -----------------------------------------------------------------------

  /**
   * List all manufacturers/brands.
   *
   * @param {Object} [options]
   * @param {number} [options.page=1]
   * @param {number} [options.limit=50]
   * @returns {Promise<Object>} Paginated manufacturer listing.
   */
  async listManufacturers({ page = 1, limit = 50 } = {}) {
    return this._request("/manufacturers/", { page, limit });
  }

  /**
   * Get a single manufacturer by ID.
   *
   * @param {number} manufacturerId - Manufacturer ID.
   * @returns {Promise<Object>} Manufacturer details.
   */
  async getManufacturer(manufacturerId) {
    return this._request(`/manufacturers/${manufacturerId}/`);
  }
}

// Default export for convenience
export default MobileAPI;
