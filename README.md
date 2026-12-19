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




# 🌊 DischargeProof
### TEAM NEXUS | SDG 9 – Industry, Innovation and Infrastructure

> A tamper-proof, real-time wastewater monitoring system that detects abnormal industrial discharge, proves data authenticity, and diverts polluted water before it reaches rivers.

---

## 👥 Team Members

- Sanjay R
- Tarun E
- Shasmitha M.B
- Safrin H

---

## 🎯 Problem Statement

Industries release wastewater containing pollutants and chemicals. Existing monitoring systems often depend on periodic testing, which may miss illegal discharge.

Major challenges:
- Night-time illegal wastewater dumping.
- Delayed pollution detection.
- Data manipulation and lack of evidence.
- High cost of continuous monitoring systems.

---

## 💡 Our Solution

DischargeProof is an intelligent monitoring system designed to:

1. Detect abnormal wastewater discharge in real time.
2. Maintain tamper-proof monitoring records.
3. Send instant alerts to responsible authorities.
4. Automatically divert polluted water into a holding tank.

---

## ⚙️ Key Features

- Real-time wastewater monitoring.
- pH, turbidity, TDS and temperature sensing.
- ESP32-based edge controller.
- Hash-chained and digitally signed readings.
- Anomaly detection and sensor-health checks.
- Telegram alerts and cloud dashboard.
- Automatic relay-controlled water diversion.

---

## 🏗️ System Architecture

**Sense → Sign → Analyse → Alert → Divert**

1. **Sense:** Sensors collect wastewater readings.
2. **Sign:** ESP32 timestamps and signs the readings.
3. **Analyse:** Cloud system checks limits and anomalies.
4. **Alert:** Authorities receive notifications.
5. **Divert:** A relay-controlled valve redirects abnormal water.

---

## 🔬 Hardware & Software

### Hardware
- ESP32
- pH Sensor
- Turbidity Sensor
- TDS Sensor
- Temperature Sensor
- Relay Module
- Pump and Holding Tank

### Software
- Embedded C/C++
- MQTT / HTTPS
- Cloud Dashboard
- Telegram Bot

---

## 📊 Testing & Results

| Test | Expected Result |
|---|---|
| Live sensor readings | Dashboard displays values |
| Abnormal water detection | Alert notification |
| Relay and pump | Water diverted to tank |
| Database modification | Integrity alert |

---

## 🌍 Expected Impact

- Protects rivers and lakes.
- Supports continuous pollution monitoring.
- Helps authorities identify abnormal discharge.
- Promotes sustainable industrial practices.
- Supports SDG 9 and SDG 6.

---

## 🚀 Future Scope

- AI-based pollution prediction.
- Multi-industry monitoring network.
- COD estimation and automatic sampling.
- Solar-powered monitoring.
- Public river-health dashboard.

---

## ⚠️ Project Limitations

This system detects and diverts abnormal discharge. It does not clean wastewater or replace laboratory COD/BOD testing and industrial treatment plants.

---

## 🎯 SDG Alignment

**Primary Goal:** SDG 9 – Industry, Innovation and Infrastructure

**Related Goals:** SDG 6, SDG 12 and SDG 14.

---

## 👨‍💻 Developed By

**TEAM NEXUS**

*Detect. Prove. Act.*




## Roadmap

Device telemetry ingestion, database-backed batch records, operator accounts, notifications, and compliance reporting are planned. See [PLAN.md](./PLAN.md).
