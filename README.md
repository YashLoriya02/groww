# Finboard – Dynamic Finance & Analytics Dashboard Platform

Finboard is a **fully customizable, widget-driven finance & analytics dashboard platform** built to deliver **high-performance, modular, and scalable data visualization experiences**.

It enables users to **build powerful dashboards without writing code**, using a **dynamic widget engine**, schema-driven UI generation, and pluggable data sources.

> Think: **Notion × PowerBI × Metabase × Grafana – for Finance & Analytics**

---

## Core Philosophy

* **No hardcoding** → Everything is driven by schemas & configuration
* **Composable UI** → Drag, drop, resize, reorder dashboards
* **Extensible Engine** → New widgets can be added without UI rewrites
* **High Performance** → Optimized rendering + caching
* **Production Scale** → Enterprise-grade architecture & security

---

# Key Features

## 1. Widget-Based Dashboard Builder

* Drag & Drop widget layout
* Resize & reorder widgets
* Save multiple dashboards
* Layout persistence per user
* Grid-based responsive layout
* Live preview mode

---

## 2. Dynamic Widget Engine

Finboard widgets are **fully schema-driven**, allowing dynamic UI rendering.

### Supported Widget Types

* Charts
* Tables
* Card

---

## 3. Schema-Based Widget Builder

Widgets are created using a **JSON schema system** that dynamically renders:

* Configuration forms
* Data mapping UI
* Filters & aggregations
* Validation logic

No UI rewrite needed when adding new widget types.

---

## 4. Data Source Engine

Widgets can consume data from:

* REST APIs
* Internal database queries
* Static JSON
* Cached query results

# Tech Stack

* Next.js (App Router)
* React
* TypeScript
* ShadCN
* Tailwind CSS
* Zustand (state management)
* Recharts (charts)
* React Grid Layout (drag + resize)

---

#  Project Structure

```
finboard/
 ├── .env.local/
 ├── src/
 │   ├── app/
 |       ├── api/
 |       ├── components/
 |       ├── types/
 |       ├── store/
 |       ├── utils/
 │   ├── components/ (ShadCN Components)
 │   ├── hooks/

```

---

# 🔌 Add Widget Flow (Dynamic Engine)

```
Select Widget Type
        ↓
Load Widget Schema
        ↓
Render Dynamic Form
        ↓
Configure Data Mapping
        ↓
Preview Widget
        ↓
Persist Configuration
        ↓
Render in Dashboard
```

---

# Performance Optimizations

* Memoized widget rendering
* Incremental data refresh
* API response compression
* Optimized chart rendering
* Debounced filters

---

# 💡 Vision

Finboard aims to become a **universal analytics dashboard engine**, where **any domain (finance, health, SaaS, IoT, HR, ops)** can plug in their data and build **custom dashboards in minutes**.

---

# Getting Started

```bash
npm install
npm run dev
