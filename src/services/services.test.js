import test, { describe, it } from "node:test";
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

  it("sanitizeTextInput: should trim and strip control characters from prompt text", () => {
    const dirtyPrompt = "  \u0001Morning Jog in \u0008Koramangala \u001B ";
    assert.equal(sanitizeTextInput(dirtyPrompt), "Morning Jog in Koramangala");
  });

  it("sanitizeTextInput: should enforce custom max length for health context", () => {
    const text = "Asthma / Respiratory Sensitivity ".repeat(10);
    const sanitized = sanitizeTextInput(text, 60);
    assert.equal(sanitized.length, 60);
  });

  it("sanitizeTextInput: should return empty string for null, undefined, or empty objects", () => {
    assert.equal(sanitizeTextInput(null), "");
    assert.equal(sanitizeTextInput(undefined), "");
    assert.equal(sanitizeTextInput(true), "");
    assert.equal(sanitizeTextInput({}), "");
  });
});

describe("Open-Meteo Configuration & Response Validation Edge Cases", () => {
  it("POPULAR_INDIAN_CITIES: should contain at least 10 major hubs with valid coordinates", () => {
    assert.ok(Array.isArray(POPULAR_INDIAN_CITIES));
    assert.ok(POPULAR_INDIAN_CITIES.length >= 10);

    for (const city of POPULAR_INDIAN_CITIES) {
      assert.ok(city.name && typeof city.name === "string");
      assert.equal(city.country, "India");
      assert.ok(typeof city.latitude === "number");
      assert.ok(typeof city.longitude === "number");
      assert.ok(city.latitude >= -90 && city.latitude <= 90);
      assert.ok(city.longitude >= -180 && city.longitude <= 180);
      assert.ok(city.admin1 && typeof city.admin1 === "string");
      assert.ok(city.tag && typeof city.tag === "string");
    }
  });

  it("DEFAULT_CITY: should default to Bengaluru with exact coordinates", () => {
    assert.equal(DEFAULT_CITY.name, "Bengaluru");
    assert.equal(DEFAULT_CITY.admin1, "Karnataka");
    assert.equal(DEFAULT_CITY.country, "India");
    assert.equal(DEFAULT_CITY.latitude, 12.9719);
    assert.equal(DEFAULT_CITY.longitude, 77.5937);
  });

  it("searchCities: should return empty array for short or whitespace queries without network call", async () => {
    const resultEmpty = await searchCities("");
    const resultSingle = await searchCities("a");
    const resultWhitespace = await searchCities("   ");
    const resultNull = await searchCities(null);

    assert.deepEqual(resultEmpty, []);
    assert.deepEqual(resultSingle, []);
    assert.deepEqual(resultWhitespace, []);
    assert.deepEqual(resultNull, []);
  });

  it("reverseGeocode: should reject or throw on invalid latitude or longitude", async () => {
    await assert.rejects(
      async () => {
        await reverseGeocode(999, 77.5);
      },
      {
        message: /Invalid geographic coordinates/,
      }
    );

    await assert.rejects(
      async () => {
        await reverseGeocode(12.9, "not-a-number");
      },
      {
        message: /Invalid geographic coordinates/,
      }
    );

    await assert.rejects(
      async () => {
        await reverseGeocode(null, null);
      },
      {
        message: /Invalid geographic coordinates/,
      }
    );
  });

  it("fetchAirQualityData: should reject on invalid coordinate parameters", async () => {
    await assert.rejects(
      async () => {
        await fetchAirQualityData(null, 77.5);
      },
      {
        message: /Invalid coordinates for air quality query/,
      }
    );

    await assert.rejects(
      async () => {
        await fetchAirQualityData("invalid", "invalid");
      },
      {
        message: /Invalid coordinates for air quality query/,
      }
    );
  });
});

describe("Gemini Model Architecture & Fallback Ordering", () => {
  it("FALLBACK_MODELS: should specify active models in strict cascading priority", () => {
    assert.ok(Array.isArray(FALLBACK_MODELS));
    assert.ok(FALLBACK_MODELS.length >= 4);

    // Primary model must be gemini-3.5-flash-lite
    assert.equal(FALLBACK_MODELS[0], "gemini-3.5-flash-lite");
    // Cascading fallbacks
    assert.equal(FALLBACK_MODELS[1], "gemini-2.5-flash-lite");
    assert.equal(FALLBACK_MODELS[2], "gemini-2.5-flash");
    assert.equal(FALLBACK_MODELS[3], "gemini-3.1-flash-lite-preview");

    // Strictly ensure discontinued 404 models are not in the list
    assert.ok(!FALLBACK_MODELS.includes("gemini-2.0-flash"));
    assert.ok(!FALLBACK_MODELS.includes("gemini-2.0-flash-lite"));
  });

  it("getGeminiApiKey & hasGeminiApiKey: should return valid string and boolean safely", () => {
    const key = getGeminiApiKey();
    assert.ok(typeof key === "string");

    const hasKey = hasGeminiApiKey();
    assert.ok(typeof hasKey === "boolean");

    const source = getApiKeySource();
    assert.ok(["env", "local", "none"].includes(source));
  });

  it("setGeminiApiKey: should handle null or empty key cleanly without crashing", () => {
    assert.doesNotThrow(() => {
      setGeminiApiKey("");
      setGeminiApiKey(null);
    });
  });
});
