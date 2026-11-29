# Projects and Security Archive, Zenith Kandel

> Complete catalog of civic web applications, off-grid RF hardware prototypes, transit tools, IoT builds, and responsible security disclosures by Zenith Kandel.

Canonical HTML view: https://zenithkandel.com.np/projects/  
Machine-readable dataset: https://zenithkandel.com.np/data/data.json

## 01. Sastomahango (2024)
- **Category:** Civic Tech (`Civic tech, Web`)
- **Badge:** Hackathon build
- **Summary:** Crowdsourced price index for everyday goods in Kathmandu. Shoppers submit local bazaar prices so buyers can check fair market rates before paying.
- **Architecture and Context:** Built to reduce price opacity in traditional Nepali retail and vegetable bazaars. Shoppers across municipal wards submit crowdsourced item prices and receipts, and the PHP and MySQL backend aggregates median local rates so consumers can spot sudden vendor markups.
- **Technologies:** PHP, MySQL, Crowdsourced data, Hackathon build, RESTful API
- **GitHub:** https://github.com/zenithkandel

## 02. Lifeline (2024)
- **Category:** Hardware & IoT (`Hardware, Off-grid`)
- **Badge:** Field prototype
- **Summary:** Off-grid sub-GHz RF emergency beacon for landslides and post-quake blackouts. When cellular towers fail, the handheld keypad sends distress alerts to a base receiver.
- **Architecture and Context:** Designed for Nepal’s rugged terrain during landslides and post-earthquake connectivity blackouts. The handheld Arduino and sub-GHz RF unit provides a physical 4x4 keypad and menu display (Emergency, Medical Emerg, Med Shortage, Evacuation) to transmit low-power radio alerts to a populated-area base station with a web portal relay, independent of cellular towers or internet.
- **Technologies:** RF modules, Arduino, Resilience tech, Field-tested, Sub-GHz

## 03. Sawari (2025)
- **Category:** Transit (`Transit, Web app`)
- **Badge:** Web prototype
- **Summary:** Kathmandu public transport companion. Pick an origin and destination to get the bus line, route, fare estimate, road notes, and travel time.
- **Architecture and Context:** Kathmandu’s public transit network lacks centralized timetables and unified route maps. Sawari models microbus, Sajha Yatayat, and tempo corridors using graph routing logic and Leaflet Maps to give riders step-by-step transfer instructions, fare estimates, road notes, and estimated travel times.
- **Technologies:** JavaScript, Routing logic, Kathmandu transit, Leaflet Maps
- **GitHub:** https://github.com/zenithkandel

## 04. AgroPan (2024)
- **Category:** Hardware & IoT (`IoT, Agriculture`)
- **Badge:** Field prototype
- **Summary:** Soil sensor rig measuring moisture, pH, and nutrient levels in the field to recommend seasonal crops suited to what is actually in the ground.
- **Architecture and Context:** AgroPan pairs soil moisture, pH, and NPK nutrient probes with ESP microcontroller nodes to read live field chemistry. Readings feed a dashboard that matches measured soil conditions against seasonal crop requirements for Nepali growers.
- **Technologies:** ESP series, Sensors, Precision agriculture, Field prototype, IoT
- **GitHub:** https://github.com/zenithkandel

## 05. Edu Track Pro (2025)
- **Category:** EdTech (`RFID, EdTech`)
- **Badge:** School pilot
- **Summary:** RFID student attendance system for Nepali schools. Students tap ID cards at the gate to log attendance for teachers, replacing paper registers.
- **Architecture and Context:** Paper roll-calls consume classroom time across secondary schools. Edu Track Pro pairs gate-mounted RFID card readers with a PHP and MySQL dashboard so student taps log arrival times immediately and teachers see live classroom attendance.
- **Technologies:** RFID, PHP, MySQL, EdTech, School pilot
- **GitHub:** https://github.com/zenithkandel

## 06. Kantipur TV Polling System Disclosure (2025)
- **Category:** Security Research (`Security, Disclosure`)
- **Badge:** Resolved upstream
- **Summary:** Responsible disclosure of a critical poll manipulation and authorization boundary flaw on the web platform of Kantipur Television.
- **Architecture and Context:** Identified an authorization boundary and poll manipulation vulnerability on Kantipur.tv, one of Nepal’s major national news broadcasters. Coordinated responsibly with the technical team to verify root cause and confirm the upstream patch.
- **Technologies:** Vulnerability research, Responsible disclosure, Web security, Authorization

## 07. Monkeytype Security Bug Report (2025)
- **Category:** Security Research (`Security, Disclosure`)
- **Badge:** Resolved upstream
- **Summary:** Responsible disclosure of a client-side logic vulnerability in Monkeytype, the open-source typing platform.
- **Architecture and Context:** Discovered a client-side logic bug in the open-source typing platform Monkeytype, documented reproducible steps, and coordinated privately with project maintainers until the fix shipped upstream.
- **Technologies:** Vulnerability research, Responsible disclosure, Client-side logic, Open source
