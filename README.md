# Finboard – Config-Driven Finance Dashboard

Finboard is a **widget-driven finance dashboard** built with **Next.js + TypeScript**, where dashboards are created by **configuring widgets** (API + field mapping) instead of hardcoding UI.

It supports a **drag / resize grid layout**, schema-like widget configuration, and **dynamic rendering** for cards, tables, and charts.

---

## Screenshots

### Empty state (Dark)
![Empty state](./public/empty.png)

### Empty state (Light)
![Empty state light](./public/empty-light.png)

### Add widget modal
![Add widget](./public/add-modal.png)

### Data mapping / field selection
![Mapper](./public/mapper.png)

### Table widget
![Table widget](./public/table.png)

### Sample widgets view
![Data](./public/data.png)

---

## What You Can Do Today

### Dashboard Grid
- Drag and drop widgets
- Resize widgets
- Layout persistence via store (Zustand)
- Works on desktop + responsive adjustments for mobile

### Widget Types
- **Card widget** (key-value fields)
- **Table widget** (list/array mapping)
- **Chart widget** (supports array-based APIs; object-to-array mapping can be added depending on API shape)

### Dynamic Widget Configuration
Each widget is driven by config:
- API URL (data source)
- refresh interval
- selected fields + mapping paths (`path`, `label`, formatting)

---

## Add Widget Flow

```text
Select Widget Type
      ↓
Configure API URL + refresh interval
      ↓
Pick fields from response (path mapping)
      ↓
Widget renders in dashboard
````

---

## Tech Stack

* Next.js (App Router)
* React + TypeScript
* Tailwind CSS
* shadcn/ui
* Zustand
* Recharts
* React Grid Layout

---

## Project Structure

```txt
finboard/
 ├── public/                 # screenshots + static assets
 ├── src/
 │   ├── app/
 │   │   ├── api/
 │   │   ├── components/
 │   │   ├── store/
 │   │   ├── types/
 │   │   ├── utils/
 │   ├── components/         # shadcn/ui components
 │   ├── hooks/
 ├── .env.local
 ├── package.json
```

---

## Widget Configuration Model

A widget is stored using a config like:

```ts
export interface WidgetConfig {
  id: string;
  name: string;
  type: "card" | "table" | "chart";
  apiUrl: string;
  apiKey?: string;
  refreshInterval: number;
  fields: {
    path: string;
    label: string;
    format?: "currency" | "percentage" | "number" | "text" | "date";
    currencySymbol?: string;
    decimals?: number;
  }[];
  createdAt: number;
  updatedAt: number;
}
```

---

## Getting Started

### 1) Install dependencies

```bash
npm install
```

### 2) Run the dev server

```bash
npm run dev
```

App runs at:

* `http://localhost:3000`

---

## Current Limitations

* Chart rendering depends on the API response shape:

    * Some finance APIs return key/value objects (`rates: { USD: "...", EUR: "..." }`) which require transformation before charting.
