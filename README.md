# AeroSense - Urban Air Quality Assistant for Indian Cities

A responsive React web app built with Vite, Tailwind CSS, Lucide icons, and Recharts. Powered by the free **Open-Meteo Air Quality & Geocoding APIs** (real-time data, no API key required) and **Google Gemini 3.5 / 2.5 Flash** (`@google/generative-ai`) for personalized health risk assessments and follow-up consultation.

---

## 🌟 Key Features

1. **Live Air Quality Data (Real-time, No Mock Data)**:
   - Direct integration with Open-Meteo Air Quality & Geocoding APIs.
   - Real-time US AQI (and Indian CPCB equivalent rating), PM2.5, PM10, NO₂, O₃, CO, and SO₂.
   - Defaults to **Bengaluru**, with instant one-click switching for major Indian hubs (Delhi, Mumbai, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad, Lucknow, Jaipur), GPS geolocation detection, and global city search.
   - Continuous 24-hour pollutant trend chart with WHO guideline threshold markers.

2. **User Context & Vulnerability Controls**:
   - 4 quick-select health profiles:
     - 👥 **General Public** (Healthy adults with standard routine)
     - 🫁 **Asthma / Sensitive** (COPD, allergies, cardiac/respiratory vulnerabilities)
     - ⚡ **Outdoor Runner** (High-ventilation athletes, cyclists, runners)
     - 👶 **Elderly / Kids** (Developing lungs, seniors 65+, infants)
   - Planned outdoor activity input with one-click quick chips (*"Morning jog at 7 AM"*, *"Two-wheeler commute"*, *"Evening walk at 6 PM"*, *"School transit"*).

3. **Gemini AI Environmental Advisor & Breezy Assistant**:
   - Integrates `@google/generative-ai` with intelligent fallback (`gemini-3.5-flash-lite`, `gemini-2.5-flash-lite`, `gemini-2.5-flash`, `gemini-3.1-flash-lite-preview`):
     - **Clear Risk Verdict**: Color-coded **Safe**, **Caution**, or **Avoid** with concise medical rationale.
     - **3 Actionable, Hyper-Specific Tips**:
       - 🎭 *Mask Recommendation* (Certified N95/KF94 vs standard masks for PM2.5)
       - ⏰ *Optimal Time Window* (Accounting for thermal inversions & traffic diurnal peaks)
       - 🏠 *Indoor Air Advice* (Ventilation timing, HEPA filtration, avoiding indoor combustion)
     - **Interactive Breezy Follow-Up Chat**: Ask custom questions in real-time regarding travel routes, child exposure, indoor mitigation, or morning workout safety.

4. **Dynamic Living Atmosphere & Animations**:
   - Smooth background color morphing based on live AQI:
     - 🟢 **Good / Satisfactory (AQI ≤ 100)**: Lush botanical emerald gradient with gently swaying falling leaves.
     - 🟡 **Moderate (AQI 101–150)**: Warm golden-amber gradient with floating sunbeam motes.
     - 🔴 **Poor / Hazardous (AQI > 150)**: Hazy coral-terracotta gradient with slow-drifting smog particles.

---

## 🏛️ Architecture & Technical Highlights

### 1. Real-Time Urban AQI Monitoring & Request Resilience
- **Open-Meteo Integration**: Connects to Open-Meteo's European Centre for Medium-Range Weather Forecasts (ECMWF) atmospheric models for real-time Indian and global pollutant measurements without requiring proprietary API tokens.
- **Race Condition Prevention with `AbortController`**: Rapid user interactions (such as rapid city chips switching or fast typing in the search bar) automatically abort older in-flight HTTP requests via native `AbortController` signal tracking, preventing stale data from overwriting recent selections.
- **Dual Geocoding & GPS Location**: Supports one-click browser geolocation (`navigator.geolocation`) with reverse geocoding via OpenStreetMap Nominatim and Open-Meteo Geocoding, with safe fallbacks.

### 2. Intelligent Gemini AI Model Orchestration
- **Active Model Cascade**: Dynamically queries Google's latest production models with seamless automated fallback:
  `['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.1-flash-lite-preview']`.
- **Latency Optimization via Model Caching**: Successful model handshakes are cached in `sessionStorage` so subsequent risk assessments and chat turns execute with zero negotiation latency.
- **Strict Chat Turn Compliance**: System prompts inject real-time environmental context (`city`, `aqi`, `pm2.5`, `healthProfile`, `activity`) via `systemInstruction`. Chat history is pre-filtered to guarantee that conversations passed to `startChat` always begin with a user turn, avoiding API role mismatch errors.

### 3. WCAG 2.1 AA Accessibility & Assistive Tech
- **Screen Reader Announcements (`aria-live="polite"`)**: Live AQI readings, category badge updates, and incoming Breezy assistant responses are declared with `aria-live="polite"` and `role="status"` / `role="log"`, ensuring visually impaired users receive instant auditory notifications when air data changes.
- **ARIA Semantics**:
  - `role="combobox"` with `aria-autocomplete="list"` and `aria-expanded` on city search.
  - `role="listbox"` and `role="option"` with `aria-selected` on autocomplete suggestions.
  - `role="button"` with `aria-pressed` on health profile buttons and city chips.
  - `role="progressbar"` with `aria-valuenow`, `aria-valuemin="0"`, and `aria-valuemax="300"` on the AQI gauge bar.
  - High-contrast typography and semantic color tokens ensuring readability across all ambient backgrounds.

### 4. Client-Side Security & Input Sanitization
- **Strict Sanitization**: All user-submitted text (city search inputs, custom health activities, and Breezy chat messages) is trimmed and length-capped (`sanitizeInput`, `sanitizeTextInput`) prior to network dispatch, mitigating prompt injection risks and malicious payload propagation.
- **Credential Protection**: API keys are isolated in `.env` (ignored by git). For hosted previews, an in-memory / `localStorage` modal enables ad-hoc user key entry without server-side exposure.

### 5. Automated Native Test Suite (`node --test`)
- **Zero-Dependency Testing**: Utilizes Node.js's built-in test runner (`import test from 'node:test'` and `import assert from 'node:assert/strict'`) requiring zero third-party testing dependencies.
- **Critical Threshold Coverage**:
  - CPCB (Central Pollution Control Board of India) 6-tier AQI classification ranges.
  - US AQI conversion and semantic theme color mappings.
  - WHO (World Health Organization) annual and 24-hour safe limits for PM2.5 (15 µg/m³), PM10 (45 µg/m³), NO₂ (25 µg/m³), and O₃ (100 µg/m³).

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+ recommended)
- npm or pnpm

### 2. Installation
```bash
npm install
```

### 3. Environment Setup
Create a `.env` file from the example:
```bash
cp .env.example .env
```
Add your free Gemini API key from [Google AI Studio](https://aistudio.google.com/):
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```
*(Note: If you do not configure `.env`, you can paste your key directly inside the web app using the "Add Gemini Key" button in the header).*

### 4. Run Automated Unit Tests
```bash
npm test
```
Runs Node's native test runner against `src/utils/aqiUtils.test.js` validating CPCB categories, WHO guidelines, and dynamic UI theme colors.

### 5. Run Development Server
```bash
npm run dev
```

### 6. Build for Production
```bash
npm run build
```

## 🎯 Chosen Vertical & Assumptions Made
- **Chosen Vertical:** Smart Urban Health & Environmental Assistant (Indian Cities).
- **Approach & Logic:** Combines live Open-Meteo atmospheric pollutant telemetry with user-selected vulnerability profiles (`General Public`, `Asthma / Sensitive`, `Outdoor Runner`, `Elderly / Kids`) and planned outdoor activities, passing structured environmental context to Google Gemini to generate risk verdicts, mask/timing/indoor tips, and interactive follow-up Q&As via **Breezy**.
- **How the Solution Works:**
  1. **Location & Telemetry:** Resolves user city or GPS coordinates via Open-Meteo Geocoding / Nominatim and fetches live pollutant concentrations (`US AQI`, `PM2.5`, `PM10`, `NO₂`, `O₃`, `CO`, `SO₂`) plus 24-hour hourly trends.
  2. **Adaptive Visual Atmosphere:** Dynamically transitions the UI background and ambient particles based on live AQI thresholds (botanical green with drifting leaves for `AQI ≤ 100`, golden-amber for `101–150`, and coral smog for `> 150`).
  3. **Context-Aware GenAI Reasoning:** Feeds live metrics and user context into a cascading Gemini model client (`gemini-3.5-flash-lite` → `gemini-2.5-flash-lite` → `gemini-2.5-flash`) to deliver concise risk verdicts, 3 tailored actions, and conversational follow-ups in **Breezy**.
- **Assumptions Made:**
  - Real-time pollutant data is sourced from Open-Meteo's global atmospheric models when local CPCB ground station feeds are unavailable.
  - AI risk verdicts (`Safe`, `Caution`, `Avoid`) provide general informational lifestyle guidance and do not substitute clinical medical advice.
  - For static edge deployment on Vercel, the Gemini API key is supplied via environment variables (`VITE_GEMINI_API_KEY`) or ad-hoc client-side storage.

