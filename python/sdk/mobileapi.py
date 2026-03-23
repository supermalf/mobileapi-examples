"""
MobileAPI Python SDK

A lightweight wrapper for the MobileAPI.dev REST API, providing access
to specifications, images, and pricing data for 27,000+ mobile devices.

Usage:
    from mobileapi import MobileAPI

    api = MobileAPI()  # reads MOBILEAPI_KEY from environment
    results = api.search_devices(name="iPhone 16 Pro")
    for device in results["results"]:
        print(f"{device['name']} - {device['match_certainty']}% match")

Full API docs: https://mobileapi.dev/docs/
Get your free API key: https://mobileapi.dev/signup/
"""

from __future__ import annotations

import os
import time
from typing import Any, Optional
from urllib.parse import urlencode

import requests


class MobileAPIError(Exception):
    """Base exception for MobileAPI errors."""

    def __init__(self, message: str, status_code: Optional[int] = None, response: Optional[dict] = None):
        super().__init__(message)
        self.status_code = status_code
        self.response = response


class AuthenticationError(MobileAPIError):
    """Raised when the API key is missing or invalid (401)."""
    pass


class PermissionError(MobileAPIError):
    """Raised when the API key lacks permission for the resource (403)."""
    pass


class RateLimitError(MobileAPIError):
    """Raised when the rate limit is exceeded (429)."""

    def __init__(self, message: str, retry_after: Optional[float] = None, **kwargs: Any):
        super().__init__(message, **kwargs)
        self.retry_after = retry_after


class NotFoundError(MobileAPIError):
    """Raised when the requested resource is not found (204/404)."""
    pass


class RateLimitInfo:
    """Parsed rate limit information from response headers."""

    def __init__(self, limit: Optional[int], remaining: Optional[int], reset: Optional[float]):
        self.limit = limit
        self.remaining = remaining
        self.reset = reset

    def __repr__(self) -> str:
        return f"RateLimitInfo(limit={self.limit}, remaining={self.remaining}, reset={self.reset})"

    @property
    def seconds_until_reset(self) -> Optional[float]:
        """Seconds until the rate limit resets, or None if unknown."""
        if self.reset is None:
            return None
        return max(0, self.reset - time.time())


class MobileAPI:
    """
    Client for the MobileAPI.dev REST API.

    Provides methods for searching, listing, and retrieving detailed
    specifications for 27,000+ mobile devices.

    Args:
        api_key: Your MobileAPI key. If not provided, reads from the
                 MOBILEAPI_KEY environment variable.
        base_url: API base URL. Defaults to https://api.mobileapi.dev.
        timeout: Request timeout in seconds. Defaults to 30.

    Raises:
        AuthenticationError: If no API key is provided or found in environment.

    Example:
        >>> api = MobileAPI()
        >>> device = api.get_device(42)
        >>> print(device["name"])
        'Samsung Galaxy S25 Ultra'
    """

    BASE_URL = "https://api.mobileapi.dev"

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: int = 30,
    ):
        self.api_key = api_key or os.environ.get("MOBILEAPI_KEY")
        if not self.api_key:
            raise AuthenticationError(
                "API key required. Pass api_key or set the MOBILEAPI_KEY environment variable. "
                "Get a free key at https://mobileapi.dev/signup/"
            )

        self.base_url = (base_url or self.BASE_URL).rstrip("/")
        self.timeout = timeout
        self.last_rate_limit: Optional[RateLimitInfo] = None

        self._session = requests.Session()
        self._session.headers.update({
            "Authorization": f"Bearer {self.api_key}",
            "Accept": "application/json",
        })

    def _parse_rate_limit(self, headers: dict) -> RateLimitInfo:
        """Extract rate limit info from response headers."""
        def _get_int(key: str) -> Optional[int]:
            val = headers.get(key)
            return int(val) if val is not None else None

        def _get_float(key: str) -> Optional[float]:
            val = headers.get(key)
            return float(val) if val is not None else None

        return RateLimitInfo(
            limit=_get_int("X-RateLimit-Limit"),
            remaining=_get_int("X-RateLimit-Remaining"),
            reset=_get_float("X-RateLimit-Reset"),
        )

    def _request(self, method: str, path: str, params: Optional[dict] = None) -> Any:
        """
        Make an authenticated request to the API.

        Args:
            method: HTTP method (GET, POST, etc.).
            path: URL path relative to base_url (e.g., /devices/).
            params: Optional query parameters.

        Returns:
            Parsed JSON response.

        Raises:
            AuthenticationError: On 401 responses.
            PermissionError: On 403 responses.
            RateLimitError: On 429 responses.
            NotFoundError: On 204 or 404 responses.
            MobileAPIError: On other error responses.
        """
        url = f"{self.base_url}{path}"

        # Remove None values from params
        if params:
            params = {k: v for k, v in params.items() if v is not None}

        try:
            response = self._session.request(
                method=method,
                url=url,
                params=params,
                timeout=self.timeout,
            )
        except requests.exceptions.ConnectionError as exc:
            raise MobileAPIError(f"Connection error: {exc}") from exc
        except requests.exceptions.Timeout as exc:
            raise MobileAPIError(f"Request timed out after {self.timeout}s") from exc
        except requests.exceptions.RequestException as exc:
            raise MobileAPIError(f"Request failed: {exc}") from exc

        # Parse rate limit headers on every response
        self.last_rate_limit = self._parse_rate_limit(response.headers)

        # Handle error status codes
        if response.status_code == 204:
            raise NotFoundError("No content found", status_code=204)
        elif response.status_code == 401:
            raise AuthenticationError(
                "Authentication failed. Check your API key.",
                status_code=401,
            )
        elif response.status_code == 403:
            raise PermissionError(
                "Permission denied. Your plan may not include this endpoint.",
                status_code=403,
            )
        elif response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            raise RateLimitError(
                "Rate limit exceeded. Slow down or upgrade your plan at https://mobileapi.dev/#pricing",
                status_code=429,
                retry_after=float(retry_after) if retry_after else None,
            )
        elif response.status_code >= 400:
            try:
                body = response.json()
            except ValueError:
                body = {"detail": response.text}
            raise MobileAPIError(
                f"API error {response.status_code}: {body.get('detail', response.text)}",
                status_code=response.status_code,
                response=body,
            )

        return response.json()

    # -------------------------------------------------------------------------
    # Device endpoints
    # -------------------------------------------------------------------------

    def list_devices(self, page: int = 1, limit: int = 50) -> dict:
        """
        List devices with pagination.

        Args:
            page: Page number (starts at 1).
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list of devices.

        Example:
            >>> data = api.list_devices(page=1, limit=10)
            >>> print(f"Total devices: {data['total']}")
            >>> for device in data["results"]:
            ...     print(device["name"])
        """
        return self._request("GET", "/devices/", params={"page": page, "limit": limit})

    def get_device(self, device_id: int) -> dict:
        """
        Get a single device by its ID.

        Args:
            device_id: The numeric device ID.

        Returns:
            Dict with full device details.

        Example:
            >>> device = api.get_device(42)
            >>> print(device["name"])
        """
        return self._request("GET", f"/devices/{device_id}/")

    def search_devices(
        self,
        name: Optional[str] = None,
        model_number: Optional[str] = None,
        exact: bool = False,
        page: int = 1,
        limit: int = 50,
    ) -> dict:
        """
        Search for devices by name or model number with fuzzy matching.

        Each result includes a match_certainty percentage (100 = exact match,
        70-99 = fuzzy match) and a match_type field.

        Note: You cannot combine name and model_number in the same request.

        Args:
            name: Device name to search for (e.g., "Samsung Galaxy S25").
            model_number: Model number to search for (e.g., "SM-S926B").
            exact: If True, only return exact matches.
            page: Page number.
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list with match scores.

        Example:
            >>> results = api.search_devices(name="iPhone 16 Pro")
            >>> for device in results["results"]:
            ...     print(f"{device['name']} ({device['match_certainty']}% match)")
        """
        params: dict[str, Any] = {"page": page, "limit": limit}
        if name:
            params["name"] = name
        if model_number:
            params["model_number"] = model_number
        if exact:
            params["exact"] = "true"
        return self._request("GET", "/devices/search/", params=params)

    def autocomplete(self, name: str, limit: int = 10) -> dict:
        """
        Get type-ahead suggestions as the user types.

        Args:
            name: Partial device name (e.g., "sam gal").
            limit: Max number of suggestions (max 50).

        Returns:
            Dict with "results" list of matching devices.

        Example:
            >>> suggestions = api.autocomplete("iph")
            >>> for device in suggestions["results"]:
            ...     print(device["name"])
        """
        return self._request("GET", "/devices/autocomplete/", params={"name": name, "limit": limit})

    def devices_by_manufacturer(self, manufacturer: str, page: int = 1, limit: int = 50) -> dict:
        """
        List devices filtered by manufacturer/brand.

        Args:
            manufacturer: Brand name (e.g., "Apple", "Samsung", "Google").
            page: Page number.
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list.

        Example:
            >>> apple_devices = api.devices_by_manufacturer("Apple")
            >>> print(f"Apple has {apple_devices['total']} devices")
        """
        return self._request("GET", "/devices/by-manufacturer/", params={
            "manufacturer": manufacturer, "page": page, "limit": limit,
        })

    def devices_by_year(self, year: int, page: int = 1, limit: int = 50) -> dict:
        """
        List devices filtered by release year.

        Args:
            year: Release year (e.g., 2026).
            page: Page number.
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list.

        Example:
            >>> new_devices = api.devices_by_year(2026)
            >>> print(f"{new_devices['total']} devices released in 2026")
        """
        return self._request("GET", "/devices/by-year/", params={
            "year": year, "page": page, "limit": limit,
        })

    def devices_by_type(self, device_type: str, page: int = 1, limit: int = 50) -> dict:
        """
        List devices filtered by type.

        Args:
            device_type: One of "phone", "tablet", "laptop", "wearable", "other".
            page: Page number.
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list.

        Example:
            >>> tablets = api.devices_by_type("tablet")
            >>> for device in tablets["results"]:
            ...     print(device["name"])
        """
        return self._request("GET", "/devices/by-type/", params={
            "type": device_type, "page": page, "limit": limit,
        })

    # -------------------------------------------------------------------------
    # Specification endpoints
    # -------------------------------------------------------------------------

    def get_device_spec(self, device_id: int, spec: str) -> dict:
        """
        Get a specific specification category for a device.

        Args:
            device_id: The numeric device ID.
            spec: Spec category -- one of: network, body, display, platform,
                  memory, cameras, sound, communications, features, battery,
                  miscellaneous.

        Returns:
            Dict with the specification data.

        Example:
            >>> display = api.get_device_spec(42, "display")
            >>> print(display)
        """
        valid_specs = {
            "network", "body", "display", "platform", "memory",
            "cameras", "sound", "communications", "features",
            "battery", "miscellaneous",
        }
        if spec not in valid_specs:
            raise ValueError(f"Invalid spec '{spec}'. Must be one of: {', '.join(sorted(valid_specs))}")
        return self._request("GET", f"/devices/{device_id}/{spec}/")

    def get_device_display(self, device_id: int) -> dict:
        """Get display specifications for a device."""
        return self.get_device_spec(device_id, "display")

    def get_device_battery(self, device_id: int) -> dict:
        """Get battery specifications for a device."""
        return self.get_device_spec(device_id, "battery")

    def get_device_cameras(self, device_id: int) -> dict:
        """Get camera specifications for a device."""
        return self.get_device_spec(device_id, "cameras")

    def get_device_platform(self, device_id: int) -> dict:
        """Get platform/chipset specifications for a device."""
        return self.get_device_spec(device_id, "platform")

    def get_device_memory(self, device_id: int) -> dict:
        """Get memory/storage specifications for a device."""
        return self.get_device_spec(device_id, "memory")

    def get_device_body(self, device_id: int) -> dict:
        """Get body/dimensions specifications for a device."""
        return self.get_device_spec(device_id, "body")

    def get_device_network(self, device_id: int) -> dict:
        """Get network specifications for a device."""
        return self.get_device_spec(device_id, "network")

    def get_device_sound(self, device_id: int) -> dict:
        """Get sound specifications for a device."""
        return self.get_device_spec(device_id, "sound")

    def get_device_communications(self, device_id: int) -> dict:
        """Get communications specifications (WiFi, Bluetooth, etc.)."""
        return self.get_device_spec(device_id, "communications")

    def get_device_features(self, device_id: int) -> dict:
        """Get sensor and feature specifications for a device."""
        return self.get_device_spec(device_id, "features")

    def get_device_miscellaneous(self, device_id: int) -> dict:
        """Get miscellaneous specifications for a device."""
        return self.get_device_spec(device_id, "miscellaneous")

    # -------------------------------------------------------------------------
    # Image endpoints
    # -------------------------------------------------------------------------

    def get_device_images(self, device_id: int) -> dict:
        """
        Get image gallery metadata for a device.

        Args:
            device_id: The numeric device ID.

        Returns:
            Dict with image metadata (URLs, dimensions, etc.).

        Example:
            >>> images = api.get_device_images(42)
            >>> for img in images.get("results", []):
            ...     print(img)
        """
        return self._request("GET", f"/devices/{device_id}/images/")

    def get_device_image_url(self, device_id: int) -> str:
        """
        Get the URL for a device's primary image.

        This does not consume an image credit -- it returns the URL.
        Fetching the image itself consumes 1 image credit.

        Args:
            device_id: The numeric device ID.

        Returns:
            The image endpoint URL as a string.
        """
        return f"{self.base_url}/devices/{device_id}/image/"

    # -------------------------------------------------------------------------
    # Manufacturer endpoints
    # -------------------------------------------------------------------------

    def list_manufacturers(self, page: int = 1, limit: int = 50) -> dict:
        """
        List all device manufacturers/brands.

        Args:
            page: Page number.
            limit: Results per page (max 50).

        Returns:
            Dict with pagination info and "results" list of manufacturers.

        Example:
            >>> brands = api.list_manufacturers()
            >>> for brand in brands["results"]:
            ...     print(brand["name"])
        """
        return self._request("GET", "/manufacturers/", params={"page": page, "limit": limit})

    def get_manufacturer(self, manufacturer_id: int) -> dict:
        """
        Get details for a single manufacturer.

        Args:
            manufacturer_id: The numeric manufacturer ID.

        Returns:
            Dict with manufacturer details.
        """
        return self._request("GET", f"/manufacturers/{manufacturer_id}/")
