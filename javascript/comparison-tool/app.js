/**
 * MobileAPI Device Comparison Tool
 *
 * A single-page vanilla JavaScript application for comparing
 * mobile device specifications side by side.
 *
 * Open index.html in a browser -- no build step required.
 * Enter your MobileAPI key in the input bar at the top.
 *
 * Get a free API key: https://mobileapi.dev/signup/
 * API docs: https://mobileapi.dev/docs/
 */

(function () {
    "use strict";

    // -----------------------------------------------------------------------
    // Configuration and state
    // -----------------------------------------------------------------------

    const API_BASE = "https://api.mobileapi.dev";

    const SPEC_CATEGORIES = [
        { key: "display", label: "Display" },
        { key: "platform", label: "Platform" },
        { key: "memory", label: "Memory" },
        { key: "cameras", label: "Cameras" },
        { key: "battery", label: "Battery" },
        { key: "body", label: "Body" },
        { key: "network", label: "Network" },
        { key: "sound", label: "Sound" },
        { key: "communications", label: "Communications" },
        { key: "features", label: "Features" },
        { key: "miscellaneous", label: "Miscellaneous" },
    ];

    const SKIP_KEYS = new Set(["id", "device", "device_id"]);

    const state = {
        apiKey: "",
        devices: [null, null],
        specs: [{}, {}],
    };

    // -----------------------------------------------------------------------
    // DOM references
    // -----------------------------------------------------------------------

    const apiKeyInput = document.getElementById("api-key-input");
    const errorBanner = document.getElementById("error-banner");
    const comparisonOutput = document.getElementById("comparison-output");

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    function debounce(fn, ms) {
        let timer;
        return function (...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), ms);
        };
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function formatKey(key) {
        return key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    }

    function formatValue(val) {
        if (val === null || val === undefined || val === "") return "-";
        if (Array.isArray(val)) return val.join(", ");
        if (typeof val === "object") return JSON.stringify(val);
        return String(val);
    }

    function showError(msg) {
        errorBanner.textContent = msg;
        errorBanner.classList.add("visible");
        setTimeout(() => errorBanner.classList.remove("visible"), 6000);
    }

    function getApiKey() {
        const key = apiKeyInput.value.trim();
        if (!key) {
            showError("Please enter your MobileAPI key above. Get a free one at mobileapi.dev/signup");
            return null;
        }
        return key;
    }

    // -----------------------------------------------------------------------
    // API requests
    // -----------------------------------------------------------------------

    async function apiGet(path, params = {}) {
        const key = getApiKey();
        if (!key) return null;

        const url = new URL(`${API_BASE}${path}`);
        for (const [k, v] of Object.entries(params)) {
            if (v !== null && v !== undefined) url.searchParams.set(k, String(v));
        }

        const response = await fetch(url.toString(), {
            headers: {
                "Authorization": `Bearer ${key}`,
                "Accept": "application/json",
            },
        });

        if (!response.ok) {
            if (response.status === 401) {
                showError("Invalid API key. Check your key or get a new one at mobileapi.dev/signup");
            } else if (response.status === 429) {
                showError("Rate limit exceeded. Wait a moment and try again, or upgrade at mobileapi.dev/#pricing");
            } else {
                showError(`API error: ${response.status}`);
            }
            return null;
        }

        return response.json();
    }

    // -----------------------------------------------------------------------
    // Autocomplete
    // -----------------------------------------------------------------------

    function setupAutocomplete(slot) {
        const input = document.getElementById(`search-${slot}`);
        const dropdown = document.getElementById(`dropdown-${slot}`);
        let items = [];
        let activeIndex = -1;

        const doSearch = debounce(async function (query) {
            if (query.length < 2) {
                dropdown.classList.remove("visible");
                return;
            }

            const data = await apiGet("/devices/autocomplete/", { name: query, limit: 8 });
            if (!data) return;

            items = data.results || [];
            activeIndex = -1;
            renderDropdown();
        }, 250);

        function renderDropdown() {
            if (items.length === 0) {
                dropdown.classList.remove("visible");
                return;
            }

            dropdown.innerHTML = items.map((device, i) => {
                const imgSrc = device.main_image_b64
                    ? `data:image/png;base64,${device.main_image_b64}`
                    : "";
                const imgHtml = imgSrc
                    ? `<img src="${imgSrc}" alt="">`
                    : `<div class="img-placeholder"></div>`;
                return `<div class="autocomplete-item${i === activeIndex ? " active" : ""}" data-index="${i}">
                    ${imgHtml}
                    <div><div class="item-name">${escapeHtml(device.name)}</div></div>
                </div>`;
            }).join("");

            dropdown.classList.add("visible");
        }

        input.addEventListener("input", function () {
            doSearch(this.value.trim());
        });

        input.addEventListener("keydown", function (e) {
            if (!dropdown.classList.contains("visible")) return;
            if (e.key === "ArrowDown") {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
                renderDropdown();
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
                renderDropdown();
            } else if (e.key === "Enter" && activeIndex >= 0) {
                e.preventDefault();
                selectDevice(slot, items[activeIndex]);
                dropdown.classList.remove("visible");
            } else if (e.key === "Escape") {
                dropdown.classList.remove("visible");
            }
        });

        dropdown.addEventListener("click", function (e) {
            const item = e.target.closest(".autocomplete-item");
            if (!item) return;
            selectDevice(slot, items[parseInt(item.dataset.index)]);
            dropdown.classList.remove("visible");
        });

        document.addEventListener("click", function (e) {
            if (!e.target.closest(`#search-panel-${slot}`)) {
                dropdown.classList.remove("visible");
            }
        });
    }

    // -----------------------------------------------------------------------
    // Device selection and loading
    // -----------------------------------------------------------------------

    async function selectDevice(slot, deviceSummary) {
        const input = document.getElementById(`search-${slot}`);
        const card = document.getElementById(`card-${slot}`);

        input.value = deviceSummary.name;

        // Loading state
        card.innerHTML = `<div class="loading-spinner"></div>
            <p style="margin-top:0.75rem;color:var(--text-secondary);font-size:0.85rem;">Loading...</p>`;
        card.classList.remove("has-device");

        // Fetch device data
        const device = await apiGet(`/devices/${deviceSummary.id}/`);
        if (!device) {
            card.innerHTML = `<p style="color:var(--danger);">Failed to load device</p>`;
            return;
        }

        state.devices[slot] = device;
        state.specs[slot] = {};
        renderDeviceCard(slot);

        // Fetch all spec categories in parallel
        const promises = SPEC_CATEGORIES.map(async (cat) => {
            try {
                const data = await apiGet(`/devices/${device.id}/${cat.key}/`);
                if (data) state.specs[slot][cat.key] = data;
            } catch (e) {
                // Skip failed spec categories
            }
        });
        await Promise.all(promises);

        renderComparison();
    }

    function clearDevice(slot) {
        state.devices[slot] = null;
        state.specs[slot] = {};
        document.getElementById(`card-${slot}`).innerHTML =
            `<p class="placeholder-text">Search and select a device above</p>`;
        document.getElementById(`card-${slot}`).classList.remove("has-device");
        document.getElementById(`search-${slot}`).value = "";
        renderComparison();
    }

    // Make clearDevice available to onclick handlers
    window.clearDevice = clearDevice;

    // -----------------------------------------------------------------------
    // Rendering
    // -----------------------------------------------------------------------

    function renderDeviceCard(slot) {
        const device = state.devices[slot];
        if (!device) return;

        const card = document.getElementById(`card-${slot}`);
        const imgSrc = device.main_image_b64
            ? `data:image/png;base64,${device.main_image_b64}`
            : "";
        const imgHtml = imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(device.name)}">` : "";

        card.innerHTML = `
            ${imgHtml}
            <h3>${escapeHtml(device.name)}</h3>
            <button class="clear-btn" onclick="clearDevice(${slot})">Remove</button>
        `;
        card.classList.add("has-device");
    }

    function renderComparison() {
        if (!state.devices[0] || !state.devices[1]) {
            const msg = (state.devices[0] || state.devices[1])
                ? "Select one more device to start comparing"
                : "Select two devices to compare their specifications";
            const hint = (!state.devices[0] && !state.devices[1])
                ? `<p class="hint">Try searching for "iPhone 16 Pro" and "Samsung Galaxy S25 Ultra"</p>`
                : "";
            comparisonOutput.innerHTML = `<div class="empty-state"><p>${msg}</p>${hint}</div>`;
            return;
        }

        let html = "";

        for (const cat of SPEC_CATEGORIES) {
            const spec0 = state.specs[0][cat.key];
            const spec1 = state.specs[1][cat.key];
            if (!spec0 && !spec1) continue;

            const allKeys = new Set();
            if (spec0) Object.keys(spec0).forEach(k => allKeys.add(k));
            if (spec1) Object.keys(spec1).forEach(k => allKeys.add(k));

            const keys = [...allKeys].filter(k => !SKIP_KEYS.has(k));
            if (keys.length === 0) continue;

            html += `<div class="comparison-section"><h2>${escapeHtml(cat.label)}</h2>`;
            html += `<table class="comparison-table"><thead><tr>
                <th>Spec</th>
                <th>${escapeHtml(state.devices[0].name)}</th>
                <th>${escapeHtml(state.devices[1].name)}</th>
            </tr></thead><tbody>`;

            for (const key of keys) {
                const val0 = spec0 ? formatValue(spec0[key]) : "-";
                const val1 = spec1 ? formatValue(spec1[key]) : "-";
                html += `<tr>
                    <th>${escapeHtml(formatKey(key))}</th>
                    <td>${escapeHtml(val0)}</td>
                    <td>${escapeHtml(val1)}</td>
                </tr>`;
            }

            html += `</tbody></table></div>`;
        }

        if (!html) {
            html = `<div class="empty-state"><p>Loading specifications...</p>
                <div class="loading-spinner"></div></div>`;
        }

        comparisonOutput.innerHTML = html;
    }

    // -----------------------------------------------------------------------
    // Persistence: remember API key in localStorage
    // -----------------------------------------------------------------------

    const savedKey = localStorage.getItem("mobileapi_key");
    if (savedKey) {
        apiKeyInput.value = savedKey;
    }

    apiKeyInput.addEventListener("change", function () {
        const key = this.value.trim();
        if (key) {
            localStorage.setItem("mobileapi_key", key);
        } else {
            localStorage.removeItem("mobileapi_key");
        }
    });

    // -----------------------------------------------------------------------
    // Initialize
    // -----------------------------------------------------------------------

    setupAutocomplete(0);
    setupAutocomplete(1);
})();
