# Pool — Swimming Pool & Waterfall Rehabilitation

> **Concept only** — this design is an idea we prepared for discussion; it is not the final design.

Interactive 2D / 3D / 4D presentation and construction-management platform for the swimming pool, central waterfall, decorative structure, pump room, MEP, lighting and landscape rehabilitation works.

Runs locally in any modern browser (Chrome, Edge, Firefox, Safari). No server, account or internet connection is needed after the first install. Everything is saved automatically in the browser.

> **Information source:** all technical data comes from the Excel BOQ (`.xlsm`) only. The PDF material guide was **not** used, so no brand names appear.
> **No prices:** no rates, totals, VAT or payments are shown anywhere. The BOQ price columns are empty and are not imported.
> **Conceptual layout:** dimensions and positions are derived from BOQ quantities and the reference image. They are marked **CONCEPTUAL / NOT VERIFIED** and must be checked against approved drawings.

---

## 1. Start the application

### Easiest
* **Windows:** double-click `start.bat`
* **macOS / Linux:** run `./start.sh`

The script installs the dependencies on the first run (internet needed once), then opens **http://localhost:5173**.
If Node.js is not installed but Python 3 is, the script serves the pre-built version from `dist/` at **http://localhost:8080** instead.

### Open in the browser from GitHub (GitHub Pages)
Live site: **https://imon732-art.github.io/pool-concept/**
Every push to `main` rebuilds the app (`.github/workflows/pages.yml`) and publishes it to the `gh-pages` branch, which GitHub Pages serves.

### Manual
```bash
npm install
```
```bash
npm run dev
```
Open http://localhost:5173.

Production build and preview:
```bash
npm run build
```
```bash
npm run serve
```

Requirements: Node.js 18 or newer (or Python 3 for the pre-built `dist/` folder).

---

## 2. Royal Showcase (opens first)

The app now opens on a full-screen **Royal Showcase**, made for presenting the project to the owner. Press **Enter the presentation**, then use the chapter bar at the bottom, the arrow keys, or **Play** for a guided tour (about 10 s per chapter).

| Chapter | What it shows |
|---|---|
| A Royal Retreat Reborn | Aerial view of the whole garden |
| The Grand Pool | The pool, mosaic and new overflow edge |
| The Waterfall — Three Proposals | Switch between **A · Desert Oasis** (layered sandstone rocks), **B · Royal Arcade** (cream marble Moorish arches with gold trim and domed kiosks) and **C · Palace Cascade** (three-step water cascade between terraced planters). All three keep the same 6 m waterfall, slides and roof terrace. |
| Poolside Lounge · The Royal Majlis | Close views of the lounge and the open marble majlis (flat roof with a gold band, no dome) |
| Majlis & Changing Rooms | Two rooms **under the roof terrace**, either side of the waterfall: a **majlis room** (carpet, low seating on three sides, coffee tables, carved panels, lanterns) and a **changing room** (lockers, benches, 3 cubicles, 2 showers, vanity). Buttons fly the camera **inside each room** or show **both rooms from above** with the terrace lifted. Shown in proposals A and B; choosing this chapter with C switches to B. |
| Bar & Washrooms | The **open bar** (back-bar with lit shelves and bottles, kitchen, bistro tables, lounge corner) and the **washrooms** (WC cubicles, urinals, shower, granite vanities and mirrors), with the roofs lifted. Buttons: **At the bar**, **Bar from above**, **Inside the washrooms**, **Both buildings**. |
| Evening Ambience | Night lighting: underwater lights, lanterns, palm lights |
| The Heart of the Water | The plant room opened up (exploded view) |
| The 100-Day Journey | Drag the day slider to watch the works progress |
| The Finished Vision | The owner's **final render** (`public/img/final-vision.webp`) full screen, with a button to switch to the live 3D model |

**Controls:** drag to look around · scroll / pinch to zoom (zooms towards the cursor) · double-click to fly closer · on-screen buttons for zoom in / out, turn left / right, back to view and slow orbit · **H** hides the controls for a clean picture · **F** full screen · **+ / −** zoom · **R** reset view · Space plays / pauses the tour.

**Top bar:** design proposal (A / B / C), time of day (day / golden hour / night), **See inside** (door icon: lifts the roofs of the bar, washrooms, pump room and the terrace over the rooms, so every interior can be looked into from above), picture quality (**Fast** for older computers and phones, **Cinematic**, **Ultra**), English / Arabic, full screen, the slide presentation and the project workspace (BOQ, plan, systems).

> Loungers, parasols, urns, the stone paving, the majlis, the slides and the room / bar / washroom furniture are **presentation props** shown for atmosphere; they are not BOQ items, and the showcase says so on screen. The boundary walls are shown **raised to twice their height** for privacy at the owner's request (rear 4.2 → 8.4 m, sides 3.6 → 7.2 m); this is not in the BOQ, and each wall's height can still be edited in the 3D Inspector. The final render is an artist's impression; the final design follows the approved drawings.

**Realistic rendering (Cinematic mode):** real sky and lighting from HDR images, photo-based stone, marble, sand and wood textures, refractive pool water, animated waterfall with spray, soft shadows, ambient occlusion, bloom and filmic colour. Assets: HDRIs and textures from [Poly Haven](https://polyhaven.com) (CC0 licence), stored in `public/env` and `public/tex`.

---

## 3. Modules (left sidebar)

| Module | What it does |
|---|---|
| **Dashboard** | Project title, description, client, contractor, start date, logo and **colours are all editable directly on the page** (there is no admin panel). Shows KPIs, a live 3D preview, progress by package, milestones and stages. Includes the **Digital Twin** table with the status and progress of every model element (no cost). |
| **2D Design** | SVG CAD editor: walls, structures, lines, rectangles, polygons, dimensions, measuring and text. Grid with 0.5 m snap. Drag and resize model elements, edit route vertices (double-click a segment to add a point). Includes a **Measured vs BOQ** table and PNG / SVG / A3 PDF export. Plan and 3D model share one data model. |
| **3D Model** | Interactive model: orbit / pan / zoom, 12 camera views, select, move, rotate, resize, add objects, Inspector (BOQ links, status, materials, colours, specs). Also: **day / evening / night lighting**, **exploded pump-room view**, roof cut-away, colour by status, layers, cinematic tour, first-person **walk mode** (W A S D), screenshot and GLB export. |
| **4D Simulation** | Day-by-day construction sequence from existing condition to handover. Play / pause / step / speed controls, timeline slider and mini-Gantt. Switches between the **100-day proposed** programme and the **120-day BOQ reference**. Filter by package or stage. Shows the works and equipment on site. |
| **BOQ** | All 94 line items plus 20 general requirements (Arabic contractual text with English working titles). The original quantity is read-only. Edit the revised quantity, status, progress, subcontractor and notes. Each item links to its 3D elements and tasks. CSV export. |
| **Construction Plan** | Editable Gantt (drag bars to move or resize), task table, critical path, dependencies (finish-to-start, or `SS` for overlapping work), milestones, daily schedule, weekly / monthly S-curves, working hours (24 h a day in 2 shifts), parallel workfronts, equipment, procurement tracking, risk register, delay log and completion forecast. |
| **Mechanical Systems** | Animated flow schematic covering pool circulation, filtration, ozone, UV, chemical dosing, waterfall booster, hot water and rain drainage. Also a 3D pump room with exploded view, and an equipment schedule. |
| **Electrical Systems** | Distribution and lighting single-line diagram (SWMDB 250 A, SW-CP, LP-1, GLP-2, W-FALL, SELV), fire alarm and FM200 schematic, and a night 3D view of the electrical layers. |
| **Subcontractors** | Package assignment, scope, status, progress, performance rating, warranty and document upload (stored in the browser). No quotations or payments. |
| **Progress Control** | Replaces a money budget. Tracks installed quantity against BOQ quantity, weighted by editable package weights, and compares planned with actual progress. |
| **Reports** | Printable progress report, daily site report, BOQ quantities report and handover checklist ("Print / Save as PDF"). Exports BOQ, programme, model elements and risks as CSV, the project as JSON and the 3D model as GLB. |
| **Presentation** | Full-screen client presentation in navy, gold and white, with 13 slides and animated 3D camera moves; the last slide is the final render. Captions are editable. Slides can be hidden or replaced with an uploaded image. Keys: arrows / space, F for full screen, Esc to exit. |
| **Settings** | Language (English / Arabic with full RTL), 3D quality, calendar (6-day week, Friday off; work runs 24 h a day in 2 shifts), durations, colour presets, backup / restore and the list of assumptions. |

**Top bar:** global search, undo / redo (Ctrl+Z / Ctrl+Y), save (Ctrl+S, also automatic), JSON export / import, language switch and Present.

---

## 4. Data and saving
* Saved automatically in the browser (IndexedDB) about 1 second after each change.
* Use **JSON** export / import to back up or move a project to another computer. Uploaded documents stay in the browser that holds them.
* **Settings → Reset** restores the original model or the whole project.

## 5. Key figures used (from the Excel BOQ)
* Pool water area 750 m² (4-2-5-1). Modelled as 37.5 × 20 m.
* Pump room 10 × 7 × 2.5 m (4-2-8-1, FM200).
* Structure roof 270 m² (2-1-2, 2-1-4).
* Bridges 1.10×2.60, 1.10×3.70 and 1.50×8.80 m (2-2-2…4).
* Waterfall: 6 m SS316 outlet, 180 GPM. Booster set 2 × 180 GPM @ 40 m, 7.5 kW, 100 L tank.
* Pool pumps 4 × 130 GPM @ 40 m with VFD. Sand filters 4 × 0.6 m². UV 4 × 150 GPM (≥35 mJ/cm²). Dosing 20 L/h @ 7 bar with a 200 L tank. Calorifier 80 gal.
* Boards SWMDB 250 A, SW-CP 160 A, LP-1 100 A, GLP-2 100 A, W-FALL 80 A.
* Lighting: 30 pool niche, 60 deck spots, 30 SELV supplies, 25 downlights, 30 lanterns, 12 battens, 15 step lights, 60 palm spikes, 15 roof floods.
* Fire: 2-loop addressable panel, 6 smoke detectors, 2 call points, 2 sounders, 10 control modules, FM200, 10 extinguishers.
* Project duration in the BOQ: 120 days. The **100-day programme is a proposal**, not technically approved or guaranteed.

## 6. Assumptions and limitations
* Positions of all elements other than the BOQ dimensions follow the reference image. Water slides, bar and toilets are **conceptual** (the BOQ only mentions porcelain flooring for a slide area, 2-1-3).
* Equipment, lead times and the split of the 120-day reference programme are planning assumptions.
* The circuit allocation to boards and the AC positions are assumed. The diagrams are schematics, not installation drawings.
* **Discrepancy:** epoxy flooring is 200 m² (2-5-1 / 2-5-2) but the pump room is 70 m². This is logged as risk R4 for clarification.
* Whether the BOQ's 120 days are calendar or working days is not stated. The app treats them as working days (6-day week).

## 7. Project structure
```
src/
  data/boq.json        BOQ extracted from the Excel workbook (read-only)
  data/boq.ts          BOQ helpers + English working titles
  data/seed.ts         default model, programme, subcontractors, slides, risks
  store/store.ts       state, undo/redo, IndexedDB autosave
  lib/schedule.ts      calendar, CPM, progress, forecast
  three/               3D scene, procedural materials and models
  modules/             one file per sidebar module
tools/extract_boq.py   re-extracts boq.json from the .xlsm (npm run extract-boq)
docs/                  user guide and screenshots
```

## 8. Technology
React 18, TypeScript, Vite, Three.js with React Three Fiber and Drei, Zustand, IndexedDB (idb-keyval), Recharts, jsPDF and Tailwind CSS. All textures are generated in the browser, so there are no external assets or CDNs.
