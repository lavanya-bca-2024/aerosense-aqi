import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  sanitizeInput,
  POPULAR_INDIAN_CITIES,
  DEFAULT_CITY,
  searchCities,
  reverseGeocode,
  fetchAirQualityData,
} from "./openMeteo.js";

import {
  sanitizeTextInput,
  FALLBACK_MODELS,
  getGeminiApiKey,
  hasGeminiApiKey,
  getApiKeySource,
  setGeminiApiKey,
} from "./gemini.js";

import {
  HEALTH_PROFILES,
  DEFAULT_HEALTH_PROFILE,
  ACTIVITY_PRESETS,
  DEFAULT_ACTIVITY,
  BREEZY_QUICK_QUESTIONS,
  createFallbackAdvice,
} from "../constants/airQualityConstants.js";

describe("Input Sanitization Suite (Security & Prompt Injection Defenses)", () => {
  it("sanitizeInput: should trim leading and trailing whitespace", () => {
    assert.equal(sanitizeInput("   Bengaluru   "), "Bengaluru");
  });

  it("sanitizeInput: should strip unprintable control characters", () => {
    const dirty = "New\u0000Delhi\u001F\u007F";
    assert.equal(sanitizeInput(dirty), "NewDelhi");
  });

  it("sanitizeInput: should enforce maxLength truncation cleanly", () => {
    const long = "A".repeat(150);
    const sanitized = sanitizeInput(long, 50);
    assert.equal(sanitized.length, 50);
    assert.equal(sanitized, "A".repeat(50));
  });

  it("sanitizeInput: should return empty string for non-string inputs", () => {
    assert.equal(sanitizeInput(null), "");
    assert.equal(sanitizeInput(undefined), "");
    assert.equal(sanitizeInput(12345), "");
    assert.equal(sanitizeInput({ city: "Delhi" }), "");
    assert.equal(sanitizeInput(["Pune"]), "");
  });

  it("sanitizeInput: should preserve standard international city names", () => {
    assert.equal(sanitizeInput("São Paulo"), "São Paulo");
    assert.equal(sanitizeInput("Zürich"), "Zürich");
  });

  it("sanitizeTextInput: should trim and strip control characters from prompt text", () => {
    const dirtyPrompt = "  \u0001Morning Jog in \u0008Koramangala \u001B ";
    assert.equal(sanitizeTextInput(dirtyPrompt), "Morning Jog in Koramangala");
  });

  it("sanitizeTextInput: should enforce custom max length for health context", () => {
    const text = "Asthma / Respiratory Sensitivity ".repeat(10);
    const sanitized = sanitizeTextInput(text, 60);
    assert.equal(sanitized.length, 60);
  });

  it("sanitizeTextInput: should return empty string for null, undefined, booleans, and objects", () => {
    assert.equal(sanitizeTextInput(null), "");
    assert.equal(sanitizeTextInput(undefined), "");
    assert.equal(sanitizeTextInput(true), "");
    assert.equal(sanitizeTextInput({}), "");
  });
});

describe("Centralized Air Quality Constants Integrity", () => {
  it("POPULAR_INDIAN_CITIES: should contain 10 unique cities with valid coordinates", () => {
    assert.ok(Array.isArray(POPULAR_INDIAN_CITIES));
    assert.equal(POPULAR_INDIAN_CITIES.length, 10);

    const names = new Set();
    for (const city of POPULAR_INDIAN_CITIES) {
      assert.ok(city.name && typeof city.name === "string");
      assert.ok(!names.has(city.name), `Duplicate city: ${city.name}`);
      names.add(city.name);
      assert.equal(city.country, "India");
      assert.ok(typeof city.latitude === "number");
      assert.ok(typeof city.longitude === "number");
      assert.ok(city.latitude >= -90 && city.latitude <= 90);
      assert.ok(city.longitude >= -180 && city.longitude <= 180);
      assert.ok(city.admin1 && typeof city.admin1 === "string");
      assert.ok(city.tag && typeof city.tag === "string");
    }
  });

  it("DEFAULT_CITY: should be Bengaluru with exact decimal coordinates", () => {
    assert.equal(DEFAULT_CITY.name, "Bengaluru");
    assert.equal(DEFAULT_CITY.admin1, "Karnataka");
    assert.equal(DEFAULT_CITY.country, "India");
    assert.equal(DEFAULT_CITY.latitude, 12.9719);
    assert.equal(DEFAULT_CITY.longitude, 77.5937);
  });

  it("HEALTH_PROFILES: should define 4 distinct vulnerability profiles with valid iconNames", () => {
    assert.equal(HEALTH_PROFILES.length, 4);
    const ids = new Set();
    const validIcons = ["Users", "HeartPulse", "Zap", "Baby"];

    for (const profile of HEALTH_PROFILES) {
      assert.ok(profile.id && !ids.has(profile.id), `Duplicate profile id: ${profile.id}`);
      ids.add(profile.id);
      assert.ok(profile.label);
      assert.ok(profile.subtitle);
      assert.ok(profile.badge);
      assert.ok(validIcons.includes(profile.iconName), `Unknown icon: ${profile.iconName}`);
    }
    assert.equal(DEFAULT_HEALTH_PROFILE, "General Public");
  });

  it("ACTIVITY_PRESETS: should be a non-empty string array and DEFAULT_ACTIVITY should be first", () => {
    assert.ok(ACTIVITY_PRESETS.length >= 4);
    assert.equal(DEFAULT_ACTIVITY, ACTIVITY_PRESETS[0]);
    for (const act of ACTIVITY_PRESETS) {
      assert.equal(typeof act, "string");
      assert.ok(act.trim().length > 3);
    }
  });

  it("BREEZY_QUICK_QUESTIONS: should be exactly 4 question strings ending with '?'", () => {
    assert.equal(BREEZY_QUICK_QUESTIONS.length, 4);
    for (const q of BREEZY_QUICK_QUESTIONS) {
      assert.equal(typeof q, "string");
      assert.ok(q.endsWith("?"), `Question must end with '?': "${q}"`);
    }
  });

  it("createFallbackAdvice: should adapt verdict and tips for Good (AQI 35), Caution (115), and Avoid (180)", () => {
    const goodAdvice = createFallbackAdvice(35);
    assert.equal(goodAdvice.verdict, "Safe");
    assert.equal(goodAdvice.tips.length, 3);
    assert.equal(goodAdvice.tips[0].action, "Mask Optional");
    assert.equal(goodAdvice.tips[2].action, "Recirculate Air");

    const cautionAdvice = createFallbackAdvice(115);
    assert.equal(cautionAdvice.verdict, "Caution");
    assert.equal(cautionAdvice.tips[0].action, "Wear N95 Mask");
    assert.equal(cautionAdvice.tips[2].action, "Run HEPA Purifier");

    const poorAdvice = createFallbackAdvice(180);
    assert.equal(poorAdvice.verdict, "Avoid");
    assert.equal(poorAdvice.tips[0].action, "Wear N95 Mask");

    const customReason = createFallbackAdvice(50, "Custom context reason.");
    assert.equal(customReason.verdictReason, "Custom context reason.");
  });
});

describe("Open-Meteo Coordinate Validation & Edge Cases", () => {
  it("searchCities: should return empty array for short, null, whitespace, or undefined queries", async () => {
    assert.deepEqual(await searchCities(""), []);
    assert.deepEqual(await searchCities("a"), []);
    assert.deepEqual(await searchCities("   "), []);
    assert.deepEqual(await searchCities(null), []);
    assert.deepEqual(await searchCities(undefined), []);
  });

  it("reverseGeocode: should reject on out-of-range, non-numeric, boolean, Infinity, and null coordinates", async () => {
    const invalidCases = [
      [999, 77.5],
      [-90.1, 77.5],
      [12.9, 180.1],
      [12.9, -180.1],
      [12.9, "not-a-number"],
      [null, null],
      ["", 77.5],
      [true, 77.5],
      [Infinity, 77.5],
    ];

    for (const [lat, lon] of invalidCases) {
      await assert.rejects(
        async () => reverseGeocode(lat, lon),
        { message: /Invalid geographic coordinates/ }
      );
    }
  });

  it("fetchAirQualityData: should reject on null, undefined, NaN, strings, and out-of-bounds coords", async () => {
    const invalidCases = [
      [null, 77.5],
      [12.9, undefined],
      ["invalid", "invalid"],
      [95, 77.5],
      [12.9, -200],
      [NaN, 77.5],
      [12.9, Infinity],
    ];

    for (const [lat, lon] of invalidCases) {
      await assert.rejects(
        async () => fetchAirQualityData(lat, lon),
        { message: /Invalid coordinates for air quality query/ }
      );
    }
  });
});

describe("Gemini Model Architecture & Fallback Ordering", () => {
  it("FALLBACK_MODELS: should specify active models in strict cascading priority", () => {
    assert.ok(Array.isArray(FALLBACK_MODELS));
    assert.ok(FALLBACK_MODELS.length >= 4);

    assert.equal(FALLBACK_MODELS[0], "gemini-3.5-flash-lite");
    assert.equal(FALLBACK_MODELS[1], "gemini-2.5-flash-lite");
    assert.equal(FALLBACK_MODELS[2], "gemini-2.5-flash");
    assert.equal(FALLBACK_MODELS[3], "gemini-3.1-flash-lite-preview");

    assert.ok(!FALLBACK_MODELS.includes("gemini-2.0-flash"));
    assert.ok(!FALLBACK_MODELS.includes("gemini-2.0-flash-lite"));
  });

  it("getGeminiApiKey & hasGeminiApiKey: should return correct types safely", () => {
    assert.equal(typeof getGeminiApiKey(), "string");
    assert.equal(typeof hasGeminiApiKey(), "boolean");
    assert.ok(["env", "local", "none"].includes(getApiKeySource()));
  });

  it("setGeminiApiKey: should handle empty string, null, and undefined without crashing", () => {
    assert.doesNotThrow(() => setGeminiApiKey(""));
    assert.doesNotThrow(() => setGeminiApiKey(null));
    assert.doesNotThrow(() => setGeminiApiKey(undefined));
  });
});
