/**
 * Centralized Constants & Domain Presets for AeroSense
 * Houses Indian metropolitan city coordinates, health vulnerability profiles,
 * activity presets, Breezy quick-prompts, and structured fallback advice builders.
 */

import { getAqiCategory } from "../utils/aqiUtils.js";

/**
 * Curated list of 10 prominent Indian cities for instant one-click AQI switching.
 * Each entry includes geographic coordinates and regional context metadata.
 * @type {Array<{name: string, admin1: string, country: string, latitude: number, longitude: number, tag: string}>}
 */
export const POPULAR_INDIAN_CITIES = [
  {
    name: "Bengaluru",
    admin1: "Karnataka",
    country: "India",
    latitude: 12.9719,
    longitude: 77.5937,
    tag: "Silicon Valley",
  },
  {
    name: "Delhi",
    admin1: "National Capital Territory of Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
    tag: "NCR Hub",
  },
  {
    name: "Mumbai",
    admin1: "Maharashtra",
    country: "India",
    latitude: 19.076,
    longitude: 72.8777,
    tag: "Coastal Megacity",
  },
  {
    name: "Hyderabad",
    admin1: "Telangana",
    country: "India",
    latitude: 17.385,
    longitude: 78.4867,
    tag: "Deccan Capital",
  },
  {
    name: "Chennai",
    admin1: "Tamil Nadu",
    country: "India",
    latitude: 13.0827,
    longitude: 80.2707,
    tag: "Coromandel Coast",
  },
  {
    name: "Kolkata",
    admin1: "West Bengal",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    tag: "Eastern Metropolis",
  },
  {
    name: "Pune",
    admin1: "Maharashtra",
    country: "India",
    latitude: 18.5204,
    longitude: 73.8567,
    tag: "Cultural & IT Hub",
  },
  {
    name: "Ahmedabad",
    admin1: "Gujarat",
    country: "India",
    latitude: 23.0225,
    longitude: 72.5714,
    tag: "Industrial Center",
  },
  {
    name: "Lucknow",
    admin1: "Uttar Pradesh",
    country: "India",
    latitude: 26.8467,
    longitude: 80.9462,
    tag: "Gangetic Plain",
  },
  {
    name: "Jaipur",
    admin1: "Rajasthan",
    country: "India",
    latitude: 26.9124,
    longitude: 75.7873,
    tag: "Pink City",
  },
];

/**
 * Default initial city loaded on startup (Bengaluru).
 * @type {typeof POPULAR_INDIAN_CITIES[0]}
 */
export const DEFAULT_CITY = POPULAR_INDIAN_CITIES[0];

/**
 * Supported vulnerability / exposure health profile options for personalized advice.
 * Uses pure iconName identifiers so this module remains environment-agnostic.
 * @type {Array<{id: string, label: string, subtitle: string, iconName: string, badge: string}>}
 */
export const HEALTH_PROFILES = [
  {
    id: "General Public",
    label: "General Public",
    subtitle: "Healthy adults, normal routine",
    iconName: "Users",
    badge: "Standard",
  },
  {
    id: "Asthma / Sensitive",
    label: "Asthma / Sensitive",
    subtitle: "Respiratory / cardiac sensitivity",
    iconName: "HeartPulse",
    badge: "High Risk",
  },
  {
    id: "Outdoor Runner",
    label: "Outdoor Runner",
    subtitle: "High-ventilation athletes & cyclists",
    iconName: "Zap",
    badge: "High Intake",
  },
  {
    id: "Elderly / Kids",
    label: "Elderly / Kids",
    subtitle: "Developing lungs, seniors 65+",
    iconName: "Baby",
    badge: "Vulnerable",
  },
];

/**
 * Default active health profile selected on first load.
 * @type {string}
 */
export const DEFAULT_HEALTH_PROFILE = HEALTH_PROFILES[0].id;

/**
 * Quick-select outdoor activity presets tailored for urban Indian routines.
 * @type {string[]}
 */
export const ACTIVITY_PRESETS = [
  "Morning jog at 7 AM",
  "Two-wheeler commute",
  "Evening walk at 6 PM",
  "School transit for kids",
  "Outdoor sports",
];

/**
 * Default planned activity displayed on startup.
 * @type {string}
 */
export const DEFAULT_ACTIVITY = ACTIVITY_PRESETS[0];

/**
 * Curated quick-tap questions displayed in the Breezy conversational AI widget.
 * @type {string[]}
 */
export const BREEZY_QUICK_QUESTIONS = [
  "Need an N95 today?",
  "Best time for my jog?",
  "Can I open windows tonight?",
  "Safe for kids outside?",
];

/**
 * Generates deterministic, medically sound fallback recommendations whenever
 * the Gemini API key is unconfigured or a network failure occurs.
 *
 * @param {number} aqi - Current US AQI value.
 * @param {string} [reasonPrefix] - Optional explanatory context string.
 * @returns {{verdict: string, verdictReason: string, riskLevel: string, tips: Array<Object>}}
 */
export function createFallbackAdvice(aqi = 0, reasonPrefix) {
  const category = getAqiCategory(aqi);
  const verdictReason =
    reasonPrefix || `Current air is ${category.label.toLowerCase()} for your routine.`;

  return {
    verdict: category.verdict,
    verdictReason,
    riskLevel: category.label,
    tips: [
      {
        category: "mask",
        title: "Mask",
        action: aqi > 100 ? "Wear N95 Mask" : "Mask Optional",
        detail:
          aqi > 100
            ? "Filters fine soot particles in traffic."
            : "Air quality poses minimal inhalation risk.",
      },
      {
        category: "window",
        title: "Best Time",
        action: "Midday 12–3 PM",
        detail: "Avoid morning temperature inversions trapping exhaust.",
      },
      {
        category: "indoor",
        title: "Indoor Air",
        action: aqi > 100 ? "Run HEPA Purifier" : "Recirculate Air",
        detail: "Keep street windows sealed during peak traffic.",
      },
    ],
  };
}
