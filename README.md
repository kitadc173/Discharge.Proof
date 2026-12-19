# DischargeProof

**Intelligent industrial wastewater monitoring and treatment.**

DischargeProof is an IoT system concept. An ESP32 controller with pH, turbidity, TDS and temperature sensors watches the outlet of an industrial process. When any reading crosses its limit, the wastewater is diverted into a holding tank. It is then pumped through a treatment unit and tested again. The water is released only if the retest passes; otherwise it stays on hold and an alert is raised. Every batch keeps a digital record of its readings and treatment history.

This repository holds the web app: a landing page, a live monitoring console, and batch records.

## Screens

- `/` — product overview
- `/console` — live console with sensor tiles, flow schematic, treatment controls, trend chart, and alerts. It currently runs on a built-in plant simulator; use **Simulate acidic dye-bath dump** to watch a diversion happen.
- `/batches` — batch records with filters, a before/after comparison, a timeline, and CSV export

## Tech

- [TanStack Start](https://tanstack.com/start) (React 19, file-based routing, SSR)
- Tailwind CSS v4
- Chart.js via `react-chartjs-2`
- `lucide-react` icons
- Deployed on Netlify; the hero image is served through the Netlify Image CDN
  

## 🌐 Live Website

[Click here to visit my website](https://dischargeproof.netlify.app/)


## 📊 Project Presentation – DischargeProof

🚀 **TEAM NEXUS | SDG 9 – Industry, Innovation and Infrastructure**

📥 [Download Project PPT](./TEAM_NEXUS_DischargeProof_SDG9_Observed_Filled_NoOverlap%20(1).pptx)



## Roadmap

Device telemetry ingestion, database-backed batch records, operator accounts, notifications, and compliance reporting are planned. See [PLAN.md](./PLAN.md).
