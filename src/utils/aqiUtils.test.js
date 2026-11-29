import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AQI_LEVELS,
  getAqiCategory,
  POLLUTANT_INFO,
  getPollutantSeverity,
} from "./aqiUtils.js";

describe("AQI Classifications & Exact Boundary Transitions (US EPA + CPCB NAAQS)", () => {
  it("should define all 6 official AQI ranges with valid hex colors, badges, and verdicts", () => {
    assert.equal(AQI_LEVELS.length, 6);
    for (const level of AQI_LEVELS) {
      assert.ok(level.label, "Level must have a label");
      assert.ok(level.cpcbCategory, "Level must have a CPCB category");
      assert.ok(level.color.startsWith("#"), "Color must be a hex code");
      assert.ok(level.badge, "Badge classes must be present");
      assert.ok(
        ["Safe", "Caution", "Avoid"].includes(level.verdict),
        "Verdict must be Safe, Caution, or Avoid"
      );
    }
  });

  it("Boundary 0 & 50: should classify lower and upper bounds of Good AQI as Safe", () => {
    const atZero = getAqiCategory(0);
    assert.equal(atZero.label, "Good");
    assert.equal(atZero.cpcbCategory, "Good");
    assert.equal(atZero.verdict, "Safe");
    assert.equal(atZero.color, "#059669");

    const atFifty = getAqiCategory(50);
    assert.equal(atFifty.label, "Good");
    assert.equal(atFifty.cpcbCategory, "Good");
    assert.equal(atFifty.verdict, "Safe");
  });

  it("Boundary 51 & 100: should classify Moderate AQI (51–100) as CPCB Satisfactory / Safe", () => {
    const at51 = getAqiCategory(51);
    assert.equal(at51.label, "Moderate");
    assert.equal(at51.cpcbCategory, "Satisfactory");
    assert.equal(at51.verdict, "Safe");
    assert.equal(at51.color, "#d97706");

    const at100 = getAqiCategory(100);
    assert.equal(at100.label, "Moderate");
    assert.equal(at100.cpcbCategory, "Satisfactory");
    assert.equal(at100.verdict, "Safe");
  });

  it("Boundary 101 & 150: should classify Sensitive Groups (101–150) as CPCB Moderate / Caution", () => {
    const at101 = getAqiCategory(101);
    assert.equal(at101.label, "Sensitive Groups");
    assert.equal(at101.cpcbCategory, "Moderate");
    assert.equal(at101.verdict, "Caution");
    assert.equal(at101.color, "#ea580c");

    const at150 = getAqiCategory(150);
    assert.equal(at150.label, "Sensitive Groups");
    assert.equal(at150.cpcbCategory, "Moderate");
    assert.equal(at150.verdict, "Caution");
  });

  it("Boundary 151 & 200: should classify Unhealthy AQI (151–200) as CPCB Poor / Avoid", () => {
    const at151 = getAqiCategory(151);
    assert.equal(at151.label, "Unhealthy");
    assert.equal(at151.cpcbCategory, "Poor");
    assert.equal(at151.verdict, "Avoid");
    assert.equal(at151.color, "#dc2626");

    const at200 = getAqiCategory(200);
    assert.equal(at200.label, "Unhealthy");
    assert.equal(at200.cpcbCategory, "Poor");
    assert.equal(at200.verdict, "Avoid");
  });

  it("Boundary 201 & 300: should classify Very Unhealthy (201–300) as CPCB Very Poor / Avoid", () => {
    const at201 = getAqiCategory(201);
    assert.equal(at201.label, "Very Unhealthy");
    assert.equal(at201.cpcbCategory, "Very Poor");
    assert.equal(at201.verdict, "Avoid");
    assert.equal(at201.color, "#7e22ce");

    const at300 = getAqiCategory(300);
    assert.equal(at300.label, "Very Unhealthy");
    assert.equal(at300.cpcbCategory, "Very Poor");
    assert.equal(at300.verdict, "Avoid");
  });

  it("Boundary 301 & 500: should classify Hazardous (301+) as CPCB Severe / Avoid", () => {
    const at301 = getAqiCategory(301);
    assert.equal(at301.label, "Hazardous");
    assert.equal(at301.cpcbCategory, "Severe");
    assert.equal(at301.verdict, "Avoid");
    assert.equal(at301.color, "#881337");

    const at500 = getAqiCategory(500);
    assert.equal(at500.label, "Hazardous");
    assert.equal(at500.cpcbCategory, "Severe");
    assert.equal(at500.verdict, "Avoid");

    const extreme = getAqiCategory(750);
    assert.equal(extreme.label, "Hazardous");
  });

  it("should round decimal AQI values accurately across transition boundaries", () => {
    assert.equal(getAqiCategory(50.4).label, "Good");
    assert.equal(getAqiCategory(50.6).label, "Moderate");
    assert.equal(getAqiCategory(100.4).label, "Moderate");
    assert.equal(getAqiCategory(100.6).label, "Sensitive Groups");
    assert.equal(getAqiCategory(150.4).label, "Sensitive Groups");
    assert.equal(getAqiCategory(150.6).label, "Unhealthy");
    assert.equal(getAqiCategory(200.4).label, "Unhealthy");
    assert.equal(getAqiCategory(200.6).label, "Very Unhealthy");
  });

  it("should fallback to Good for null, undefined, NaN, and negative values", () => {
    assert.equal(getAqiCategory(null).label, "Good");
    assert.equal(getAqiCategory(undefined).label, "Good");
    assert.equal(getAqiCategory(NaN).label, "Good");
    assert.equal(getAqiCategory(-1).label, "Good");
    assert.equal(getAqiCategory(-100).label, "Good");
    assert.equal(getAqiCategory("bad").label, "Good");
  });
});

describe("WHO & Indian NAAQS Pollutant Benchmarks", () => {
  it("should contain accurate thresholds for all 6 core pollutants", () => {
    const expected = [
      "pm2_5",
      "pm10",
      "nitrogen_dioxide",
      "ozone",
      "carbon_monoxide",
      "sulphur_dioxide",
    ];
    for (const key of expected) {
      assert.ok(POLLUTANT_INFO[key], `Missing benchmark info for ${key}`);
      assert.ok(POLLUTANT_INFO[key].whoSafeLimit > 0);
      assert.ok(POLLUTANT_INFO[key].indianLimit > 0);
      assert.equal(POLLUTANT_INFO[key].unit, "µg/m³");
    }
  });

  it("should evaluate PM2.5 severity at every WHO and NAAQS threshold transition", () => {
    assert.equal(POLLUTANT_INFO.pm2_5.whoSafeLimit, 15);
    assert.equal(POLLUTANT_INFO.pm2_5.indianLimit, 60);

    assert.equal(getPollutantSeverity("pm2_5", 15).level, "good");
    assert.equal(getPollutantSeverity("pm2_5", 15.1).level, "moderate");
    assert.equal(getPollutantSeverity("pm2_5", 60).level, "moderate");
    assert.equal(getPollutantSeverity("pm2_5", 60.1).level, "high");
    assert.equal(getPollutantSeverity("pm2_5", 120).level, "high");
    assert.equal(getPollutantSeverity("pm2_5", 120.1).level, "severe");
  });

  it("should evaluate PM10 severity at every WHO and NAAQS threshold transition", () => {
    assert.equal(POLLUTANT_INFO.pm10.whoSafeLimit, 45);
    assert.equal(POLLUTANT_INFO.pm10.indianLimit, 100);

    assert.equal(getPollutantSeverity("pm10", 45).level, "good");
    assert.equal(getPollutantSeverity("pm10", 46).level, "moderate");
    assert.equal(getPollutantSeverity("pm10", 100).level, "moderate");
    assert.equal(getPollutantSeverity("pm10", 200).level, "high");
    assert.equal(getPollutantSeverity("pm10", 201).level, "severe");
  });

  it("should evaluate NO2, O3, CO, and SO2 at their safe limits", () => {
    assert.equal(getPollutantSeverity("nitrogen_dioxide", 25).level, "good");
    assert.equal(getPollutantSeverity("nitrogen_dioxide", 26).level, "moderate");

    // Ozone: whoSafeLimit === indianLimit === 100, so 101 skips "moderate" and goes directly to "high"
    assert.equal(getPollutantSeverity("ozone", 100).level, "good");
    assert.equal(getPollutantSeverity("ozone", 101).level, "high");
    assert.equal(getPollutantSeverity("ozone", 150).level, "high");
    assert.equal(getPollutantSeverity("ozone", 201).level, "severe");

    assert.equal(getPollutantSeverity("sulphur_dioxide", 40).level, "good");
    assert.equal(getPollutantSeverity("sulphur_dioxide", 41).level, "moderate");

    assert.equal(getPollutantSeverity("carbon_monoxide", 4000).level, "good");
  });

  it("should handle null, undefined, and invalid pollutant keys safely", () => {
    assert.equal(getPollutantSeverity("pm2_5", null).level, "normal");
    assert.equal(getPollutantSeverity("pm2_5", undefined).level, "normal");
    assert.equal(getPollutantSeverity("unknown_gas", 50).level, "normal");
    assert.equal(getPollutantSeverity(null, 50).level, "normal");
    assert.equal(getPollutantSeverity(undefined, 50).level, "normal");
  });
});
