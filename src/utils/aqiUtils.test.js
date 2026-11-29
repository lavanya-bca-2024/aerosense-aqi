import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AQI_LEVELS,
  getAqiCategory,
  POLLUTANT_INFO,
  getPollutantSeverity,
} from './aqiUtils.js';

describe('AQI Classifications & Standards (US EPA + CPCB NAAQS)', () => {
  it('should define all 6 official AQI ranges with valid colors and verdicts', () => {
    assert.equal(AQI_LEVELS.length, 6);
    for (const level of AQI_LEVELS) {
      assert.ok(level.label, 'Level must have a label');
      assert.ok(level.cpcbCategory, 'Level must have a CPCB category');
      assert.ok(level.color.startsWith('#'), 'Color must be a hex code');
      assert.ok(level.badge, 'Badge classes must be present');
      assert.ok(['Safe', 'Caution', 'Avoid'].includes(level.verdict), 'Verdict must be Safe, Caution, or Avoid');
    }
  });

  it('should classify Good AQI (0 - 50) correctly', () => {
    const zero = getAqiCategory(0);
    assert.equal(zero.label, 'Good');
    assert.equal(zero.cpcbCategory, 'Good');
    assert.equal(zero.verdict, 'Safe');
    assert.equal(zero.color, '#059669');

    const boundary = getAqiCategory(50);
    assert.equal(boundary.label, 'Good');
  });

  it('should classify Moderate AQI (51 - 100) correctly', () => {
    const mod51 = getAqiCategory(51);
    assert.equal(mod51.label, 'Moderate');
    assert.equal(mod51.cpcbCategory, 'Satisfactory');
    assert.equal(mod51.verdict, 'Safe');
    assert.equal(mod51.color, '#d97706');

    const bengaAqi = getAqiCategory(65);
    assert.equal(bengaAqi.label, 'Moderate');
    assert.equal(bengaAqi.verdict, 'Safe');
  });

  it('should classify Sensitive Groups (101 - 150) as Caution', () => {
    const sensitive = getAqiCategory(120);
    assert.equal(sensitive.label, 'Sensitive Groups');
    assert.equal(sensitive.cpcbCategory, 'Moderate');
    assert.equal(sensitive.verdict, 'Caution');
    assert.equal(sensitive.color, '#ea580c');
  });

  it('should classify Unhealthy AQI (151 - 200) as Avoid', () => {
    const unhealthy = getAqiCategory(175);
    assert.equal(unhealthy.label, 'Unhealthy');
    assert.equal(unhealthy.cpcbCategory, 'Poor');
    assert.equal(unhealthy.verdict, 'Avoid');
    assert.equal(unhealthy.color, '#dc2626');
  });

  it('should classify Very Unhealthy (201 - 300) as Avoid', () => {
    const veryUnhealthy = getAqiCategory(250);
    assert.equal(veryUnhealthy.label, 'Very Unhealthy');
    assert.equal(veryUnhealthy.cpcbCategory, 'Very Poor');
    assert.equal(veryUnhealthy.verdict, 'Avoid');
  });

  it('should classify Hazardous (301+) as Avoid with Severe CPCB level', () => {
    const hazardous = getAqiCategory(380);
    assert.equal(hazardous.label, 'Hazardous');
    assert.equal(hazardous.cpcbCategory, 'Severe');
    assert.equal(hazardous.verdict, 'Avoid');

    const extreme = getAqiCategory(600);
    assert.equal(extreme.label, 'Hazardous');
  });

  it('should gracefully handle null, undefined, and NaN inputs', () => {
    assert.equal(getAqiCategory(null).label, 'Good');
    assert.equal(getAqiCategory(undefined).label, 'Good');
    assert.equal(getAqiCategory(NaN).label, 'Good');
  });
});

describe('WHO & Indian NAAQS Pollutant Benchmarks', () => {
  it('should contain accurate thresholds for all 6 core pollutants', () => {
    const expected = ['pm2_5', 'pm10', 'nitrogen_dioxide', 'ozone', 'carbon_monoxide', 'sulphur_dioxide'];
    for (const key of expected) {
      assert.ok(POLLUTANT_INFO[key], `Missing benchmark info for ${key}`);
      assert.ok(POLLUTANT_INFO[key].whoSafeLimit > 0, `${key} must have a positive WHO limit`);
      assert.ok(POLLUTANT_INFO[key].indianLimit > 0, `${key} must have a positive Indian NAAQS limit`);
      assert.equal(POLLUTANT_INFO[key].unit, 'µg/m³');
    }
  });

  it('should accurately compare PM2.5 to WHO (15 µg/m³) and Indian NAAQS (60 µg/m³)', () => {
    assert.equal(POLLUTANT_INFO.pm2_5.whoSafeLimit, 15);
    assert.equal(POLLUTANT_INFO.pm2_5.indianLimit, 60);

    // Test getPollutantSeverity for PM2.5
    const clean = getPollutantSeverity('pm2_5', 10);
    assert.equal(clean.level, 'good');
    assert.equal(clean.label, 'WHO Compliant');

    const moderate = getPollutantSeverity('pm2_5', 35);
    assert.equal(moderate.level, 'moderate');
    assert.equal(moderate.label, 'Moderate (Indian NAAQS)');

    const elevated = getPollutantSeverity('pm2_5', 85);
    assert.equal(elevated.level, 'high');
    assert.equal(elevated.label, 'Elevated Intake');

    const severe = getPollutantSeverity('pm2_5', 150);
    assert.equal(severe.level, 'severe');
    assert.equal(severe.label, 'Hazardous Spike');
  });

  it('should accurately compare PM10 to WHO (45 µg/m³) and Indian NAAQS (100 µg/m³)', () => {
    assert.equal(POLLUTANT_INFO.pm10.whoSafeLimit, 45);
    assert.equal(POLLUTANT_INFO.pm10.indianLimit, 100);

    const good = getPollutantSeverity('pm10', 30);
    assert.equal(good.level, 'good');

    const mod = getPollutantSeverity('pm10', 80);
    assert.equal(mod.level, 'moderate');

    const spike = getPollutantSeverity('pm10', 250);
    assert.equal(spike.level, 'severe');
  });

  it('should handle null, undefined, and invalid pollutant keys safely', () => {
    const nullVal = getPollutantSeverity('pm2_5', null);
    assert.equal(nullVal.level, 'normal');

    const invalidKey = getPollutantSeverity('unknown_gas', 50);
    assert.equal(invalidKey.level, 'normal');
  });
});
