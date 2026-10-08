// Curated plain-English quick reference for the FARs student and private pilots
// ask about most. Each entry cites its sections; the agent links the official
// eCFR text. "verify" phrases (section|phrase) are checked against the live
// eCFR text by the test script so these summaries can't silently drift.

export interface FarQuickRef {
  id: string;
  title: string;
  cite: string;
  sections: string[];
  keywords: string[];
  summary: string;
  sopHint?: string;
  verify?: string[];
}

const L = (...lines: string[]): string => lines.join("\n");

export const FAR_QUICK: FarQuickRef[] = [
  {
    id: "vfr-weather-minimums",
    title: "Basic VFR weather minimums",
    cite: "14 CFR 91.155 and 91.157",
    sections: ["91.155", "91.157"],
    keywords: ["vfr weather minimums", "vfr minimums", "weather minimums", "weather minimum", "cloud clearance", "distance from clouds", "how far from clouds", "clear of clouds", "visibility requirements", "visibility requirement", "basic vfr", "class g minimums", "class e minimums", "class b minimums", "class c minimums", "class d minimums", "special vfr", "svfr", "152 rule", "3 152", "vfr cloud clearance"],
    summary: L(
      "**Basic VFR weather minimums (14 CFR 91.155)** — flight visibility and distance from clouds:",
      "- **Class B:** 3 SM, clear of clouds.",
      "- **Class C, D, and E below 10,000 ft MSL:** 3 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal.",
      "- **Class E at or above 10,000 ft MSL:** 5 SM; 1,000 ft below, 1,000 ft above, 1 SM horizontal.",
      "- **Class G at 1,200 ft AGL or below:** day 1 SM, clear of clouds; night 3 SM with 500/1,000/2,000 (night exception: 1 SM clear of clouds in the traffic pattern within ½ NM of the runway).",
      "- **Class G above 1,200 ft AGL but below 10,000 ft MSL:** day 1 SM, night 3 SM — both 500 below, 1,000 above, 2,000 horizontal.",
      "- **Class G above 1,200 ft AGL and at or above 10,000 ft MSL:** 5 SM; 1,000 below, 1,000 above, 1 SM horizontal.",
      "Inside the surface area of a controlled airport you also need a **1,000 ft ceiling and 3 SM ground visibility** to take off, land, or enter the pattern under basic VFR. Below that, you can ask ATC for **Special VFR** (91.157): 1 SM and clear of clouds — at night only with an instrument rating and an IFR-equipped airplane."
    ),
    sopHint: "weather minimums",
    verify: ["91.155|Clear of clouds", "91.155|1,200 feet", "91.155|2,000 feet horizontal", "91.155|1,000 feet", "91.157|1 statute mile"],
  },
  {
    id: "vfr-fuel",
    title: "VFR fuel requirements",
    cite: "14 CFR 91.151",
    sections: ["91.151"],
    keywords: ["fuel requirements", "fuel requirement", "fuel reserve", "fuel reserves", "vfr fuel", "minimum fuel", "how much fuel", "fuel minimums", "night fuel", "day fuel", "reserve fuel", "fuel rules"],
    summary: L(
      "**VFR fuel (14 CFR 91.151):** you may not begin a VFR flight in an airplane unless — considering wind and forecast weather — you have enough fuel to fly to the first point of intended landing and, at normal cruising speed, then fly **30 more minutes during the day** or **45 more minutes at night**.",
      "That's the legal floor. Most schools, Darcy included, set stricter fuel rules in their SOP."
    ),
    sopHint: "fuel",
    verify: ["91.151|30 minutes", "91.151|45 minutes"],
  },
  {
    id: "ifr-fuel",
    title: "IFR fuel requirements",
    cite: "14 CFR 91.167",
    sections: ["91.167"],
    keywords: ["ifr fuel", "instrument fuel", "fuel for ifr", "ifr fuel requirements", "ifr reserve"],
    summary: "**IFR fuel (14 CFR 91.167):** carry enough fuel to fly to the first airport of intended landing, then to the alternate (if one is required), and then for **45 minutes** at normal cruising speed.",
    verify: ["91.167|45 minutes"],
  },
  {
    id: "ifr-alternate",
    title: "IFR alternate requirements",
    cite: "14 CFR 91.169",
    sections: ["91.169"],
    keywords: ["alternate airport", "alternate requirement", "alternate requirements", "need an alternate", "1 2 3 rule", "123 rule", "alternate minimums", "600 2", "800 2", "when do i need an alternate", "file an alternate"],
    summary: L(
      "**IFR alternates (14 CFR 91.169):** you must list an alternate unless the destination has an instrument approach and, from **1 hour before to 1 hour after** your ETA, the forecast shows at least a **2,000 ft ceiling and 3 SM visibility** — the “1-2-3 rule”.",
      "If the alternate has no published alternate minimums, use the standard ones: **precision approach 600 ft and 2 SM; non-precision 800 ft and 2 SM**. An airport with no instrument approach works only if you could descend from the MEA, approach, and land under basic VFR."
    ),
    verify: ["91.169|2,000 feet", "91.169|3 statute miles", "91.169|600 feet", "91.169|800 feet"],
  },
  {
    id: "passenger-currency",
    title: "Passenger currency (day and night)",
    cite: "14 CFR 61.57(a) and (b)",
    sections: ["61.57"],
    keywords: ["passenger currency", "carry passengers", "carrying passengers", "takeoffs and landings", "3 takeoffs", "three takeoffs", "90 days", "recent flight experience", "night currency", "day currency", "currency requirements", "current to carry passengers", "tailwheel currency", "am i current", "currency"],
    summary: L(
      "**Passenger currency (14 CFR 61.57):** to carry passengers you need **3 takeoffs and 3 landings in the preceding 90 days** as sole manipulator of the controls, in the same category and class (and type, if a type rating is required). In a tailwheel airplane the landings must be **to a full stop**.",
      "**At night** — from 1 hour after sunset to 1 hour before sunrise — you need **3 takeoffs and 3 landings to a full stop** in that same night period within the preceding 90 days."
    ),
    verify: ["61.57|90 days", "61.57|three takeoffs and three landings", "1 hour after sunset"],
  },
  {
    id: "instrument-currency",
    title: "Instrument currency and IPC",
    cite: "14 CFR 61.57(c) and (d)",
    sections: ["61.57"],
    keywords: ["instrument currency", "ifr currency", "six approaches", "6 approaches", "holding procedures", "ipc", "instrument proficiency check", "6 hits", "stay ifr current", "instrument current", "ifr current"],
    summary: L(
      "**Instrument currency (14 CFR 61.57(c)):** within the preceding **6 calendar months** you need **six instrument approaches, holding procedures and tasks, and intercepting and tracking courses** with navigation systems — in actual or simulated instrument conditions, or in an approved simulator or training device like Darcy's Redbird.",
      "Fall behind and you can still catch up with a safety pilot (or in a sim) during the next 6 calendar months. After that, you need an **Instrument Proficiency Check (IPC)** with an instructor (61.57(d))."
    ),
    verify: ["61.57|6 calendar months", "61.57|Six instrument approaches", "61.57|Holding procedures", "61.57|instrument proficiency check"],
  },
  {
    id: "flight-review",
    title: "Flight review",
    cite: "14 CFR 61.56",
    sections: ["61.56"],
    keywords: ["flight review", "bfr", "biennial", "biennial flight review", "24 calendar months", "wings program"],
    summary: "**Flight review (14 CFR 61.56):** to act as pilot in command you need a flight review within the preceding **24 calendar months** — at least **1 hour of flight training and 1 hour of ground training** with an authorized instructor, who endorses your logbook. Passing a checkride for a new certificate or rating, or completing a phase of the FAA WINGS program, counts instead.",
    verify: ["61.56|24th calendar month", "61.56|1 hour of flight training", "61.56|1 hour of ground training"],
  },
  {
    id: "medical-certificates",
    title: "Medical certificate classes and duration",
    cite: "14 CFR 61.23",
    sections: ["61.23"],
    keywords: ["medical certificate", "medical certificates", "first class medical", "second class medical", "third class medical", "class 1 medical", "class 2 medical", "class 3 medical", "medical class", "how long is a medical good", "how long is a medical valid", "medical expire", "medical expires", "medical duration", "medical expiration"],
    summary: L(
      "**FAA medical certificates (14 CFR 61.23):**",
      "- **Third class** (student, recreational, and private pilots): valid **60 calendar months** if you were under 40 at the exam, **24 calendar months** if 40 or older.",
      "- **Second class** (commercial pilot privileges): **12 calendar months**, then it works as a third class for the rest of that period.",
      "- **First class** (airline transport pilot privileges): **12 calendar months** if under 40, **6 calendar months** if 40 or older, then it steps down.",
      "You apply on **MedXPress** and see an FAA **Aviation Medical Examiner (AME)**. Student pilots need one before their first solo."
    ),
    verify: ["61.23|60th month", "61.23|24th month", "61.23|12th month", "61.23|6th month"],
  },
  {
    id: "basicmed",
    title: "BasicMed",
    cite: "14 CFR 61.113(i), 61.23(c)(3), Part 68",
    sections: ["61.113", "61.23"],
    keywords: ["basicmed", "basic med", "without a medical", "fly without a medical", "no medical", "drivers license medical", "cmec", "comprehensive medical examination checklist"],
    summary: L(
      "**BasicMed (14 CFR 61.113(i), 61.23(c)(3) and Part 68)** lets you act as PIC without a current FAA medical if you:",
      "- hold a valid **U.S. driver's license**;",
      "- have held an FAA medical certificate at some point **after July 14, 2006** (and your most recent one wasn't revoked, suspended, or denied);",
      "- get a physical from any **state-licensed physician** using the Comprehensive Medical Examination Checklist every **48 months**; and",
      "- complete an approved **online medical course every 24 months**.",
      "Limits apply — flights **at or below 18,000 ft MSL** and **250 knots**, not for compensation, plus aircraft-size and passenger limits. Check the current numbers in 61.113(i) with your CFI."
    ),
    verify: ["61.113|18,000 feet", "61.113|250 knots", "61.23|July 14, 2006"],
  },
  {
    id: "student-solo",
    title: "Student pilot solo requirements and limits",
    cite: "14 CFR 61.83, 61.87 and 61.89",
    sections: ["61.87", "61.89", "61.83"],
    keywords: ["solo", "first solo", "pre solo", "presolo", "solo endorsement", "student pilot solo", "student solo", "when can i solo", "solo requirements", "student pilot limitations", "student pilot passengers", "can a student pilot carry passengers", "student pilot certificate", "as a student pilot", "student pilot", "carry passengers as a student"],
    summary: L(
      "**Soloing as a student pilot (14 CFR 61.83, 61.87, 61.89):** you need a **student pilot certificate** (at least **16 years old** for airplanes), a pre-solo knowledge test given and graded by your instructor, the required pre-solo flight training, and a logbook endorsement for that make and model **within the 90 days** before the solo.",
      "Student pilots may **not** carry passengers, fly for compensation or in furtherance of a business, or fly when visibility is under **3 SM by day or 5 SM at night**, or without visual reference to the surface."
    ),
    sopHint: "solo",
    verify: ["61.87|90 days", "61.89|3 statute miles", "61.89|5 statute miles", "61.83|16 years of age"],
  },
  {
    id: "private-pilot-requirements",
    title: "Private pilot requirements (airplane)",
    cite: "14 CFR 61.103 and 61.109",
    sections: ["61.109", "61.103"],
    keywords: ["private pilot requirements", "ppl requirements", "requirements for private pilot", "requirements for a private pilot", "private pilot hours", "minimum hours", "40 hours", "aeronautical experience", "private pilot eligibility", "requirements to get a pilot license", "requirements for a pilot license", "how many hours do i need", "how many hours to get"],
    summary: L(
      "**Private pilot, airplane single-engine (14 CFR 61.103 and 61.109):** be at least **17**, read, speak, write and understand English, pass the FAA knowledge test and the checkride, and log at least **40 hours**, including:",
      "- **20 hours of training** with an instructor: 3 h cross-country, **3 h at night** (including one cross-country over 100 NM total and **10 night takeoffs and full-stop landings**), 3 h by reference to instruments, and 3 h of checkride prep in the 2 calendar months before the test.",
      "- **10 hours solo**: 5 h solo cross-country, one solo cross-country of **150 NM** total with full-stop landings at 3 points (one leg over 50 NM), and **3 takeoffs and full-stop landings at a towered airport**.",
      "Most people need more than the 40-hour minimum."
    ),
    verify: ["61.109|40 hours", "61.109|150 nautical miles", "61.109|100 nautical miles", "61.103|17 years of age"],
  },
  {
    id: "instrument-rating-requirements",
    title: "Instrument rating requirements (airplane)",
    cite: "14 CFR 61.65",
    sections: ["61.65"],
    keywords: ["instrument rating requirements", "requirements for instrument rating", "requirements for an instrument rating", "ifr rating requirements", "how many hours for instrument", "instrument rating hours", "50 hours cross country", "40 hours instrument", "250 nautical miles", "long ifr cross country", "instrument requirements"],
    summary: L(
      "**Instrument rating, airplane (14 CFR 61.65):** hold at least a private pilot certificate, pass the knowledge test and checkride, and log:",
      "- **50 hours of cross-country time as PIC** (10 of them in airplanes);",
      "- **40 hours of actual or simulated instrument time**, including **15 hours of instrument training with an authorized instructor (CFII)**;",
      "- an instrument cross-country of **at least 250 NM** along airways or ATC-directed routing, with an instrument approach at each airport and **three different kinds of approaches**;",
      "- **3 hours** of instrument training in the 2 calendar months before the checkride.",
      "Part of the instrument time can be logged in an approved training device like Darcy's Redbird simulator (61.65(i) sets the limits)."
    ),
    verify: ["61.65|50 hours", "61.65|Forty hours", "61.65|15 hours", "61.65|250 nautical miles"],
  },
  {
    id: "commercial-requirements",
    title: "Commercial pilot requirements (airplane)",
    cite: "14 CFR 61.123 and 61.129",
    sections: ["61.129", "61.123", "61.133"],
    keywords: ["commercial pilot requirements", "commercial requirements", "requirements for commercial", "commercial hours", "250 hours", "how many hours for commercial", "commercial license requirements", "commercial eligibility"],
    summary: L(
      "**Commercial pilot, airplane (14 CFR 61.123 and 61.129):** be at least **18**, hold a private pilot certificate, pass the knowledge test and checkride, and log at least **250 hours**, including:",
      "- **100 hours as pilot in command**, with **50 hours of cross-country**;",
      "- **20 hours of training**, including 10 h of instrument training and 10 h in a complex, turbine, or technically advanced airplane (single-engine rating), plus 2-hour day and night cross-countries;",
      "- **10 hours solo** (or performing PIC duties with an instructor aboard), including a **300 NM** cross-country with a 250 NM leg and night takeoffs and landings at a towered airport.",
      "Without an instrument rating, the commercial certificate is limited: no carrying passengers for hire on cross-countries over 50 NM or at night (61.133)."
    ),
    verify: ["61.129|250 hours", "61.129|100 hours", "61.129|300 nautical miles", "61.123|18 years of age"],
  },
  {
    id: "atp",
    title: "Airline transport pilot (ATP) and R-ATP",
    cite: "14 CFR 61.159 and 61.160",
    sections: ["61.159", "61.160"],
    keywords: ["atp", "airline transport pilot", "1500 hours", "1500 hour rule", "airline pilot requirements", "r atp", "restricted atp", "requirements to be an airline pilot", "airline minimums"],
    summary: L(
      "**Airline Transport Pilot (14 CFR 61.159 and 61.160):** the ATP generally requires **1,500 hours** of total time (and age 23; 21 for a restricted ATP).",
      "The **restricted ATP (R-ATP)** lowers the hours for qualifying pilots: **750 hours** for former military pilots, **1,000 hours** for graduates of an approved bachelor's degree program with an aviation major, and **1,250 hours** for an approved associate's degree program.",
      "Most new pilots build the hours as flight instructors after earning their commercial certificate and CFI."
    ),
    verify: ["61.159|1,500 hours", "61.160|750 hours", "61.160|1,000 hours", "61.160|1,250 hours"],
  },
  {
    id: "documents",
    title: "Required documents (ARROW)",
    cite: "14 CFR 91.203, 91.9 and 61.3",
    sections: ["91.203", "91.9", "61.3"],
    keywords: ["required documents", "documents required", "arrow documents", "arrow acronym", "documents in the airplane", "airworthiness certificate", "registration certificate", "documents on board", "paperwork on board", "pilot certificate on board", "photo id", "operating limitations"],
    summary: L(
      "**Paperwork on board — ARROW:**",
      "- **A**irworthiness certificate, displayed (91.203)",
      "- **R**egistration certificate (91.203)",
      "- **R**adio station license — only needed for international flights (FCC)",
      "- **O**perating limitations: the POH/AFM, placards, and markings (91.9)",
      "- **W**eight and balance data",
      "The pilot must carry their **pilot certificate, a government-issued photo ID, and a medical certificate** (or BasicMed paperwork) when exercising pilot privileges (61.3)."
    ),
    verify: ["91.203|airworthiness certificate", "61.3|photo identification"],
  },
  {
    id: "required-equipment",
    title: "Required equipment for VFR day and night",
    cite: "14 CFR 91.205",
    sections: ["91.205", "91.213"],
    keywords: ["required equipment", "required instruments", "instruments required", "minimum equipment", "atomatoflames", "a tomato flames", "tomato flames", "atomato flames", "flaps night", "what instruments are required", "inoperative equipment", "inop equipment"],
    summary: L(
      "**Required equipment (14 CFR 91.205)** — **VFR day: A TOMATO FLAMES**: Airspeed indicator, Tachometer for each engine, Oil pressure gauge, Manifold pressure gauge (altitude engines), Altimeter, Temperature gauge (liquid-cooled engines), Oil temperature gauge (air-cooled engines), Fuel gauge for each tank, Landing gear position indicator (retractable gear), Anti-collision lights (airplanes certificated after March 11, 1996), Magnetic direction indicator, ELT (if required by 91.207), Seat belts (and front-seat shoulder harnesses on small airplanes built after July 18, 1978).",
      "**VFR night adds FLAPS**: Fuses (a spare set, if fuses are used), Landing light (if operating for hire), Anti-collision lights, Position lights, and a Source of electrical power.",
      "If something's inoperative, 91.213 explains when you may still fly."
    ),
    verify: ["91.205|Airspeed indicator", "91.205|March 11, 1996", "91.205|July 18, 1978", "91.205|position lights"],
  },
  {
    id: "inspections",
    title: "Required inspections (AV1ATE)",
    cite: "14 CFR 91.409, 91.171, 91.411, 91.413, 91.207",
    sections: ["91.409", "91.411", "91.413", "91.207", "91.171"],
    keywords: ["annual inspection", "100 hour inspection", "100 hour", "hundred hour", "inspections required", "required inspections", "av1ate", "aviate", "pitot static check", "transponder check", "transponder inspection", "altimeter check", "static system check", "elt inspection", "elt battery", "vor check", "how often is an annual", "airworthiness inspections"],
    summary: L(
      "**Required inspections — AV1ATE:**",
      "- **A**nnual inspection within the preceding **12 calendar months** (91.409).",
      "- **V**OR check within **30 days** for IFR (91.171).",
      "- **1**00-hour inspection if the airplane carries anyone for hire or is provided for **flight instruction for hire** — like flight-school airplanes (91.409). The limit can be exceeded by up to 10 hours only to reach a place where the inspection can be done.",
      "- **A**ltimeter and static system test every **24 calendar months** for IFR in controlled airspace (91.411).",
      "- **T**ransponder test every **24 calendar months** (91.413).",
      "- **E**LT inspection every **12 calendar months**; replace the battery after **1 hour of cumulative use or half its useful life** (91.207).",
      "An annual inspection also satisfies a 100-hour, but not the other way around."
    ),
    verify: ["91.409|12 calendar months", "91.409|100 hours", "91.411|24 calendar months", "91.413|24 calendar months", "91.207|12 calendar months", "91.171|30 days"],
  },
  {
    id: "alcohol",
    title: "Alcohol and drugs",
    cite: "14 CFR 91.17 and 61.15",
    sections: ["91.17", "61.15"],
    keywords: ["alcohol", "drinking", "8 hours", "eight hours", "bottle to throttle", "drunk", "beer", "wine", "blood alcohol", "0.04", "drugs", "marijuana", "cannabis", "dui", "dwi", "hangover", "hungover"],
    summary: L(
      "**Alcohol and drugs (14 CFR 91.17):** no one may act as a crewmember **within 8 hours after drinking any alcoholic beverage**, while under the influence, with an **alcohol concentration of 0.04 or more**, or while using any drug that affects their faculties in a way contrary to safety. Except in an emergency, a pilot may not allow anyone who appears intoxicated on board (a medical patient under proper care is the exception).",
      "A DUI or DWI motor-vehicle action must be reported to the FAA within **60 days** (61.15). Remember that 8 hours is the legal minimum, not a recommendation, and that a hangover impairs you too."
    ),
    verify: ["91.17|8 hours", "91.17|0.04", "61.15|60 days"],
  },
  {
    id: "right-of-way",
    title: "Right-of-way rules",
    cite: "14 CFR 91.113",
    sections: ["91.113"],
    keywords: ["right of way", "right of way rules", "who has the right of way", "converging", "head on", "overtaking", "balloon right of way", "glider right of way", "landing right of way"],
    summary: L(
      "**Right-of-way (14 CFR 91.113)** — see and avoid is always on you:",
      "- An aircraft **in distress** has the right-of-way over all others.",
      "- **Converging** at about the same altitude: the aircraft **to the other's right** has the right-of-way — unless they're different categories: a **balloon** has priority over everything, a **glider** over airships and powered aircraft, an **airship** over airplanes, rotorcraft, powered parachutes and weight-shift aircraft. An aircraft towing or refueling another has priority over other engine-driven aircraft.",
      "- **Head-on:** each pilot alters course **to the right**.",
      "- **Overtaking:** the aircraft being overtaken has the right-of-way; pass **on the right**, well clear.",
      "- **Landing:** aircraft on final or landing have priority. When two approach to land, the **lower** one has it — but may not cut in front of another aircraft on final."
    ),
    sopHint: "collision avoidance",
    verify: ["91.113|balloon", "91.113|to the right", "91.113|lower altitude"],
  },
  {
    id: "minimum-altitudes",
    title: "Minimum safe altitudes",
    cite: "14 CFR 91.119",
    sections: ["91.119"],
    keywords: ["minimum safe altitude", "minimum safe altitudes", "minimum altitude", "minimum altitudes", "how low can i fly", "how low can you fly", "500 feet", "congested area", "low flying", "fly low", "buzzing"],
    summary: L(
      "**Minimum safe altitudes (14 CFR 91.119)** — except when necessary for takeoff or landing:",
      "- **Anywhere:** high enough that if the engine quits you can make an emergency landing without undue hazard to people or property.",
      "- **Over congested areas** (cities, towns, settlements, open-air assemblies of people): **1,000 ft above the highest obstacle within 2,000 ft** horizontally.",
      "- **Over other areas:** **500 ft above the surface**; over open water or sparsely populated areas, no closer than **500 ft to any person, vessel, vehicle, or structure**."
    ),
    sopHint: "minimum altitude",
    verify: ["91.119|1,000 feet", "91.119|2,000 feet", "91.119|500 feet"],
  },
  {
    id: "speed-limits",
    title: "Aircraft speed limits",
    cite: "14 CFR 91.117",
    sections: ["91.117"],
    keywords: ["speed limit", "speed limits", "speed restrictions", "250 knots", "200 knots", "how fast can i fly", "airspeed limits", "maximum speed below 10000"],
    summary: "**Speed limits (14 CFR 91.117):** **250 knots indicated below 10,000 ft MSL**; **200 knots** at or below 2,500 ft AGL within **4 NM** of the primary airport of Class C or D airspace (unless ATC authorizes otherwise); and **200 knots** beneath a Class B shelf or in a VFR corridor through Class B. If your airplane's minimum safe airspeed for an operation is higher, you may fly at that speed.",
    verify: ["91.117|250 knots", "91.117|200 knots", "91.117|4 nautical miles"],
  },
  {
    id: "vfr-cruising-altitudes",
    title: "VFR cruising altitudes",
    cite: "14 CFR 91.159",
    sections: ["91.159"],
    keywords: ["vfr cruising altitude", "vfr cruising altitudes", "cruising altitude", "hemispheric rule", "odd thousand", "even thousand", "east odd west even", "what altitude should i fly", "vfr altitudes"],
    summary: "**VFR cruising altitudes (14 CFR 91.159):** when you're more than **3,000 ft AGL** (and below 18,000 ft MSL), choose by **magnetic course**: **0° to 179° → odd thousands + 500 ft** (3,500, 5,500, 7,500) and **180° to 359° → even thousands + 500 ft** (4,500, 6,500, 8,500). Memory aid: **East is odd, West is even.** IFR flights use the plain thousands (91.179).",
    verify: ["91.159|3,000 feet", "91.159|odd thousand"],
  },
  {
    id: "oxygen",
    title: "Supplemental oxygen",
    cite: "14 CFR 91.211",
    sections: ["91.211"],
    keywords: ["oxygen", "supplemental oxygen", "12500", "14000", "15000", "high altitude oxygen", "when is oxygen required", "oxygen requirements"],
    summary: L(
      "**Supplemental oxygen (14 CFR 91.211)** — by cabin pressure altitude:",
      "- **Above 12,500 ft up to and including 14,000 ft MSL:** the required crew must use oxygen for any part of the flight at those altitudes **longer than 30 minutes**.",
      "- **Above 14,000 ft:** the required crew must use oxygen **the entire time**.",
      "- **Above 15,000 ft:** **every occupant** must be provided with oxygen.",
      "Hypoxia can start well below these altitudes — night vision suffers from about 5,000 ft."
    ),
    verify: ["91.211|12,500 feet", "91.211|14,000 feet", "91.211|15,000 feet", "91.211|30 minutes"],
  },
  {
    id: "airspace-entry",
    title: "Airspace entry requirements",
    cite: "14 CFR 91.129, 91.130, 91.131 and 91.135",
    sections: ["91.131", "91.130", "91.129", "91.135"],
    keywords: ["class b requirements", "class c requirements", "class d requirements", "enter class b", "enter class c", "enter class d", "entering class b", "entering class c", "entering class d", "cleared into the class bravo", "two way radio", "airspace requirements", "airspace entry", "class bravo clearance", "do i need a clearance"],
    summary: L(
      "**Airspace entry for VFR pilots:**",
      "- **Class A** (18,000 ft MSL to FL600): IFR only — instrument rating and an IFR clearance (91.135).",
      "- **Class B:** an explicit **ATC clearance** (“cleared into the Class Bravo”), a private pilot certificate or a student pilot with the right endorsements (solo students are barred at some major airports such as JFK, LaGuardia and Newark — Part 91 Appendix D), two-way radio, a Mode C transponder and ADS-B Out (91.131).",
      "- **Class C:** establish **two-way radio communication** before entering (ATC must answer with your call sign); Mode C transponder and ADS-B Out (91.130).",
      "- **Class D:** establish **two-way radio communication** with the tower before entering (91.129) — like Danbury.",
      "- **Class E and G:** no ATC contact required for VFR, but the weather minimums still apply."
    ),
    verify: ["91.131|clearance", "91.130|two-way radio", "91.129|two-way radio"],
  },
  {
    id: "transponder-adsb",
    title: "Transponder and ADS-B Out",
    cite: "14 CFR 91.215 and 91.225",
    sections: ["91.225", "91.215"],
    keywords: ["transponder", "ads b", "adsb", "ads b out", "mode c", "mode c veil", "30 nm veil", "where is ads b required", "transponder required"],
    summary: "**Transponder and ADS-B Out (14 CFR 91.215 and 91.225):** required in **Class A, B and C**; within **30 NM of a Class B primary airport** (the Mode C veil) from the surface to 10,000 ft MSL; above the ceiling and within the lateral limits of Class B or C up to 10,000 ft MSL; and in **Class E at and above 10,000 ft MSL** (except at or below 2,500 ft AGL). ADS-B Out has been required in that airspace since **January 1, 2020**.",
    verify: ["91.215|30 nautical miles", "91.225|10,000 feet", "91.225|January 1, 2020"],
  },
  {
    id: "night-definitions",
    title: "The three definitions of night",
    cite: "14 CFR 1.1, 91.209 and 61.57(b)",
    sections: ["1.1", "91.209", "61.57"],
    keywords: ["night definition", "definition of night", "what counts as night", "when is night", "civil twilight", "logging night", "three definitions of night", "position lights", "when do i need position lights"],
    summary: L(
      "**“Night” means three different things in the FARs:**",
      "1. **Logging night time** (14 CFR 1.1): from the end of evening civil twilight to the beginning of morning civil twilight.",
      "2. **Position lights** on (91.209): from **sunset to sunrise**.",
      "3. **Night passenger currency** (61.57(b)): from **1 hour after sunset to 1 hour before sunrise** — 3 takeoffs and full-stop landings in that window within the preceding 90 days."
    ),
    verify: ["1.1|civil twilight", "91.209|sunset to sunrise"],
  },
  {
    id: "endorsements",
    title: "Complex, high-performance, tailwheel and high-altitude endorsements",
    cite: "14 CFR 61.31",
    sections: ["61.31"],
    keywords: ["complex endorsement", "high performance endorsement", "high performance", "tailwheel endorsement", "taildragger", "taildraggers", "more than 200 horsepower", "200 horsepower", "retractable gear endorsement", "endorsements", "high altitude endorsement", "pressurized aircraft"],
    summary: L(
      "**Additional endorsements (14 CFR 61.31)** — one-time logbook endorsements after ground and flight training with an instructor:",
      "- **Complex:** retractable gear, flaps, and a controllable-pitch propeller (or FADEC).",
      "- **High-performance:** an engine of **more than 200 horsepower**.",
      "- **Tailwheel** airplanes.",
      "- **High-altitude:** pressurized aircraft with a service ceiling or maximum operating altitude above **25,000 ft MSL**."
    ),
    verify: ["61.31|200 horsepower", "61.31|25,000 feet"],
  },
  {
    id: "preflight-action",
    title: "Preflight action",
    cite: "14 CFR 91.103",
    sections: ["91.103"],
    keywords: ["preflight action", "nwkraft", "preflight planning", "preflight information", "what must i check before a flight", "runway lengths", "takeoff and landing distance"],
    summary: "**Preflight action (14 CFR 91.103):** before every flight the pilot in command must become familiar with **all available information** about it. For IFR flights and flights away from the airport vicinity that includes **weather reports and forecasts, fuel requirements, alternatives if the flight can't be completed, and known ATC traffic delays**; for every flight, **runway lengths** and **takeoff and landing distance** data. Memory aid: **NWKRAFT** — NOTAMs, Weather, Known delays, Runway lengths, Alternatives, Fuel, Takeoff and landing distances.",
    verify: ["91.103|weather reports and forecasts", "91.103|runway lengths"],
  },
  {
    id: "pic-authority",
    title: "Pilot in command authority",
    cite: "14 CFR 91.3",
    sections: ["91.3"],
    keywords: ["pilot in command authority", "pic authority", "pic responsibility", "final authority", "deviate from any rule", "emergency authority", "who is responsible for the flight"],
    summary: "**PIC authority (14 CFR 91.3):** the pilot in command is **directly responsible for, and the final authority as to**, the operation of the aircraft. In an **in-flight emergency** requiring immediate action, the PIC may **deviate from any rule of Part 91** to the extent needed — and must send a written report to the FAA if asked.",
    verify: ["91.3|final authority", "91.3|emergency"],
  },
  {
    id: "seat-belts",
    title: "Seat belts and passenger briefing",
    cite: "14 CFR 91.107",
    sections: ["91.107"],
    keywords: ["seat belt", "seat belts", "seatbelt", "seatbelts", "passenger briefing", "shoulder harness", "lap child", "child seat"],
    summary: "**Seat belts (14 CFR 91.107):** the pilot in command must **brief each passenger** on how to fasten and unfasten their seat belt (and shoulder harness, if installed) and tell them to buckle up. During **taxi, takeoff and landing**, everyone must be in an approved seat with the belt fastened — a child under 2 may be held by an adult.",
    verify: ["91.107|safety belt"],
  },
  {
    id: "lost-comms-light-signals",
    title: "Emergency squawks, lost comms and light gun signals",
    cite: "14 CFR 91.185 and 91.125",
    sections: ["91.125", "91.185"],
    keywords: ["7700", "7600", "7500", "squawk 7700", "emergency squawk", "emergency code", "lost comms", "lost communication", "lost communications", "radio failure", "radio out", "nordo", "light gun", "light gun signals", "light signals", "steady green", "flashing green", "steady red", "flashing red", "flashing white"],
    summary: L(
      "**Emergency codes:** squawk **7700** emergency, **7600** lost communications, **7500** hijack (**1200** is the normal VFR code).",
      "**Radio dead in VFR conditions?** Stay VFR and **land as soon as practicable** (91.185(b)), and watch the tower for **light signals (91.125):**",
      "- **Steady green:** in the air, cleared to land; on the ground, cleared for takeoff.",
      "- **Flashing green:** return for landing; on the ground, cleared to taxi.",
      "- **Steady red:** give way and keep circling; on the ground, stop.",
      "- **Flashing red:** airport unsafe, don't land; on the ground, taxi clear of the runway.",
      "- **Flashing white:** on the ground, return to your starting point.",
      "- **Alternating red and green:** exercise extreme caution."
    ),
    verify: ["91.125|Steady green", "91.185|land as soon as practicable"],
  },
  {
    id: "private-pilot-limitations",
    title: "Private pilot privileges and limits (sharing costs)",
    cite: "14 CFR 61.113",
    sections: ["61.113"],
    keywords: ["share costs", "share the cost", "split costs", "split the cost", "pro rata", "can a private pilot get paid", "private pilot compensation", "charge passengers", "private pilot privileges", "private pilot limitations", "common purpose", "pay for gas", "pay for fuel"],
    summary: "**Private pilot limits (14 CFR 61.113):** a private pilot may not fly for compensation or hire, or act as PIC of an aircraft carrying passengers or property for hire. You **may share operating expenses** with passengers — fuel, oil, airport fees, and rental — but you may **not pay less than your pro rata share**, and the flight must be one you're making for a shared purpose. Narrow exceptions exist (charity flights, search and rescue, aircraft salespeople with 200+ hours, and more).",
    verify: ["61.113|pro rata share"],
  },
  {
    id: "knowledge-test",
    title: "FAA knowledge (written) test",
    cite: "14 CFR 61.35 and 61.39",
    sections: ["61.39", "61.35"],
    keywords: ["knowledge test", "written test", "faa written", "written exam", "private pilot written", "knowledge test expire", "written expires", "how long is the written good", "passing score"],
    summary: "**FAA knowledge test (the “written”):** you need an instructor's endorsement or a home-study course certificate to take it at an FAA testing center, and a passing result is good for **24 calendar months** for taking the checkride (61.39). The private pilot airplane test has 60 multiple-choice questions and you need **70%** to pass.",
    verify: ["61.39|24-calendar-month"],
  },
  {
    id: "cross-country-definition",
    title: "What counts as cross-country time",
    cite: "14 CFR 61.1",
    sections: ["61.1"],
    keywords: ["cross country definition", "definition of cross country", "what counts as cross country", "cross country time", "xc definition", "50 nautical miles", "50 nm"],
    summary: "**Cross-country time (14 CFR 61.1):** for most private and commercial pilot training requirements, a flight counts as cross-country when it includes a **landing at a point more than 50 NM straight-line distance from the original departure point**, using dead reckoning, pilotage, electronic navigation, or radio aids. A looser definition applies for some other purposes.",
    verify: ["61.1|50 nautical miles"],
  },
  {
    id: "careless-dropping",
    title: "Careless or reckless operation and dropping objects",
    cite: "14 CFR 91.13 and 91.15",
    sections: ["91.13", "91.15"],
    keywords: ["careless", "reckless", "careless or reckless", "dropping objects", "drop things", "throw something out"],
    summary: "**Careless or reckless (14 CFR 91.13):** no one may operate an aircraft carelessly or recklessly so as to endanger life or property — the FAA's catch-all. **Dropping objects (91.15):** you can't drop anything that creates a hazard to people or property, though dropping items is allowed with reasonable precautions.",
    verify: ["91.13|careless or reckless", "91.15|reasonable precautions"],
  },
  {
    id: "aerobatics-parachutes",
    title: "Aerobatic flight and parachutes",
    cite: "14 CFR 91.303 and 91.307",
    sections: ["91.303", "91.307"],
    keywords: ["aerobatics", "aerobatic", "aerobatic flight", "barrel roll", "do a loop", "parachute", "parachutes", "60 degrees of bank", "60 degree bank", "steep bank"],
    summary: L(
      "**Aerobatics (14 CFR 91.303):** not over congested areas or open-air assemblies, inside Class B, C, D or E surface areas, within 4 NM of a federal airway's centerline, **below 1,500 ft AGL**, or with flight visibility **under 3 SM**.",
      "**Parachutes (91.307):** when carrying anyone besides crew, every occupant must wear an approved parachute for any intentional maneuver exceeding **60° of bank or 30° nose-up or nose-down** — except during training for a certificate or rating with an instructor (spin training, for example)."
    ),
    verify: ["91.303|1,500 feet", "91.307|60 degrees", "91.307|30 degrees"],
  },
  {
    id: "tfr",
    title: "Temporary flight restrictions (TFRs)",
    cite: "14 CFR 91.137, 91.141 and 99.7",
    sections: ["91.137", "91.141", "99.7"],
    keywords: ["tfr", "tfrs", "temporary flight restriction", "temporary flight restrictions", "presidential tfr", "vip tfr", "stadium tfr", "flight restriction"],
    summary: "**TFRs (Temporary Flight Restrictions)** are issued by NOTAM for VIP and presidential movements (91.141), disasters and hazards (91.137), space operations, and big sporting events (special security instructions under Part 99). Busting one can mean an intercept and certificate action, and the New York area gets frequent VIP TFRs — **check NOTAMs and TFRs right before every flight** in your briefing or EFB.",
  },
];
