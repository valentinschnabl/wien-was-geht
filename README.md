# WienWasGeht — Real-Time Spatial Event Discovery for Vienna

A privacy-focused, full-stack web application that aggregates, normalizes, enriches, and maps the events happening across Vienna, Austria, today and tomorrow.

Live Platform: [www.wienwasgeht.at](https://www.wienwasgeht.at) · English: [www.wienwasgeht.at/en](https://www.wienwasgeht.at/en)

---

## Overview

Finding out what is happening in Vienna today or tomorrow usually requires checking dozens of fragmented platforms: club listings on Resident Advisor and ohschonhell.at, club and concert programs (Arena Wien, Flex, Viper Room, O-Klub, Prater Dome), municipal cultural calendars, outdoor fitness sessions (Bewegt im Park), running races (Wienläuft), underground concert listings, tech & community meetups, theater and cabaret programs, editorial guides, and ticketing portals.

**WienWasGeht** runs an automated ingestion engine that pulls from **17 data sources** across a rolling 48-hour window, normalizes heterogeneous schemas, classifies categories and resolves GPS coordinates with Google Gemini Flash, and serves the results on a fast, responsive map in German and English, without tracking cookies.

---

## System Architecture

```
[ 17 Integrated Data Sources ]
  - City of Vienna Open Government Data (data.wien.gv.at, CC BY 4.0)
  - Bewegt im Park (bewegt-im-park.at - free outdoor sports & fitness, seasonal)
  - Wienläuft (wienlaeuft.at - running races & community runs, seasonal)
  - WARDA (warda.at - Vienna lifestyle, nightlife & open-air events)
  - Vienna Club & Live Stage Feeds (Arena Wien, Flex, Viper Room, O-Klub, Prater Dome, Babenberger Passage, VIE i PEE, USUS am Wasser, Schikaneder, Flucc, DonauTechno, Celeste, B72, Rhiz, WUK, Gasometer Planet.tt, Jazzland, Zwe, Frau Mayer, Cabaret Fledermaus, Café Concerto, Zum Martin Sepp, Museumsquartier, Szene Wien)
  - Official venue programme feeds (Reigen, Loop, MAK, Kabarett Niedermair, Austrian Film Museum, Sargfabrik — events APIs, Schema.org JSON-LD and iCal exports)
  - Luma Vienna (lu.ma/vienna - tech meetups, runs, talks)
  - Resident Advisor (ra.co - electronic & club nights)
  - ohschonhell.at (Vienna electronic & club culture)
  - Capeet (underground concert & indie gig feed)
  - eintrittfrei.at (curated free Vienna culture & open airs)
  - Kultursommer Wien (official festival API, seasonal)
  - Eventbrite API (Vienna region)
  - Eventfrog Public API (Vienna metro area)
  - Ticketmaster Discovery API (Austria / Vienna)
  - Goodnight.at (editorial city feed)
  - events.at (aggregated portal feed)
          │
          ▼
[ Ingestion & Normalization Layer (NestJS 11) ]
  - Modular provider adapters with isolated error handling (Promise.allSettled)
  - Honest crawler identification (WienWasGeht User-Agent) on every request
  - Schema mapping to a unified Event model & deterministic pricing detection
  - Descriptions stored as short teasers (max. 280 characters) with a link to the source
  - Automated 48h active retention & ongoing multi-day event preservation
  - Dual-layer geocoding (150+ in-memory venue centroids + Google Gemini Flash)
  - Google Gemini Flash batch classification (with keyword fallback)
          │
          ▼
[ Persistence Layer ]
  - PostgreSQL + PostGIS spatial indexing
  - Prisma ORM with atomic batch upserts
          │
          ▼
[ REST API ]
  - GET /api/v1/events?date=today|tomorrow|all&free=true&category=...
  - Per-IP rate limiting, strict CORS, validated query parameters
          │
          ▼
[ Frontend (Next.js 16 / React 19) ]
  - German pages at /, English pages under /en (hreflang, own canonicals)
  - Topic pages per category, venue pages with venue details, /tomorrow
  - Pages cached and refreshed every 5 minutes (ISR); hub pages ship only their own events
  - Interactive Leaflet map with Esri World Topo Map & Dark Gray Canvas tiles
  - Co-located venue pin micro-offsetting algorithm
  - Client-side proximity calculations (Haversine formula)
  - Instant client-side filters: Today, Now, Tomorrow, Free entry, categories
```

---

## Key Engineering Highlights

### 1. Multi-Source Ingestion & Modular Adapters
- Pulls from REST APIs, GraphQL endpoints, Schema.org JSON-LD, iCal exports and structured HTML parsers across **17 providers**.
- Composite unique constraints (`externalId` + `provider`) prevent duplicate entries across repeated runs; cross-source deduplication keeps the richest version of an event.
- Imports run daily at 04:00 UTC and on every startup; expired events are pruned while ongoing multi-day exhibitions and festivals stay within the 48-hour window.
- Failing sources are logged as warnings instead of silently returning zero events.

### 2. Fair Use of Third-Party Data
- Every crawler request identifies itself as `WienWasGeht/1.0 (+https://www.wienwasgeht.at)` instead of imitating a browser.
- Event descriptions are published as short teasers (max. 280 characters); each event shows its source ("Quelle: …") and links to the original listing.
- City of Vienna open data is credited with its CC BY 4.0 licence.
- Sources that block automated access (e.g. bot-protection challenges) are not circumvented.

### 3. Multi-Day & Admission-Free Discovery
- Instant client-side filtering via the **Heute**, **Jetzt**, **Morgen** and **Eintritt frei** chips, plus category chips, with live status badges (**JETZT**, **HEUTE**, **MORGEN**, **BEENDET**).
- All date logic ("today", "tomorrow", all-day events, times) is computed in Vienna time, so server and browser agree for every visitor worldwide.

### 4. Dual-Layer Geocoding & City Center De-Clustering
- **In-Memory Dictionary:** 150+ curated Vienna venues, club locations, and district centroids resolve instantly.
- **AI Geocoding:** Unrecognized locations are evaluated by Google Gemini Flash to pinpoint real-world coordinates in Vienna.
- **Out-of-Bounds Isolation:** Events outside Vienna or without a physical location are assigned `(0, 0)` so they stay in the list without cluttering the map.

### 5. LLM Categorization with Deterministic Fallbacks
- Uses Google Gemini Flash in structured batches to categorize titles and descriptions into canonical categories (`Music`, `Culture`, `Nightlife`, `Culinary`, `Sports`, `Family`).
- Falls back to a fast keyword heuristic when no API key is configured or on rate limits; AI output is validated against the allowed categories and Vienna's coordinates.

### 6. Search Engine Optimization
- German and English versions of every page with `hreflang` alternates, own canonicals and an XML sitemap listing both languages.
- Topic pages per category and venue pages with address, description and `Place` structured data; filter variants carry `rel="nofollow"` and canonicalize to their topic page.
- Event lists exposed as escaped Schema.org `ItemList`/`Event` JSON-LD.

### 7. Geometric Micro-Offsetting for Co-Located Events
- Venues with multiple simultaneous events typically collapse onto identical GPS coordinates.
- An angle-distributed micro-offsetting algorithm projects co-located pins into an equidistant 15m radius around the venue center, so individual pins can be clicked directly.

### 8. Privacy & Security
- User GPS coordinates are processed only in the browser (Haversine formula) and are never sent to or logged on any server.
- No tracking cookies: analytics are cookieless and aggregated (Vercel Web Analytics & Speed Insights); fonts and icons are self-hosted.
- Content-Security-Policy and security headers, JSON-LD escaping against injected markup, per-IP API rate limiting, and a manual import endpoint that is locked unless a secret is configured.
- Imprint and privacy policy: [/impressum](https://www.wienwasgeht.at/impressum) · [/datenschutz](https://www.wienwasgeht.at/datenschutz).

### 9. Light & Dark Mode
- Light Mode and a Warm Slate Dark Mode (`#191c1a`, `#212522`, `#282d2a`, `#74a86c`) paired with Esri World Dark Gray Canvas map tiles.
- Defaults to Light Mode; a chosen theme is remembered locally in the browser.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16 (App Router, ISR), React 19, Vanilla CSS design system, Leaflet, Vitest |
| Backend | NestJS 11, TypeScript, RxJS, @nestjs/throttler, Jest |
| Database | PostgreSQL + PostGIS, Prisma ORM 6 |
| AI / Enrichment | Google Gemini Flash API |
| Hosting & Deployment | Vercel (frontend, Frankfurt region), Render (backend API), Supabase (PostgreSQL) |

---

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ with PostGIS (local or Supabase)

### Setup & Installation

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/valentinschnabl/wien-was-geht.git
   cd wien-was-geht
   npm install
   cd frontend && npm install && cd ..
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   cp frontend/.env.example frontend/.env.local
   ```
   *Edit `.env` to supply your `DATABASE_URL` and optional provider keys. Both templates document every variable.*

3. **Initialize the database:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Start the backend API (port 3000):**
   ```bash
   npm run start:dev
   ```
   *An import runs automatically on startup.*

5. **Start the frontend application (port 3001):**
   ```bash
   cd frontend
   npm run dev
   ```

Open `http://localhost:3001` (German) or `http://localhost:3001/en` (English) in your browser.

---

## API Reference

All endpoints are rate-limited to **300 requests per minute per IP** (`/health` excluded).

### `GET /api/v1/events`
Returns events with optional filtering.

**Query Parameters:**
- `date` (string) — `today`, `tomorrow`, or `all`. Without it, the default is the 48-hour window (today and tomorrow).
- `free` (boolean) — Only admission-free events (`free=true`).
- `category` (string) — Normalized category (`Music`, `Culture`, `Nightlife`, `Sports`, `Culinary`, `Family`).
- `provider` (string) — Source provider (`STADT_WIEN`, `BEWEGT_IM_PARK`, `WIENLAEUFT`, `VIENNA_CLUBS`, `VENUE_FEEDS`, `LUMA`, `RESIDENT_ADVISOR`, `OH_SCHON_HELL`, `CAPEET`, `EINTRITT_FREI`, `KULTURSOMMER`, `GOODNIGHT`, `WARDA`, `EVENTS_AT`, `TICKETMASTER`, `EVENTBRITE`, `EVENTFROG`).
- `limit` (integer, default 500, max 2000) — Max records to return.
- `offset` (integer, default 0, max 100000) — Pagination offset.

Invalid numbers fall back to the defaults.

### `GET /api/v1/events/:id`
Returns a single event, or `404` if it does not exist.

### `GET /health`
Service status and uptime.

### `POST /ingestion/run`
Triggers an immediate import across all active sources. Requires the header `x-admin-key` matching `INGESTION_ADMIN_SECRET`; without a configured secret the endpoint is disabled (`503`). The daily and startup imports do not use this endpoint.

---

## Testing

The project has **250 automated tests** across backend and frontend:

```bash
# Backend test suite (NestJS / Jest) — 167 tests
npm run test

# Frontend test suite (Next.js / Vitest) — 83 tests
cd frontend && npm run test

# Full project test suite (250 tests)
npm run test && cd frontend && npm run test && cd ..
```

---

## License & Imprint

Media Owner & Operator: **Dipl.-Ing. Valentin Schnabl**, Vienna, Austria.  
Website: [valentin-schnabl.at](https://valentin-schnabl.at)  
Gewerberegister / GISA: `40023236`  
Full imprint: [wienwasgeht.at/impressum](https://www.wienwasgeht.at/impressum) · Privacy policy: [wienwasgeht.at/datenschutz](https://www.wienwasgeht.at/datenschutz)

This project is licensed under the **PolyForm Noncommercial License 1.0.0**. You are free to use, modify, study, and share this software for noncommercial, educational, and community purposes.

Event data belongs to the respective organizers and platforms; City of Vienna data is used under CC BY 4.0.
