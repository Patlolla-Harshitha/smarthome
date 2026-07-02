# AetherHome — Premium Smart Home SaaS Platform

A modern, highly interactive, and secure smart home control panel, dashboard, and orchestration engine built from the ground up.

---

## 🌟 Key Features

* **Control Overview Center**: Monitor overall home health, active rooms, online devices, and energy indexes. Includes perimeter security status widgets and preset scene toggling.
* **Granular Device Controllers**:
  * **Lights**: Color palette sliders and brightness dimmers.
  * **HVAC**: Radial thermometer selector dials with Heat/Cool/Eco triggers.
  * **Speaker**: Simulated lo-fi music control track listing, volume ranges, and play states.
  * **Lock**: Security locks with access safeguards.
  * **Camera**: Dynamic HTML5 Canvas video rendering with scanning lines, timestamps, and active motion indicators.
* **Visual Automation routines**: Define custom trigger-action routines (e.g. IF light state sensor triggers, THEN toggle smart appliances).
* **Grid Energy Analytics**: Area and stacked Bar charts powered by **Recharts** detailing daily consumption, donut breakdowns by device categories, and eco-insights recommendations.
* **Audit Trail logs**: Tracks user actions, dimming alterations, scene triggers, and login events.
* **Role-Based Access Control (RBAC)**:
  * `ADMIN`: Full configurations (Rooms, Devices, Automations, Guest accounts).
  * `MEMBER`: Full interactive home controls.
  * `GUEST`: Restricted permissions. Guests cannot control camera feeds or security door locks. Accounts expire automatically.

---

## 🛠️ Technology Stack

* **Frontend**: React 18, TypeScript, Vite, Zustand state, Recharts, Lucide Icons, Vanilla CSS transitions.
* **Backend**: Node.js, Express, TypeScript, Zod validations, Helmet headers, Rate-limiting.
* **Database**: SQLite3 with Prisma ORM client.

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18 or higher)
* **npm** (v9 or higher)

### Setup & Installation
1. Install dependencies in both frontend and backend workspaces:
   ```bash
   npm install
   ```

2. Initialize and Seed database:
   ```bash
   npm run db:migrate -w backend
   npm run db:seed -w backend
   ```

3. Spin up local development workspaces:
   ```bash
   npm run dev
   ```
   This command starts the backend service on [http://localhost:5000](http://localhost:5000) and the Vite app on [http://localhost:3000](http://localhost:3000).

---

## 🧪 Running Integration Tests

Ensure the Express backend is running (`npm run dev:backend`), then execute:
```bash
npm run dev:backend & # run in background if not already up
npx ts-node src/test.ts -w backend
```
This tests core auth routines, device dimming APIs, and RBAC lock protections.

---

## 👥 Demo Profiles (Autofill Available)

When launching the login screen at `http://localhost:3000`, click on any quick-login button to test:
* **Admin**: `admin@smarthome.io` / `password123`
* **Family**: `sarah@smarthome.io` / `password123`
* **Guest**: `guest@smarthome.io` / `password123`
