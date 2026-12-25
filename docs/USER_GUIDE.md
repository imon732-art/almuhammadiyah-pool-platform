# User guide – common tasks

## Present to the owner (Royal Showcase)
* The app opens on the showcase. Click **Enter the presentation**.
* Move between chapters with the bottom bar or the arrow keys; **Play** runs a guided tour.
* In **The Waterfall — Three Proposals**, pick design **A, B or C** (also in the top bar at any time).
* Use the sun / sunset / moon buttons to change the time of day.
* **Majlis & Changing Rooms**: use **Majlis room** / **Changing room** to step inside, or **Both rooms from above** to lift the terrace.
* **Bar & Washrooms**: the roofs are lifted; use **At the bar**, **Bar from above** and **Inside the washrooms** for close views.
* The door button in the top bar (**See inside**) lifts or puts back all roofs at any time.
* On an older laptop or a phone, set the quality button to **Fast**.
* Press **H** to hide all controls for a clean view, **F** for full screen.
* The last chapter shows the final render; **Explore the live 3D model** switches to the 3D view and back.
* To reach the BOQ, plan and systems, use the grid button (top right) or the **Royal Showcase** button in the workspace to come back.

## Replace the final render
Put the new picture in `public/img/final-vision.webp` (and a small copy in `public/img/final-vision-sm.webp` for the start screen), then rebuild. In the slide presentation, any slide can also be replaced with an uploaded image.

## Edit project details, logo and colours
Go to the **Dashboard** and click any text (project name, subtitle, description, client, contractor) to edit it. Press Enter or click outside to save.
Hover the logo box to upload or remove a logo.
Use **Colours (edit here)** to set the primary, surface and accent colours, or pick a preset. The whole interface updates immediately.

## Update progress (digital twin)
* **Dashboard → Digital twin:** set the status and drag the progress slider for any model element. Press **3D** to show the element in the model.
* **3D Model:** click an element, then edit its status and progress in the Inspector on the right. Turn on the palette button to colour the model by status.
* **Construction Plan → Edit tasks:** enter the actual progress per activity. This drives the actual-progress KPI and the forecast.
* **Progress Control:** enter the installed quantity per BOQ item.

## Move or change an element
In **3D Model**, select an element, choose Move, Rotate or Resize in the toolbar, and drag the gizmo. Alternatively, type exact X / Y / Z and W × H × D values in the Inspector.
In **2D Design**, drag an element or its corner handles. Both views stay in sync.
Use **Add** to insert new objects (box, column, bench, planter, light group and more).

## Link BOQ items
In the Inspector, use **BOQ reference → Add BOQ code** to link a BOQ code.
In the **BOQ** module, click a row to see the linked 3D elements highlighted in gold.

## Exploded pump room
Go to **3D Model → Exploded**, or **Mechanical Systems → 3D pump room → Exploded view**. Each pump, filter, UV unit and panel lifts out of place. A dashed line shows where it sits, and its parts (motor, volute, media, lamps, breakers) separate.

## Day / evening / night
Use the sun, sunset and moon buttons in the 3D toolbar or the 4D view. At night, the underwater, deck, lantern, palm and roof lights switch on. For more realistic lighting, turn on **High quality** (sparkle button), which adds per-fixture lights and pool caustics.

## 4D simulation
Press **Play**, or drag the timeline. Use the stage buttons to jump to Existing, Demolition, Construction, Installation or Final.
Choose **100-day proposed** or **120-day BOQ** to switch programmes. Edits made in the Gantt appear here immediately.

Work runs **24 hours a day in 2 shifts** (day and night), 6 days a week with Friday off. The working hours are shown in the 4D view, on the dashboard, in **Construction Plan → Shifts & equipment** and on the daily report. Worker numbers are not shown.

## Programme logic
In **Construction Plan → Edit tasks → Predecessors**:
* type `T09` for a finish-to-start link;
* type `T22 SS` for an overlapping link (the task may start once T22 has started and finish once T22 has finished).

A late predecessor pushes its successors. Red outlines mark the critical path, which is the chain of activities that drives the handover date.

## Presentation
Click **Present** (top right). Use the arrow keys or space to move between slides, F for full screen and Esc to exit.
Click any title or caption to edit it. The list button lets you hide slides, and the picture button replaces a slide with your own image.

## Backup
Use **JSON** in the top bar to export the project, and the upload icon to import it. Data is also saved automatically in the browser.
