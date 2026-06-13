# CarbonTrack AI 🌍🤖
> **Prompt Wars: Main Challenge 3 Submission**  
> *A Technically Superior, High-Performance, and Accessible Carbon Footprint Awareness Platform.* <br>
> *Live Link : https://carbon-track-ai.onrender.com/ *

---

## 📋 Table of Contents
1. [Chosen Vertical](#chosen-vertical)
2. [Key Architectural Highlights](#key-architectural-highlights)
3. [Approach and Logic (Calculation Engine)](#approach-and-logic-calculation-engine)
4. [Assumptions Made](#assumptions-made)
5. [How It Works (User Flow)](#how-it-works-user-flow)
6. [Evaluation Focus Optimizations](#evaluation-focus-optimizations)
   - [Code Quality & Structure](#code-quality--structure)
   - [Security Practices](#security-practices)
   - [Accessibility (a11y)](#accessibility-a11y)
   - [Performance & Efficiency](#performance--efficiency)
7. [Installation & Getting Started](#installation--getting-started)
8. [Testing Guide](#testing-guide)

---

## 🎯 Chosen Vertical
**Personal / Household / Commute**  
An integrated lifestyle carbon intelligence engine analyzing individual daily commuting, residential electricity & natural gas loads, and food consumption profiles. 

---

## ⚡ Key Architectural Highlights
*   **Ultralight Repo Footprint**: Total size is under **1.2 MB** (excluding `node_modules`). Eliminates heavy frontend compilers (Vite, Webpack, Babel) by utilizing native **ES Modules (ESM)**, making it highly load-efficient.
*   **Hybrid AI Insights Engine**: Automatically interfaces with the **Google Gemini API** (`gemini-2.5-flash`) via the official `@google/genai` SDK for deep contextual analysis. If an API key is absent or a network failure occurs, the engine dynamically falls back to an **offline rule-based heuristic engine** to guarantee 100% uptime.
*   **Speedometer Visualizations**: SVG-based dynamic speedometer visualizer illustrating emissions relative to target climate thresholds (Green/Yellow/Red ranges).
*   **Interactive Action Counters**: Users can check/uncheck suggested AI reduction actions to immediately see their annual footprint and required offsetting (EPA tree seedlings) adjust in real-time.

---

## 🔬 Approach and Logic (Calculation Engine)
Our formulas normalize inputs into **Kilograms of CO₂ Equivalent ($CO_2e$) per year** based on empirical environmental databases:

### 1. Commute
$$\text{Annual Commute } CO_2e = \text{Daily Distance (km)} \times 365 \times \text{Transit Emission Factor}$$
*   **Factors ($kg\ CO_2e/km$)** (Source: DEFRA / EPA averages):
    *   *Petrol Car*: `0.180`
    *   *Diesel Car*: `0.171`
    *   *Hybrid Car*: `0.110`
    *   *Electric Car*: `0.045` (based on national average grid charging carbon intensity)
    *   *Motorcycle*: `0.100`
    *   *Public Transit*: `0.060` (weighted bus & rail mix)
    *   *Active Travel*: `0.000` (walk/bicycle)

### 2. Home Energy
$$\text{Annual Energy } CO_2e = (\text{Electricity } kWh/mo \times 12 \times 0.40) + (\text{Natural Gas } kWh/mo \times 12 \times 0.185)$$
*   **Solar Panel Offset**: If the user has active solar, grid electricity footprint is offset by `40%`.

### 3. Diet & Lifestyle
$$\text{Annual Diet } CO_2e = 365 \times \text{Dietary Profile Factor}$$
*   **Factors ($kg\ CO_2e/day$)** (Source: University of Oxford study on diet emissions):
    *   *Heavy Meat*: `7.2`
    *   *Medium Meat*: `5.6`
    *   *Low Meat*: `4.6`
    *   *Vegetarian*: `3.8`
    *   *Vegan*: `2.9`
*   **Food Waste Penalty**: High food waste adds a `10%` carbon penalty on the diet footprint due to landfill decomposition impacts.

---

## 📝 Assumptions Made
1.  **Travel Frequency**: Daily commuting distance is assumed to remain constant across a standard 365-day year.
2.  **Electric Vehicles**: Charged using standard grid-mix electricity ($\approx 0.045\ kg\ CO_2/km$) rather than 100% clean, off-grid solar.
3.  **Natural Gas**: Estimated at a density rate of $0.185\ kg/kWh$.
4.  **Tree Offset Rate**: Consistent with US EPA metrics, assuming a single tree seedling grown for 10 years absorbs approximately $22\ kg\ CO_2e$ annually.
5.  **Paris Agreement Target**: The target baseline for limiting global warming to 1.5°C is represented as $2,000\ kg\ CO_2e$ per capita per year.

---

## 🔄 How It Works (User Flow)
```mermaid
graph TD
    A[Start: Access Platform] --> B[Multi-Step Wizard Form]
    B --> C[Step 1: Input Commuting Habits]
    C --> D[Step 2: Input Home Utility Loads]
    D --> E[Step 3: Select Dietary Profile]
    E --> F[Submit Form]
    F --> G{Gemini API Key Active?}
    G -- Yes --> H[Gemini 2.5-Flash analyzes and returns custom tips JSON]
    G -- No --> I[Local Heuristic system ranks and prepares best tips]
    H --> J[Display Score, Speedometer, and Breakdown Chart]
    I --> J
    J --> K[Interactive Mode: Toggle tips to recalculate carbon savings in real-time]
```

---

## 📈 Evaluation Focus Optimizations

### 💻 Code Quality & Structure
*   **Separation of Concerns**: Calculators (`src/calculator.js`), request validators (`src/utils/validator.js`), and AI Engines (`src/aiEngine.js`) are separated into clean, exportable modules.
*   **Zero Global State Side-effects**: Calculation helper functions are kept purely functional to guarantee ease of testing.
*   **Full ESM Support**: Implements native ES modules (`type: "module"`) in Node.js.

### 🔒 Security Practices
*   **Input Sanitization**: Multi-layer validation logic checks types, boundary values (e.g. daily distance limited between 0-1000 km), and handles malicious inputs.
*   **Secure Headers**: Configures **Helmet.js** to prevent cross-site scripting (XSS), clickjacking, and mime-type sniffing, incorporating a strict Content Security Policy (CSP).
*   **Zero Secrets Committed**: Core keys are kept in `.env` (gitignored), with `.env.example` provided for safe reference.

### ♿ Accessibility (a11y)
*   **WCAG AA Color Contrast**: Leverages high-contrast HSL variable color schemes suitable for users with low vision or color blindness.
*   **Semantic Markup**: Uses standard landmarks (`<main>`, `<header>`, `<nav>`, `<form>`, `<fieldset>`) instead of generic divider containers.
*   **Keyboard Navigable**: Visible focus rings (`outline: 3px solid var(--accent)`) are set on all interactive elements. Sliders, checkboxes, and tabs are fully interactable using `Tab`, `Space`, and `Enter`.
*   **Dynamic Screen Reader Announcements**: A polite `aria-live` region announces dashboard recalculations and toggled insights to assistive technologies in real time.

### 🚀 Performance & Efficiency
*   **Minimal Bundle Size**: Total page weight is under **120 KB** (HTML/CSS/JS/SVGs combined), loading instantly with zero bundle compile lag.
*   **Efficient SVG Graphics**: Avoids heavy external font icons or png graphics by utilizing light, inline, scalable vector graphics.

---

## ⚙️ Installation & Getting Started

### Prerequisites
*   Node.js (v18 or higher recommended)
*   npm (v9 or higher)

### Setup
1. Clone the repository to your local directory.
2. Install the lightweight dependencies:
   ```bash
   npm install
   ```
3. Create your local environment file:
   ```bash
   copy .env.example .env
   ```
4. (Optional) Insert your Gemini API Key in the `.env` file:
   ```env
   GEMINI_API_KEY=AIzaSy...
   ```
5. Start the platform locally:
   *   **Production mode**:
       ```bash
       npm start
       ```
   *   **Developer watch mode**:
       ```bash
       npm run dev
       ```
6. Open your browser and navigate to `http://localhost:3000`.

---

## 🧪 Testing Guide
The project comes with a comprehensive testing suite powered by Jest and Supertest.

To execute the unit and integration test suites:
```bash
npm run test
```

*   `tests/calculator.test.js`: Validates the arithmetic accuracy of commute, energy, and diet calculators.
*   `tests/api.test.js`: Simulates API payloads to ensure validation catches bad data, while proper structures return with standard HTTP responses.
