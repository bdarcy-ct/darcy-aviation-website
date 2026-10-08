// General aviation knowledge the copilot can teach without an AI key.
// Written for student pilots and curious first-timers; aircraft-specific numbers
// are deliberately left to each airplane's POH.

export interface Topic {
  id: string;
  title: string;
  keywords: string[];
  body: string;
  link?: { label: string; href: string };
  related?: string[];
}

const L = (...lines: string[]): string => lines.join('\n');

export const TOPICS: Topic[] = [
  {
    id: 'how-planes-fly',
    title: 'How airplanes fly',
    keywords: ['how do planes fly', 'how does a plane fly', 'how do airplanes fly', 'how does an airplane fly', 'four forces', 'how does lift work', 'what is lift', 'angle of attack', 'bernoulli', 'what keeps a plane in the air', 'what keeps planes in the air'],
    body: L(
      'Four forces act on an airplane in flight: **lift** (up, from the wings), **weight** (down), **thrust** (forward, from the propeller), and **drag** (backward, air resistance).',
      'The wing meets the air at a slight angle — the **angle of attack** — and its shape turns the airflow downward while pressure above the wing drops. The result is lift. In steady, level flight, lift equals weight and thrust equals drag.',
      'Raise the nose a little and the angle of attack (and lift) goes up — until the critical angle, where the wing stalls. Add power for more thrust to climb or speed up.',
    ),
    related: ['stalls', 'v-speeds'],
  },
  {
    id: 'stalls',
    title: 'Stalls',
    keywords: ['stall', 'stalls', 'stalling', 'what is a stall', 'stall recovery', 'critical angle of attack', 'stall horn', 'power on stall', 'power off stall'],
    body: L(
      'A **stall** happens when the wing exceeds its **critical angle of attack**: the air can no longer follow the top of the wing and lift drops sharply. It is about angle of attack, not airspeed — you can stall at any airspeed, in any attitude, at any power setting.',
      'Warning signs: the stall horn, mushy controls, buffeting. **Recovery:** reduce the angle of attack (lower the nose), level the wings, add power as needed, then return to normal flight.',
      'Every student practices stalls with an instructor at a safe altitude. Darcy’s SOP sets its own minimum altitude for stall practice.',
    ),
    link: { label: 'Darcy SOP', href: '/sop' },
    related: ['spins', 'how-planes-fly'],
  },
  {
    id: 'spins',
    title: 'Spins and PARE',
    keywords: ['spin', 'spins', 'spin recovery', 'pare', 'tailspin'],
    body: L(
      'A **spin** is an aggravated stall where one wing is more stalled than the other, so the airplane rotates as it descends.',
      'A common recovery memory aid for light trainers is **PARE**: **P**ower to idle, **A**ilerons neutral, **R**udder full opposite the rotation, **E**levator forward briskly to break the stall. When the rotation stops, neutralize the rudder and recover from the dive. Always follow the POH for the specific airplane.',
      'Flight instructor candidates need spin training. Everyone else learns spin *awareness* — recognizing and avoiding the stall that leads to one.',
    ),
    related: ['stalls'],
  },
  {
    id: 'phonetic-alphabet',
    title: 'Phonetic alphabet',
    keywords: ['phonetic alphabet', 'nato alphabet', 'aviation alphabet', 'alpha bravo charlie', 'alfa bravo charlie', 'niner', 'how do pilots say numbers'],
    body: L(
      'Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.',
      'Numbers are said digit by digit, with **“tree”** for 3, **“fife”** for 5 and **“niner”** for 9. A tail number like N6475D is “November Six Four Seven Five Delta”. Once ATC shortens it (for example “Skyhawk Seven Five Delta”), you can use the short version too.',
      'Try me: say “spell N9426E”.',
    ),
    related: ['radio-calls'],
  },
  {
    id: 'metar',
    title: 'Reading a METAR',
    keywords: ['what is a metar', 'how to read a metar', 'read a metar', 'reading a metar', 'metar format', 'decode a metar', 'speci report'],
    body: L(
      'A **METAR** is an airport weather observation, normally issued every hour (a SPECI comes out when conditions change quickly). Example: KDXR 081453Z 29008KT 10SM CLR 18/06 A2984 means:',
      '- **KDXR** Danbury · **081453Z** 8th of the month, 14:53 UTC',
      '- **29008KT** wind from 290° true at 8 knots',
      '- **10SM** visibility 10 statute miles · **CLR** sky clear',
      '- **18/06** temperature 18°C, dewpoint 6°C · **A2984** altimeter 29.84 inHg',
      'Paste any METAR and I’ll decode it, or ask “weather at Danbury” for the live one.',
    ),
    related: ['taf', 'flight-categories'],
  },
  {
    id: 'taf',
    title: 'Reading a TAF',
    keywords: ['what is a taf', 'how to read a taf', 'read a taf', 'terminal aerodrome forecast', 'tempo', 'becmg', 'prob30', 'prob40'],
    body: L(
      'A **TAF** (Terminal Aerodrome Forecast) covers the area within 5 statute miles of an airport, usually for 24 or 30 hours. Change groups:',
      '- **FM** (from): a lasting change starting at that time',
      '- **BECMG** (becoming): a gradual change over the period',
      '- **TEMPO**: temporary fluctuations',
      '- **PROB30/PROB40**: a 30% or 40% chance',
      'Danbury doesn’t issue a TAF. Pilots there usually check White Plains (KHPN) and Bridgeport (KBDR) — ask me “TAF for Danbury” and I’ll pull both.',
    ),
    related: ['metar', 'flight-categories'],
  },
  {
    id: 'flight-categories',
    title: 'Flight categories (VFR, MVFR, IFR, LIFR)',
    keywords: ['flight category', 'flight categories', 'what is mvfr', 'what is lifr', 'marginal vfr', 'low ifr', 'what does vfr mean', 'what does ifr mean', 'vfr vs ifr', 'what is vfr', 'what is ifr'],
    body: L(
      'Weather is grouped into four flight categories (by ceiling — the lowest broken or overcast layer — and visibility):',
      '- **VFR**: ceiling above 3,000 ft and visibility above 5 miles',
      '- **MVFR** (marginal VFR): ceiling 1,000–3,000 ft and/or visibility 3–5 miles',
      '- **IFR**: ceiling 500 to below 1,000 ft and/or visibility 1 to less than 3 miles',
      '- **LIFR** (low IFR): ceiling below 500 ft and/or visibility under 1 mile',
      'VFR and IFR are also the two sets of flight rules: under **Visual Flight Rules** you navigate and avoid traffic by looking outside; under **Instrument Flight Rules** you fly by reference to instruments on an ATC clearance — that takes an instrument rating.',
    ),
    related: ['metar'],
  },
  {
    id: 'airspace',
    title: 'Airspace classes',
    keywords: ['airspace', 'airspace classes', 'class of airspace', 'classes of airspace', 'what is class b', 'what is class c', 'what is class d', 'what is class e', 'what is class g', 'controlled airspace', 'uncontrolled airspace'],
    body: L(
      'US airspace in a nutshell:',
      '- **Class A**: 18,000 ft MSL up to FL600 — IFR only.',
      '- **Class B**: around the busiest airports, like New York’s JFK, LaGuardia and Newark — an “upside-down wedding cake”; you need an explicit clearance.',
      '- **Class C**: busy airports with radar approach control, like Bradley — talk to approach before entering.',
      '- **Class D**: airports with a control tower, like Danbury — establish two-way radio contact with the tower first.',
      '- **Class E**: other controlled airspace, usually starting at 700 or 1,200 ft above the ground.',
      '- **Class G**: uncontrolled airspace close to the ground.',
      'Ask me about “airspace entry requirements” or “VFR weather minimums” for the rule details.',
    ),
    related: ['flight-categories'],
  },
  {
    id: 'density-altitude',
    title: 'Density altitude',
    keywords: ['what is density altitude', 'density altitude explained', 'high density altitude', 'pressure altitude', 'hot and high'],
    body: L(
      '**Density altitude** is the altitude the airplane “feels” — pressure altitude corrected for temperature. On hot days the air is thinner, so the wings make less lift, the engine less power and the propeller less thrust: longer takeoff rolls and weaker climbs.',
      'Rule of thumb: **pressure altitude = field elevation + (29.92 − altimeter setting) × 1,000**, then add about **120 ft for every °C** above standard temperature (15°C at sea level, dropping about 2°C per 1,000 ft).',
      'Ask “density altitude at Danbury” and I’ll compute it from the live METAR.',
    ),
    related: ['weight-balance'],
  },
  {
    id: 'weight-balance',
    title: 'Weight and balance',
    keywords: ['weight and balance', 'weight & balance', 'center of gravity', 'cg limits', 'cg envelope', 'max gross weight', 'how much weight can', 'useful load', 'how many people can fly', 'passenger weight'],
    body: L(
      'Every flight must stay within the airplane’s **maximum weight** and **center-of-gravity (CG) limits**. Too heavy hurts climb and takeoff performance; a CG too far forward or aft changes how the airplane handles and recovers from a stall.',
      'Add up the people, bags and fuel (avgas weighs about 6 lb per gallon) and check them against the POH. Darcy has a weight & balance calculator for its own airplanes.',
    ),
    link: { label: 'Darcy W&B calculator', href: '/wb' },
    related: ['density-altitude'],
  },
  {
    id: 'v-speeds',
    title: 'V-speeds',
    keywords: ['v speeds', 'vspeeds', 'what is vx', 'what is vy', 'what is va', 'maneuvering speed', 'best glide speed', 'best rate of climb', 'best angle of climb', 'never exceed speed', 'vne', 'vno', 'vfe', 'vso', 'vs1', 'rotation speed'],
    body: L(
      'The V-speeds every student learns:',
      '- **Vso / Vs1**: stall speed with flaps and gear down / in a specified configuration',
      '- **Vr**: rotation speed for takeoff',
      '- **Vx**: best *angle* of climb — most altitude per distance (clearing obstacles)',
      '- **Vy**: best *rate* of climb — most altitude per minute',
      '- **Va**: maneuvering speed — it goes down as the airplane gets lighter',
      '- **Vfe**: maximum speed with flaps extended (top of the white arc)',
      '- **Vno**: maximum structural cruising speed (top of the green arc — the yellow arc is for smooth air only)',
      '- **Vne**: never exceed (the red line)',
      '- **Best glide**: the speed that gives the most distance if the engine quits',
      'The exact numbers differ by airplane — use the POH and checklist for the Darcy aircraft you’re flying.',
    ),
    related: ['stalls', 'engine-failure'],
  },
  {
    id: 'radio-calls',
    title: 'Radio calls',
    keywords: ['radio call', 'radio calls', 'how to talk to atc', 'talk to the tower', 'talking to atc', 'radio communication', 'radio phraseology', 'atc communication', 'what do i say to the tower', 'read back'],
    body: L(
      'A good radio call answers four questions: **who you’re calling, who you are, where you are, and what you want.** Example: “Danbury Tower, Skyhawk Six Four Seven Five Delta, ten miles north at two thousand five hundred, landing with information Bravo.”',
      'Listen to the ATIS first and tell the controller which code you have. Read back runway assignments, hold-short instructions, altitudes, headings and clearances. If you didn’t understand something, just ask: “Say again.”',
      'Ask “Danbury airport info” for the frequencies and runways.',
    ),
    related: ['phonetic-alphabet', 'traffic-pattern'],
  },
  {
    id: 'traffic-pattern',
    title: 'The traffic pattern',
    keywords: ['traffic pattern', 'airport pattern', 'pattern legs', 'downwind', 'base leg', 'final approach', 'upwind', 'crosswind leg', 'left traffic', 'right traffic', 'pattern altitude', 'touch and go', 'touch and goes'],
    body: L(
      'The traffic pattern is a rectangle around the runway: **upwind** (or departure), **crosswind**, **downwind**, **base**, and **final**. Patterns are left turns unless the airport publishes right traffic or the tower assigns it, and piston airplanes usually fly about 1,000 ft above the ground.',
      'At a towered airport like Danbury, the tower tells you which runway and pattern to fly. Touch-and-goes and pattern work are a big part of early training.',
    ),
    related: ['radio-calls'],
  },
  {
    id: 'engine-failure',
    title: 'Engine failure',
    keywords: ['engine failure', 'engine fails', 'engine quits', 'engine out', 'what if the engine fails', 'what happens if the engine stops', 'emergency landing', 'forced landing', 'abcde', 'glide'],
    body: L(
      'First rule: **fly the airplane.** A light trainer glides well — roughly a mile or more for every 1,000 ft of altitude. A common flow is **ABCDE**:',
      '- **A**irspeed — pitch for best glide speed',
      '- **B**est place to land — pick a field within reach, into the wind if you can',
      '- **C**hecklist — run the restart checklist (fuel selector, mixture, carb heat, magnetos, primer)',
      '- **D**eclare — tell ATC (or 121.5) and squawk 7700',
      '- **E**xecute — commit to the landing and secure the airplane per the emergency checklist',
      'Students practice this over and over with an instructor, so it becomes automatic. Always follow the POH for your airplane.',
    ),
    related: ['v-speeds'],
  },
  {
    id: 'crosswind',
    title: 'Crosswind landings',
    keywords: ['crosswind landing', 'crosswind landings', 'land in a crosswind', 'crosswind technique', 'crab', 'side slip', 'sideslip', 'wing low', 'what is a slip', 'forward slip', 'slip'],
    body: L(
      'Most pilots **crab** into the wind on final to track the centerline, then switch to a **sideslip (wing-low)** for the flare: bank into the wind with aileron and use opposite rudder to keep the nose straight down the runway. You touch down on the upwind main wheel first and add more aileron into the wind as you slow down.',
      'Every airplane has a maximum demonstrated crosswind in its POH, and Darcy’s SOP sets wind limits for students. Ask “crosswind at Danbury” for the live components on each runway.',
    ),
    related: ['traffic-pattern'],
  },
  {
    id: 'go-around',
    title: 'Go-arounds',
    keywords: ['go around', 'go-around', 'balked landing', 'abort landing', 'abort a landing', 'rejected landing'],
    body: L(
      'A go-around is a normal maneuver, not a failure. If an approach isn’t stable or the runway isn’t clear: **full power, pitch for a climb, clean up the flaps in stages per the POH**, fly the centerline (or move to the side to see traffic you’re overtaking), and tell the tower “going around”.',
      'Deciding early and flying it smoothly is what your instructor wants to see.',
    ),
    related: ['traffic-pattern'],
  },
  {
    id: 'medical',
    title: 'Getting an FAA medical',
    keywords: ['how do i get a medical', 'get a medical', 'getting a medical', 'faa medical', 'aviation medical examiner', 'ame', 'medxpress', 'medical exam', 'do i need a medical', 'pass the medical', 'color blind', 'colorblind', 'adhd'],
    body: L(
      'Most students get a **third-class medical**: fill out the form on **MedXPress**, then see an FAA **Aviation Medical Examiner (AME)** — the FAA’s locator finds one near you. You need it before your first solo, so most people get it early in training.',
      'If you have a condition you’re unsure about (medications, ADHD, color vision and so on), talk to an AME *before* you apply — some issues just take extra paperwork. Ask me “medical certificate classes” or “BasicMed” for the rules.',
    ),
    related: ['become-a-pilot'],
  },
  {
    id: 'pilot-certificates',
    title: 'Pilot certificates and ratings',
    keywords: ['pilot certificates', 'types of pilot license', 'types of pilot licenses', 'kinds of pilot license', 'certificate vs rating', 'what ratings are there', 'pilot license types', 'career path', 'career pilot', 'become an airline pilot', 'path to the airlines', 'airline pilot', 'difference between private and commercial', 'private vs commercial', 'private and commercial'],
    body: L(
      'The usual ladder for airplane pilots:',
      '- **Student pilot** — solo with your instructor’s endorsements',
      '- **Private pilot** — fly yourself and friends (no pay)',
      '- **Instrument rating** — fly in the clouds under IFR',
      '- **Commercial pilot** — get paid to fly',
      '- **Flight instructor (CFI, CFII, MEI)** — teach, and build hours',
      '- **Airline transport pilot (ATP)** — usually 1,500 hours (less with an R-ATP)',
      'A **multi-engine rating** can be added along the way. Darcy trains private, instrument, commercial and multi-engine.',
    ),
    related: ['become-a-pilot'],
  },
  {
    id: 'checkride',
    title: 'The checkride',
    keywords: ['checkride', 'check ride', 'practical test', 'dpe', 'designated pilot examiner', 'oral exam', 'acs', 'airman certification standards'],
    body: L(
      'The **checkride** (practical test) is your final exam: an **oral** portion and a **flight** portion with an FAA Designated Pilot Examiner (DPE). It’s graded to the FAA’s **Airman Certification Standards (ACS)** — the same document your instructor uses to get you ready.',
      'You need the knowledge test passed, the required hours and endorsements, and 3 hours of checkride-prep training in the previous 2 calendar months.',
    ),
    related: ['become-a-pilot'],
  },
  {
    id: 'altimeter',
    title: 'Altimeter settings',
    keywords: ['altimeter setting', 'altimeter settings', 'high to low look out below', 'kollsman', 'set the altimeter', '29 92'],
    body: L(
      'Set the altimeter to the **local altimeter setting** (from the ATIS, ATC or a nearby METAR) so it shows your altitude above sea level. Above 18,000 ft everyone uses 29.92.',
      '**“High to low, look out below”**: flying from high pressure (or warm air) into low pressure (or cold air) without resetting makes the altimeter read *higher* than your true altitude — you’re lower than you think.',
    ),
    related: ['density-altitude'],
  },
  {
    id: 'risk-management',
    title: 'IMSAFE, PAVE and personal minimums',
    keywords: ['imsafe', 'pave', 'personal minimums', 'risk management', 'go no go', 'fit to fly', 'aeronautical decision making', 'adm'],
    body: L(
      'Before every flight, check yourself with **IMSAFE**: Illness, Medication, Stress, Alcohol, Fatigue, Emotion (some say Eating).',
      'Then look at the risks with **PAVE**: **P**ilot, **A**ircraft, en**V**ironment (weather, terrain, airports) and **E**xternal pressures (“I have to get home tonight”).',
      'Many pilots write down **personal minimums** — stricter than the regs — and stick to them. Darcy’s SOP sets minimums for students and renters.',
    ),
    link: { label: 'Darcy SOP', href: '/sop' },
  },
  {
    id: 'hypoxia-co',
    title: 'Hypoxia and carbon monoxide',
    keywords: ['hypoxia', 'carbon monoxide', 'co detector', 'co poisoning', 'not enough oxygen'],
    body: L(
      '**Hypoxia** is too little oxygen reaching the brain — headache, tunnel vision, euphoria, poor judgment, often without you noticing. The oxygen rules start above 12,500 ft, but night vision can suffer from around 5,000 ft.',
      '**Carbon monoxide** can leak from the exhaust into the cabin heat. It’s odorless, so carry a CO detector. If you suspect it: heat off, fresh-air vents open, and land.',
    ),
  },
  {
    id: 'spatial-disorientation',
    title: 'Spatial disorientation and VFR into IMC',
    keywords: ['spatial disorientation', 'vfr into imc', 'inadvertent imc', 'flying into clouds', 'graveyard spiral', 'the leans', '178 seconds'],
    body: L(
      'Without a visible horizon, your inner ear can convince you you’re level while you’re actually in a descending turn — the **graveyard spiral**. VFR pilots who fly into clouds are at serious risk; a classic study found untrained pilots lost control in about **3 minutes** on average.',
      'The fix: don’t go — check the weather, keep personal minimums, and turn back early. In training you’ll practice flying by instruments (3 hours are required for the private) so you can make a careful 180° turn back to clear weather.',
    ),
    related: ['risk-management'],
  },
  {
    id: 'cessna-vs-piper',
    title: 'Cessna 172 vs Piper PA-28',
    keywords: ['cessna vs piper', 'piper vs cessna', 'high wing vs low wing', 'low wing vs high wing', 'difference between cessna and piper', '172 vs pa 28', 'pa 28 vs 172', 'which plane should i train in', 'which airplane should i learn in'],
    body: L(
      'Darcy trains in both:',
      '- **Cessna 172 (high wing):** great view of the ground, shade on hot days, easy to get in and out, and a “both tanks” fuel selector.',
      '- **Piper PA-28 (low wing):** better view up and into turns, a wide, stable landing gear, and fuel that you manage by switching between the left and right tanks.',
      'Both are forgiving, proven trainers. Many students try each and pick the one they like.',
    ),
    link: { label: 'See the fleet', href: '/fleet' },
  },
  {
    id: 'weather-briefing',
    title: 'Getting a weather briefing',
    keywords: ['weather briefing', 'official briefing', 'how do i get a briefing', '1800wxbrief', 'flight service', 'notams', 'notam', 'what is a notam', 'preflight briefing'],
    body: L(
      'For an official briefing, use **1800wxbrief.com** or call **1-800-WX-BRIEF** (Flight Service). Apps like ForeFlight and Garmin Pilot pull the same data, and aviationweather.gov has METARs, TAFs and charts.',
      'Check **NOTAMs and TFRs** (temporary flight restrictions) right before every flight — the New York area gets frequent VIP TFRs. I can show live METARs and TAFs, but I’m not a substitute for an official briefing.',
    ),
    related: ['metar', 'taf'],
  },
  {
    id: 'night-flying',
    title: 'Night flying',
    keywords: ['night flying', 'fly at night', 'flying at night', 'night flight', 'night vision', 'night illusions'],
    body: L(
      'Private pilot training includes **3 hours of night flight training** with 10 takeoffs and full-stop landings. Your eyes take about 30 minutes to fully adapt to the dark, so keep the cockpit lights dim and scan off-center to spot things.',
      'Watch for illusions (featureless terrain, sloping runways) and keep extra margins for weather and fuel. Darcy’s City Lights tour shows off night flying over Manhattan.',
    ),
    related: ['spatial-disorientation'],
  },
  {
    id: 'hudson-sfra',
    title: 'Flying the Hudson River',
    keywords: ['hudson river corridor', 'hudson corridor', 'sfra', 'special flight rules area', 'fly over manhattan', 'fly over new york', 'fly over nyc', 'flying over nyc', 'flying over manhattan', 'statue of liberty flight', 'can you fly over nyc', 'is it safe to fly over nyc'],
    body: L(
      'Darcy’s NYC tours fly the **Hudson River corridor** under the FAA’s New York Special Flight Rules Area (14 CFR Part 93, Subpart W). It has its own procedures for altitudes, speeds, lights and radio calls. Your Darcy pilot handles all of it — you get the skyline at eye level.',
    ),
    link: { label: 'NYC tours', href: '/experiences' },
  },
  {
    id: 'landing',
    title: 'How you land an airplane',
    keywords: ['how do you land', 'how to land', 'landing a plane', 'how do planes land', 'how do pilots land', 'flare', 'the flare'],
    body: L(
      'Landing is a controlled glide to the runway. On final approach you slow to the approach speed, add flaps, and aim for a spot on the runway.',
      'A few feet above the ground you level off and **flare** — gently raise the nose as the airplane slows, so the main wheels touch first — then keep it straight with the rudder and brake gently.',
      'It’s the skill students practice most (lots of touch-and-goes), and your instructor is right there until you’ve got it.',
    ),
    related: ['traffic-pattern', 'crosswind'],
  },
  {
    id: 'navigation',
    title: 'How pilots navigate (VOR, GPS, ILS)',
    keywords: ['what is a vor', 'what is vor', 'vor', 'vors', 'what is an ils', 'ils', 'gps navigation', 'how do pilots navigate', 'navigation', 'pilotage', 'dead reckoning', 'ndb', 'rnav'],
    body: L(
      'Pilots navigate several ways, and training covers all of them:',
      '- **Pilotage**: following landmarks on a chart — rivers, highways, towns, lakes.',
      '- **Dead reckoning**: working out heading and time from airspeed, wind and distance.',
      '- **VOR**: ground radio beacons; the receiver shows which radial you’re on, so you can fly to or from the station.',
      '- **GPS**: satellite navigation, now the main tool in most cockpits and tablets.',
      '- **ILS**: a precision instrument approach that guides you left-right and up-down to the runway in low clouds — part of instrument training.',
    ),
    related: ['airspace'],
  },
  {
    id: 'adsb',
    title: 'ADS-B',
    keywords: ['what is ads b', 'what is adsb', 'ads b explained', 'ads b in', 'ads b out'],
    body: L(
      '**ADS-B** (Automatic Dependent Surveillance–Broadcast): with **ADS-B Out**, your airplane broadcasts its GPS position, altitude and speed to air traffic control and other aircraft. **ADS-B In** lets you see nearby traffic and weather on a tablet or panel display.',
      'ADS-B Out has been required in most controlled airspace around busy airports since January 1, 2020. Darcy’s maintenance shop installs ADS-B equipment — ask about avionics installs.',
    ),
    link: { label: 'Maintenance', href: '/maintenance' },
  },
  {
    id: 'temperature-aloft',
    title: 'How cold it is up there',
    keywords: ['how cold is it up there', 'how cold is it up', 'cold up there', 'temperature up there', 'temperature at altitude', 'is it cold in the plane', 'heat in the plane', 'heater in the plane', 'colder up high'],
    body: L(
      'Air cools about **2°C (3.5°F) for every 1,000 ft**, so at a typical 2,500–3,000 ft cruising altitude it’s roughly 5–6°C (10°F) cooler than on the ground.',
      'The airplanes have cabin heat, so you’ll be comfortable — in winter just dress in layers.',
    ),
  },
  {
    id: 'best-time',
    title: 'The best time to fly',
    keywords: ['best time to fly', 'best time of day to fly', 'best time of day', 'best time for a flight', 'best time for my flight', 'smoothest air', 'bumpy', 'turbulence', 'is it bumpy'],
    body: L(
      '**Mornings and early evenings** usually have the smoothest air and the lightest winds. Midday sun heats the ground and stirs up bumps (thermals), especially in summer.',
      'For scenic tours, a clear day with good visibility is best — and evening for the City Lights Night Tour.',
    ),
    related: ['flight-categories'],
  },
  {
    id: 'sport-pilot',
    title: 'Sport pilot certificate',
    keywords: ['sport pilot', 'sport pilot license', 'sport pilot certificate', 'light sport', 'light sport aircraft', 'lsa', 'recreational pilot'],
    body: L(
      'A **sport pilot certificate** lets you fly light-sport aircraft with fewer requirements — traditionally a minimum of 20 hours and a U.S. driver’s license instead of an FAA medical — but with limits on the airplane, passengers and when you can fly. The FAA expanded the light-sport rules in 2025, so check the current limits.',
      'Darcy’s programs focus on the **private pilot certificate**, which has far fewer limits. Call to ask about sport pilot training.',
    ),
    related: ['pilot-certificates'],
  },
  {
    id: 'become-cfi',
    title: 'Becoming a flight instructor (CFI)',
    keywords: ['become a cfi', 'become a flight instructor', 'become an instructor', 'cfi training', 'cfi course', 'cfi rating', 'cfi certificate', 'flight instructor certificate', 'cfii', 'mei'],
    body: L(
      'To become a **CFI** (certified flight instructor) you need a **commercial pilot certificate** (or ATP) with an **instrument rating**, two FAA knowledge tests (Fundamentals of Instructing and the Flight Instructor test), spin-awareness training with a logbook endorsement, and a checkride (14 CFR 61.183). **CFII** adds instrument instruction; **MEI** adds multi-engine.',
      'Many pilots instruct to build hours toward the airlines. Darcy’s listed programs go up through commercial and multi-engine — call to ask about CFI training.',
    ),
    related: ['pilot-certificates'],
  },
  {
    id: 'first-lesson',
    title: 'Your first lesson: what to bring',
    keywords: ['first lesson', 'what to bring', 'what should i bring', 'what do i need to bring', 'what to wear', 'what should i wear', 'prepare for my first', 'before my discovery flight', 'before my first flight', 'proof of citizenship', 'tsa', 'passport', 'birth certificate', 'foreign student', 'international student', 'not a us citizen', 'not a u s citizen'],
    body: L(
      'For a Discovery Flight or your first lesson, bring a **government photo ID**, wear comfortable clothes and closed-toe shoes, and bring sunglasses and water. Arrive about 15 minutes early — your instructor handles the airplane and walks you through everything.',
      'Before you start **training toward a certificate**, TSA rules require the school to see **proof of U.S. citizenship** — usually a passport, or a birth certificate plus a photo ID. If you’re **not a U.S. citizen**, TSA has to approve your training first, so ask Darcy before you book lessons.',
    ),
    related: ['medical', 'become-a-pilot'],
  },
  {
    id: 'logbook',
    title: 'Logbooks and logging time',
    keywords: ['logbook', 'log book', 'logging time', 'log flight time', 'hobbs', 'tach time', 'hobbs vs tach'],
    body: L(
      'You log the training and experience needed for each certificate in a **pilot logbook** (paper or electronic). The **Hobbs** meter measures engine running time and is what most schools bill on; the **tach** tracks engine time for maintenance.',
      'Your instructor signs each lesson and adds endorsements (solo, cross-country, checkride) — keep it neat, it’s your record for the FAA.',
    ),
  },
];

export const FUN_FACTS: string[] = [
  'The Cessna 172 is the most-produced airplane in history — more than 44,000 have been built since it first flew in 1955.',
  'The Wright brothers’ first flight on December 17, 1903 lasted 12 seconds and covered 120 feet — shorter than a Boeing 747’s wingspan.',
  '“Mayday” comes from the French “m’aider” — “help me”.',
  'Pilots use UTC (“Zulu time”) so a weather report or flight plan means the same time everywhere.',
  'The phonetic alphabet spells “Alfa” and “Juliett” that way so non-English speakers pronounce them correctly.',
  'The Piper PA-28 family first flew in 1960, and more than 30,000 have been built.',
  'Runway numbers are the runway’s magnetic heading divided by ten — Danbury’s Runway 26 points about 260°.',
  'Airplanes are usually struck by lightning about once a year in airline service — they’re built to handle it.',
];

export const JOKES: string[] = [
  'What’s the difference between a pilot and a jet engine? The jet engine stops whining when it gets to the gate.',
  'How do you know if there’s a pilot at your party? Don’t worry — they’ll tell you.',
  'The three most useless things in aviation: runway behind you, altitude above you, and fuel in the truck.',
  'A student asked how to land without bouncing. The instructor said: “Practice — and if that fails, call it a series of touch-and-goes.”',
  'Why do pilots love Darcy’s Discovery Flight? Because it’s the one time “you have the controls” isn’t a trick question.',
];

const norm = (s: string): string =>
  ' ' +
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\bwhats\b/g, 'what is')
    .replace(/\bhows\b/g, 'how is')
    .replace(/[^a-z0-9&]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() +
  ' ';

export function matchTopics(text: string, limit = 2): { topic: Topic; score: number }[] {
  const t = norm(text);
  return TOPICS.map((topic) => {
    let score = 0;
    for (const kw of topic.keywords) {
      const k = norm(kw);
      if (t.includes(k)) score += k.trim().length + 4;
    }
    return { topic, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function topicById(id: string): Topic | undefined {
  return TOPICS.find((t) => t.id === id);
}

const PHONETIC: Record<string, string> = {
  A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett',
  K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango',
  U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
  '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Tree', '4': 'Four', '5': 'Fife', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Niner',
};

export function toPhonetic(word: string): string {
  return word
    .toUpperCase()
    .split('')
    .map((c) => PHONETIC[c])
    .filter(Boolean)
    .join(' ');
}
