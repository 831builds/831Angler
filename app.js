/* ==================== 831ANGLER INTERACTIVE WEB DEMO ==================== */
(function () {
  "use strict";

  const COMPASS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const degToCompass = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
  const fmtFt = (v) => (Math.abs(v) < 0.05 ? "0.0" : v.toFixed(1));
  const hpaToInHg = (hpa) => (hpa * 0.029529983).toFixed(2);
  const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));

  function formatHourShort(h24) {
    const h = ((h24 % 24) + 24) % 24;
    return `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? "PM" : "AM"}`;
  }
  function formatDecHour12h(dec, snapMin = 5) {
    const raw = Math.round(Math.max(0, Math.min(23.98, dec)) * 60);
    const snapped = snapMin > 1 ? Math.min(23 * 60 + 55, Math.round(raw / snapMin) * snapMin) : raw;
    const h = Math.floor(snapped / 60), m = snapped % 60;
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
  }
  function formatCompactClock(dec) {
    const tot = Math.round(Math.max(0, Math.min(23.98, dec)) * 60);
    const h = Math.floor(tot / 60), m = tot % 60;
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}${h >= 12 ? "p" : "a"}`;
  }

  /* ==================== CATALOG DATA ==================== */
  const ZONES = {
    santa_cruz:   { id: "santa_cruz",   name: "Santa Cruz & North Bay",    lat: 36.96, lon: -122.02, station: "9413450" },
    moss_landing: { id: "moss_landing", name: "Moss Landing & Sunset",     lat: 36.81, lon: -121.79, station: "9413450" },
    monterey:     { id: "monterey",     name: "Monterey & Pacific Grove",  lat: 36.61, lon: -121.89, station: "9413450" },
    davenport:    { id: "davenport",    name: "Davenport & North Coast",   lat: 37.01, lon: -122.20, station: "9413450" },
    pescadero:    { id: "pescadero",    name: "Pescadero & Bean Hollow",   lat: 37.26, lon: -122.41, station: "9414131" },
    hmb:          { id: "hmb",          name: "Half Moon Bay & Pillar Pt", lat: 37.50, lon: -122.49, station: "9414131" }
  };

  const HOME_LOCATIONS = [
    { id: "sc_harbor",      label: "Santa Cruz Harbor", zoneId: "santa_cruz",   facingDeg: 185, sheltered: true },
    { id: "capitola",       label: "Capitola / Aptos",  zoneId: "santa_cruz",   facingDeg: 205, sheltered: true },
    { id: "sunset_manresa", label: "Sunset / Manresa",  zoneId: "moss_landing", facingDeg: 245, sheltered: false },
    { id: "moss_landing",   label: "Moss Landing",      zoneId: "moss_landing", facingDeg: 265, sheltered: false },
    { id: "monterey_pg",    label: "Monterey / PG",     zoneId: "monterey",     facingDeg: 5,   sheltered: true },
    { id: "davenport",      label: "Davenport",         zoneId: "davenport",    facingDeg: 245, sheltered: false },
    { id: "pescadero",      label: "Pescadero",         zoneId: "pescadero",    facingDeg: 265, sheltered: false },
    { id: "hmb",            label: "Half Moon Bay",     zoneId: "hmb",          facingDeg: 260, sheltered: false }
  ];

  const DRIVE_ORIGINS = [
    { id: "santa_cruz",  label: "Santa Cruz",       mins: 58 },
    { id: "capitola",    label: "Capitola / Aptos", mins: 66 },
    { id: "watsonville", label: "Watsonville",      mins: 78 },
    { id: "monterey",    label: "Monterey",         mins: 100 },
    { id: "davenport",   label: "Davenport",        mins: 42 }
  ];

  const CRAB_CORRIDOR = [
    { spotId: "davenport_landing", name: "Davenport Landing",         miles: 14, zoneId: "davenport", exposed: true,  sub: "Hwy 1 North • Open Sandy Troughs" },
    { spotId: "pescadero_sb",      name: "Pescadero / Bean Hollow",   miles: 30, zoneId: "pescadero", exposed: true,  sub: "Prime Hwy 1 Dungeness Snare Beach" },
    { spotId: "hmb_state_beach",   name: "HMB State Beach",           miles: 44, zoneId: "hmb",       exposed: true,  sub: "Francis / Venice / Dunes Surf Cast" },
    { spotId: "hmb_south_jetty",   name: "HMB South Jetty (Sheltered)", miles: 47, zoneId: "hmb",     exposed: false, sub: "Protected from heavy NW groundswell" },
    { spotId: "hmb_north_jetty",   name: "HMB North Jetty (Outer)",   miles: 48, zoneId: "hmb",       exposed: true,  sub: "Outer Pillar Pt • Dungeness & Lingcod" }
  ];

  const MAP_SPOTS = [
    { id: "monterey_wharf", name: "Monterey Wharf #2 & Breakwater", label: "Monterey Wharf #2", area: "Monterey", lat: 36.6045, lng: -121.8894, zoneId: "santa_cruz", cats: ["Pier","Kayak","Crab Snares"], primary: "Pier", protected: true, rig: "Hoop nets or 4 oz snares off Wharf #2 for rock crab; kayak kelp edges east of Ricketts SMCA." },
    { id: "moss_landing_jetties", name: "Moss Landing & Sunset Beach", label: "Moss Landing Jetty", area: "Moss Landing", lat: 36.8065, lng: -121.7895, zoneId: "santa_cruz", cats: ["Surf","Pier","Kayak"], primary: "Surf", protected: false, rig: "3/4–1 oz Carolina rigs with camo sandworms for barred surfperch & stripers; halibut near channel." },
    { id: "seacliff_aptos", name: "Seacliff & Rio Del Mar Beach", label: "Seacliff Beach", area: "Aptos", lat: 36.9692, lng: -121.9114, zoneId: "santa_cruz", cats: ["Surf"], primary: "Surf", protected: true, rig: "Sheltered bay trough for barred surfperch & halibut on incoming mid-to-high tide." },
    { id: "new_brighton", name: "New Brighton State Beach", label: "New Brighton Beach", area: "Capitola / Aptos", lat: 36.9765, lng: -121.9345, zoneId: "santa_cruz", cats: ["Surf"], primary: "Surf", protected: true, rig: "3/4 oz Carolina rig with Gulp! sandworms or live mole crabs on incoming push." },
    { id: "capitola_wharf", name: "Capitola Wharf & Kelp Beds", label: "Capitola Wharf", area: "Capitola", lat: 36.9704, lng: -121.9519, zoneId: "santa_cruz", cats: ["Pier","Kayak"], primary: "Pier", protected: true, rig: "1/2 oz swimbaits along kelp edges for cabezon & halibut; squid strips & hoop nets from wharf." },
    { id: "sc_harbor", name: "Santa Cruz Harbor & Mile Buoy", label: "Santa Cruz Harbor", area: "Santa Cruz", lat: 36.9635, lng: -122.0012, zoneId: "santa_cruz", cats: ["Kayak","Pier"], primary: "Kayak", protected: false, rig: "Launch early for 25–55 ft sandy halibut drifts with live anchovy/sardine trap rigs." },
    { id: "sc_wharf", name: "Santa Cruz Municipal Wharf", label: "Santa Cruz Wharf", area: "Santa Cruz", lat: 36.9574, lng: -122.0177, zoneId: "santa_cruz", cats: ["Pier","Crab Snares"], primary: "Pier", protected: true, rig: "High-low rig with #4 hooks + squid strips for perch & jacksmelt; hoop net or 4 oz snare near pilings." },
    { id: "natural_bridges", name: "Natural Bridges / West Cliff", label: "Natural Bridges", area: "SC Westside", lat: 36.9502, lng: -122.0581, zoneId: "santa_cruz", cats: ["Surf"], primary: "Surf", protected: false, rig: "Fish strictly OUTSIDE the red Natural Bridges SMR boundary for perch & nearshore rockfish." },
    { id: "davenport_landing", name: "Davenport Landing Beach", label: "Davenport Landing", area: "Hwy 1 • 14 mi N", lat: 37.0235, lng: -122.2156, zoneId: "davenport", cats: ["Crab Snares","Surf"], primary: "Crab Snares", protected: false, rig: "10–12 ft surf rod with 6–8 oz snare packed with squid + mackerel; Carolina rigs in troughs." },
    { id: "waddell_creek", name: "Waddell Creek Beach", label: "Waddell Creek", area: "Hwy 1 • 20 mi N", lat: 37.0938, lng: -122.2794, zoneId: "davenport", cats: ["Surf","Crab Snares"], primary: "Surf", protected: false, rig: "1 oz Carolina rig with sandworms or live mole crabs; stay south of Año Nuevo SMR." },
    { id: "bean_hollow", name: "Bean Hollow State Beach", label: "Bean Hollow", area: "Hwy 1 • 28 mi N", lat: 37.2261, lng: -122.4096, zoneId: "pescadero", cats: ["Crab Snares"], primary: "Crab Snares", protected: false, rig: "Target sandy pockets between rocky shelves; soak snares 8–10 min before firm sweep-set." },
    { id: "pescadero_sb", name: "Pescadero State Beach", label: "Pescadero Beach", area: "Hwy 1 • 30 mi N", lat: 37.2662, lng: -122.4127, zoneId: "pescadero", cats: ["Crab Snares","Surf"], primary: "Crab Snares", protected: false, rig: "Classic Hwy 1 Dungeness beach: 6–8 oz weighted snare, 50 lb braid + 60 lb mono shock leader." },
    { id: "hmb_state_beach", name: "Half Moon Bay State Beach", label: "HMB State Beach", area: "Hwy 1 • 44 mi N", lat: 37.4653, lng: -122.4486, zoneId: "hmb", cats: ["Crab Snares","Surf"], primary: "Crab Snares", protected: false, rig: "Wide sandy beach (Francis/Venice/Dunes) for long-cast crab snares, surfperch & stripers." },
    { id: "hmb_south_jetty", name: "HMB South Jetty (Pillar Point)", label: "HMB South Jetty", area: "Half Moon Bay", lat: 37.4955, lng: -122.4848, zoneId: "hmb", cats: ["Crab Snares","Pier"], primary: "Crab Snares", protected: true, rig: "Sheltered harbor pocket for Dungeness & rock crab; poke-pole rocks on minus tides." },
    { id: "hmb_north_jetty", name: "HMB North Jetty (Pillar Point)", label: "HMB North Jetty", area: "Half Moon Bay", lat: 37.4998, lng: -122.4955, zoneId: "hmb", cats: ["Crab Snares","Pier"], primary: "Crab Snares", protected: false, rig: "Outer riprap for heavy snares & lingcod/cabezon swimbaits. Watch big NW sets near Mavericks." }
  ];

  const SPECIES_META = [
    { id: "CRAB",           name: "Dungeness Crab",      img: "assets/species/species_c2_crab.png",          rigTitle: "Weighted 6-Loop Crab Snare", rigParts: ["50 lb Braid","60 lb Shock Leader","6 Loops","Weighted Bait Cage"], spot: "Davenport, Pescadero & HMB Jetties • Sandy outer troughs", rigBait: "Weighted crab snare packed with fresh squid & mackerel on 50 lb braid + 60 lb mono shock leader." },
    { id: "SURFPERCH",      name: "Barred Surfperch",    img: "assets/species/species_c2_surfperch.png",     rigTitle: "Carolina Surf Rig",          rigParts: ["15 lb Mainline","3/4–1 oz Egg Sinker","Swivel + Bead","12 lb Fluoro + #6 Hook"], spot: "Seacliff, New Brighton, Sunset & HMB State Beach • 3–8 ft troughs", rigBait: "Carolina rig, 3/4–1 oz egg sinker, 12 lb fluoro leader, #6 hook with 2\" Gulp! camo sandworm or live mole crabs." },
    { id: "HALIBUT",        name: "California Halibut",  img: "assets/species/species_c2_halibut.png",       rigTitle: "3-Way Live Bait Trap Rig",   rigParts: ["30 lb Braid","3-Way Swivel","4–8 oz Dropper","Trap Hook + Live Anchovy"], spot: "Capitola, SC Mile Buoy & Moss Landing • 25–55 ft sand", rigBait: "3-way live-bait trap rig with live anchovy/sardine or 1.5 oz white swimbait bounced slowly on bottom." },
    { id: "ROCKFISH",       name: "Nearshore Rockfish",  img: "assets/species/species_c2_rockfish.png",      rigTitle: "2-Hook Shrimp Fly Hi-Lo",    rigParts: ["30–40 lb Braid","2 Dropper Loops","Shrimp Flies + Squid","4–8 oz Sinker"], spot: "Capitola kelp, West Cliff (outside SMR) & HMB Jetties • 20–85 ft", rigBait: "2-hook shrimp fly rig tipped with squid strips or 2–3 oz swimbait worked over rocky reefs." },
    { id: "LINGCOD",        name: "Lingcod",             img: "assets/species/species_c2_lingcod.png",       rigTitle: "Heavy Swimbait / Jighead",   rigParts: ["50 lb Braid","40 lb Fluoro","4–6 oz Leadhead","6\" White/Chartreuse Grub"], spot: "Davenport pinnacles, Monterey Breakwater & HMB North Jetty • 25–80 ft", rigBait: "4–6 oz heavy jighead with 6\" white/chartreuse twin-tail grub or whole squid/sanddab." },
    { id: "STRIPED_BASS",   name: "Striped Bass",        img: "assets/species/species_c2_striped_bass.jpg",  rigTitle: "Surf Minnow / Fish-Finder",  rigParts: ["30 lb Braid","20 lb Fluoro","FlashMinnow 110 / 1 oz Bucktail","Live Jacksmelt Option"], spot: "Sunset Beach, Moss Landing, Seacliff & HMB State Beach", rigBait: "Cast Lucky Craft FlashMinnow 110 / 1 oz white bucktail jig or fish live jacksmelt on a slide rig." },
    { id: "WHITE_SEABASS",  name: "White Seabass",       img: "assets/species/species_c2_white_seabass.jpg", rigTitle: "Dropper Loop w/ Live Squid", rigParts: ["50 lb Braid","30–40 lb Fluoro","5/0–6/0 Aki Hook","2 Whole Fresh Squid"], spot: "Natural Bridges (outside SMR), Four Mile & Davenport • 80–120 ft", rigBait: "Live mackerel, sardine, or 2 whole market squid pinned on a dropper loop or 2 oz white leadhead." },
    { id: "CABEZON",        name: "Cabezon",             img: "assets/species/species_c2_cabezon.jpg",       rigTitle: "Weedless Kelp-Pocket Rig",   rigParts: ["40 lb Braid","25 lb Mono","1–2 oz Sliding Sinker","2/0 Hook + Soft-Shell Crab"], spot: "Capitola kelp edges, West Cliff & HMB Jetties • 10–45 ft", rigBait: "Whole live mole crab, ghost shrimp, or fresh squid fished tight to rocky boulders." },
    { id: "MONKEYFACE_EEL", name: "Monkeyface Eel",      img: "assets/species/species_c2_monkeyface_eel.jpg",rigTitle: "Bamboo Poke-Pole Rig",       rigParts: ["10 ft Bamboo Pole","6\" Wire Leader","#2/0 Hook","Squid / Shrimp Strip"], spot: "HMB Jetties, Bean Hollow & Davenport minus-tide crevices", rigBait: "8–12 ft poke-pole with a 6\" wire leader and #2/0 hook baited with squid, shrimp, or mussel." },
    { id: "PACIFIC_BONITO", name: "Pacific Bonito",      img: "assets/species/species_c2_pacific_bonito.jpg",rigTitle: "Cast-A-Bubble + Feather",    rigParts: ["20 lb Braid","Water-Filled Bubble","4 ft Fluoro Leader","White/Chartreuse Feather"], spot: "Four Mile, Mile Buoy & Moss Landing Canyon edges • 100–200 ft", rigBait: "Troll small feathers at 5–6 kt or cast 1.5 oz chrome Kastmaster into diving bird schools." },
    { id: "BLUEFIN_TUNA",   name: "Bluefin Tuna",        img: "assets/species/species_c2_bluefin_tuna.jpg",  rigTitle: "Heavy Knife Jig / Flat-Fall",rigParts: ["80–100 lb Braid","80–130 lb Fluoro","200–300g Knife Jig","Assist Hooks"], spot: "Davenport Fingers & Monterey Canyon outer ledges • 10–22 mi out", rigBait: "Troll Nomad Madmacs or drop 200–300g knife jigs & bridled live mackerel on sonar marks." },
    { id: "KING_SALMON",    name: "King Salmon",         img: "assets/species/species_c2_king_salmon.jpg",   rigTitle: "Flasher + Anchovy Troll",    rigParts: ["30 lb Mainline","2 lb Ball / Downrigger","Green Spatterback Flasher","Barbless Anchovy Rig"], spot: "SC Mile Buoy, Soquel Hole & Mulligan Hill • 60–180 ft", rigBait: "Downrigger or 2 lb ball troll with whole anchovy in a UV teaser head behind a flasher (barbless)." }
  ];

  const LIVE_BAITS = [
    { id: "PACIFIC_MACKEREL", name: "Pacific Mackerel", img: "assets/bait/bait_mackerel.jpg",     badge: "Common",   where: "Santa Cruz Wharf outer end, Capitola Wharf & Monterey Wharf #2", catchRig: "Size #6–#8 Green Sabiki rig tipped with tiny squid bits + 1 oz torpedo sinker.", gameRig: "Nose-hook on 4/0–6/0 circle hook for White Seabass, Halibut & Lingcod.", targets: ["White Seabass","California Halibut","Lingcod"], notes: "Keep in aerated bait tank; check CDFW pier 2-rod limit." },
    { id: "ANCHOVY_SARDINE",  name: "Anchovy & Sardine",img: "assets/bait/bait_anchovy.jpg",      badge: "Common",   where: "Santa Cruz Harbor mouth, Mile Buoy kelp & Capitola Wharf", catchRig: "Small #10–#12 gold-hook Sabiki fished slowly through bait balls.", gameRig: "3-way trap rig for California Halibut or fly-lined for Bonito.", targets: ["California Halibut","Pacific Bonito","Striped Bass"], notes: "Handle with wet hands — scales shed easily." },
    { id: "JACKSMELT",        name: "Jacksmelt",        img: "assets/bait/bait_jacksmelt.jpg",    badge: "Common",   where: "Santa Cruz Wharf, Capitola Wharf & Monterey Harbor", catchRig: "Small float rig or #10 Sabiki with tiny shrimp/squid pieces near surface.", gameRig: "Fish-finder slide rig for Striped Bass & big Halibut.", targets: ["Striped Bass","California Halibut"], notes: "Hardy in a 5-gallon bucket with a battery aerator." },
    { id: "MARKET_SQUID",     name: "Market Squid",     img: "assets/bait/bait_market_squid.jpg", badge: "Seasonal", where: "Monterey Bay 60–120 ft mud/sand flats under night lights", catchRig: "Glow squid jig fished just off the bottom or under deck lights.", gameRig: "Pin 2 whole fresh squid on a 5/0 dropper loop for White Seabass & Lingcod.", targets: ["White Seabass","Lingcod","Nearshore Rockfish"], notes: "Even fresh dead squid outfishes frozen blocks 3-to-1." },
    { id: "SAND_CRAB",        name: "Sand Crabs (Mole)",img: "assets/bait/bait_sand_crab.jpg",    badge: "Common",   where: "Swash zone at Seacliff, New Brighton, Sunset & HMB State Beach", catchRig: "Scoop V-ripples in receding wave wash with a sand crab rake or bare hands.", gameRig: "Thread 1–2 soft-shell roe crabs on a #6 Carolina rig for slab Barred Surfperch.", targets: ["Barred Surfperch","Cabezon"], notes: "Keep in damp cool sand (never submerged in stagnant warm water)." },
    { id: "SHINER_PERCH",     name: "Shiner Perch",     img: "assets/bait/bait_shiner_perch.jpg", badge: "Common",   where: "Santa Cruz Harbor docks, Capitola & Monterey Wharf pilings", catchRig: "Tiny #12 Sabiki or #10 hook with shrimp/pile worm dropped next to pilings.", gameRig: "Nose-hook on a 2/0–3/0 live-bait slider for Halibut & Striped Bass.", targets: ["California Halibut","Striped Bass"], notes: "Check CDFW surfperch limits (shiner perch separate 20/day limit)." }
  ];

  /* ==================== APPLICATION STATE ==================== */
  const state = {
    tab: "home",
    locationId: "sc_harbor",
    dayIndex: 0,
    crabDayIndex: 0,
    driveOriginId: "santa_cruz",
    tideExpanded: false,
    outlookExpanded: false,
    condTab: null, // null | "swell" | "wind" | "weather" | "nws"
    headerDismissed: (localStorage.getItem("831_hide_header") === "1") || window.navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches),
    scrubHour: null,
    mapLayer: "bathy", // bathy (NOAA 3D) | ocean (Ocean Bathy) | nautical | street
    mapLayerManual: false,
    mapNotice: "",
    mapFilter: "All",
    showMpas: true,
    selectedSpotId: null,
    telemetry: null,
    regs: null,
    mpas: null,
    catchLog: loadJson("831_catch_log", []),
    crabNets: loadJson("831_crab_nets", [])
  };

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  /* ==================== MONOTONE CUBIC TIDE SPLINE ==================== */
  function buildTideSpline(tides, extrema) {
    const knots = [];
    const cleanEx = (extrema || []).filter((e) => e.dec >= 0 && e.dec <= 23.98).sort((a, b) => a.dec - b.dec);
    cleanEx.forEach((e) => {
      if (!knots.some((k) => Math.abs(k[0] - e.dec) < 0.15)) knots.push([e.dec, e.ft]);
    });
    (tides || []).forEach((pt) => {
      const near = cleanEx.some((e) => Math.abs(e.dec - pt.hour) < 0.28);
      if (!near && !knots.some((k) => Math.abs(k[0] - pt.hour) < 0.12)) knots.push([pt.hour, pt.ft]);
    });
    knots.sort((a, b) => a[0] - b[0]);
    if (knots.length < 2) return { eval: () => 2.5, slope: () => 0 };

    const n = knots.length;
    const xs = knots.map((k) => k[0]), ys = knots.map((k) => k[1]);
    const dx = [], d = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = Math.max(1e-6, xs[i + 1] - xs[i]);
      d[i] = (ys[i + 1] - ys[i]) / dx[i];
    }
    const m = new Array(n).fill(0);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else {
        const w1 = 2 * dx[i] + dx[i - 1], w2 = dx[i] + 2 * dx[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(d[i]) < 1e-9) { m[i] = 0; m[i + 1] = 0; }
      else {
        const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
        if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
      }
    }
    const seg = (x) => {
      let lo = 0, hi = n - 2;
      if (x <= xs[0]) return 0;
      if (x >= xs[hi]) return hi;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (x < xs[mid]) hi = mid - 1;
        else if (x > xs[mid + 1]) lo = mid + 1;
        else return mid;
      }
      return Math.max(0, Math.min(n - 2, lo));
    };
    return {
      eval(hr) {
        const x = Math.max(xs[0], Math.min(xs[n - 1], hr));
        const i = seg(x), h = dx[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
        return (2*t3 - 3*t2 + 1)*ys[i] + (t3 - 2*t2 + t)*h*m[i] + (-2*t3 + 3*t2)*ys[i+1] + (t3 - t2)*h*m[i+1];
      },
      slope(hr) {
        const x = Math.max(xs[0], Math.min(xs[n - 1], hr));
        const i = seg(x), h = dx[i], t = (x - xs[i]) / h, t2 = t * t;
        return ((6*t2 - 6*t)/h)*ys[i] + (3*t2 - 4*t + 1)*m[i] + ((-6*t2 + 6*t)/h)*ys[i+1] + (3*t2 - 2*t)*m[i+1];
      }
    };
  }

  /* ==================== COASTLINE EXPOSURE & SCORING ==================== */
  function angularDiff(a, b) {
    return Math.abs(((a - b) % 360 + 540) % 360 - 180);
  }
  function evaluateExposure(loc, snap) {
    const sd = angularDiff(snap.swellDir, loc.facingDeg);
    let factor = 1.0;
    if (sd > 95) factor = loc.sheltered ? 0.52 : 0.72;
    else if (sd > 40) {
      const minEdge = loc.sheltered ? 0.58 : 0.78;
      factor = minEdge + (1 - minEdge) * Math.max(0, Math.cos(((sd - 40) * Math.PI) / 110));
    }
    const effWave = Math.round(snap.waveFt * factor * 10) / 10;
    const sheltered = factor <= 0.70;
    const wd = angularDiff(snap.windDir, loc.facingDeg);
    const windAspect = wd >= 125 ? "Offshore" : wd >= 55 ? "Cross-shore" : "Onshore";
    const windSummary = windAspect === "Offshore"
      ? (snap.windKt <= 14 ? "Offshore (clean)" : "Strong offshore")
      : windAspect === "Cross-shore"
        ? (snap.windKt <= 10 ? "Light cross-shore" : "Cross-shore chop")
        : (snap.windKt <= 8 ? "Light onshore" : "Onshore chop");
    const swellSummary = sheltered
      ? `Sheltered from ${degToCompass(snap.swellDir)} (${effWave.toFixed(1)}ft eff.)`
      : factor <= 0.86 ? `Angled ${degToCompass(snap.swellDir)} swell` : `Direct ${degToCompass(snap.swellDir)} exposure`;
    let delta = 0;
    if (windAspect === "Offshore" && snap.windKt >= 1 && snap.windKt <= 14) delta += 4;
    else if (windAspect === "Onshore" && snap.windKt >= 11) delta -= 4;
    if (sheltered && snap.waveFt >= 5.5) delta += 5;
    else if (!sheltered && factor >= 0.92 && snap.waveFt >= 6.5) delta -= 4;
    return { effWave, sheltered, windAspect, windSummary, swellSummary, delta, facingDeg: loc.facingDeg };
  }

  function snareWeight(waveFt, periodSec, shelteredJetty) {
    const eff = shelteredJetty ? waveFt * 0.65 : waveFt;
    if (waveFt >= 10.0 || eff >= 8.0) return "Unsafe / Too Big";
    if (eff >= 6.5) return "8+ oz Heavy Snare";
    if (eff >= 5.0 || (eff >= 4.2 && periodSec >= 14)) return "6–8 oz Snare";
    if (eff >= 3.2) return "4–6 oz Snare";
    return "3–4 oz Snare";
  }

  function evaluatePillarPointJetties(waveFt, periodSec, swellDirDeg = 295, windKt = 8, activeAlerts = []) {
    const normDir = ((swellDirDeg % 360) + 360) % 360;
    const southShelter = normDir >= 170 && normDir <= 250 ? 0.85 : normDir >= 251 && normDir <= 279 ? 0.66 : 0.48;
    const periodWrapMult = periodSec >= 17 ? 1.35 : periodSec >= 15 ? 1.20 : periodSec >= 13 ? 1.08 : 1.0;
    const southEffFt = +(waveFt * southShelter * periodWrapMult).toFixed(1);
    const severeAlert = (activeAlerts || []).find((a) => a.isHighSeverity && /(surf|gale|storm)/i.test(a.event));

    let south;
    if (severeAlert || waveFt >= 10.0 || southEffFt >= 6.0 || (waveFt >= 8.0 && periodSec >= 15) || windKt >= 22) {
      south = {
        badge: "NO-GO", status: "NO_GO", snareWeight: "Stay Off Rocks", effectiveSwellFt: southEffFt,
        note: severeAlert
          ? `NWS ${severeAlert.event} active — dangerous harbor surge & sneaker waves on rocks.`
          : `Big ${waveFt}ft @ ${periodSec}s swell wrapping into harbor (~${southEffFt}ft eff.) — dangerous surge & sneaker waves.`
      };
    } else if (waveFt >= 6.5 || southEffFt >= 3.8 || (waveFt >= 5.5 && periodSec >= 15) || windKt >= 15) {
      south = {
        badge: "SURGE", status: "CAUTION", snareWeight: snareWeight(waveFt, periodSec, true), effectiveSwellFt: southEffFt,
        note: `Swell wrapping past breakwater (~${southEffFt}ft eff.) — fish sheltered inner harbor side only & watch sets.`
      };
    } else {
      south = {
        badge: "CALM", status: "GO", snareWeight: snareWeight(waveFt, periodSec, true), effectiveSwellFt: southEffFt,
        note: "Sheltered behind outer breakwater. Cast into sandy channel pocket for Dungeness & rock crab."
      };
    }

    let north;
    if (waveFt >= 7.5 || (waveFt >= 5.5 && periodSec >= 15) || windKt >= 20) {
      north = {
        badge: "NO-GO", status: "NO_GO", snareWeight: "Stay Off Rocks", effectiveSwellFt: waveFt,
        note: `Heavy ${waveFt}ft @ ${periodSec}s Pacific surge near Mavericks — outer riprap unsafe.`
      };
    } else if (waveFt >= 4.5 || periodSec >= 14 || windKt >= 14) {
      north = {
        badge: "SURGE", status: "CAUTION", snareWeight: snareWeight(waveFt, periodSec, false), effectiveSwellFt: waveFt,
        note: "Moderate sets hitting outer rocks — stay high on riprap and watch for sneaker waves."
      };
    } else {
      north = {
        badge: "OPEN", status: "GO", snareWeight: snareWeight(waveFt, periodSec, false), effectiveSwellFt: waveFt,
        note: "Outer riprap open for long-cast snares + lingcod swimbaits. Watch sets near Mavericks."
      };
    }
    return { south, north };
  }

  function bestTwoHourWindow(day, loc) {
    if (!day || !day.hourly || day.hourly.length < 20) return { label: "6–8 AM", reason: "Dawn calm" };
    let bestStart = 6, bestScore = -999, bestReason = "Dawn calm";
    for (let s = 5; s <= 18; s++) {
      const h0 = day.hourly[s], h1 = day.hourly[s + 1];
      const t0 = day.tides[s]?.ft ?? 2.5, t2 = day.tides[Math.min(23, s + 2)]?.ft ?? 2.5;
      const td = t2 - t0;
      const avgWind = (h0.windKt + h1.windKt) / 2;
      const avgWave = (h0.waveFt + h1.waveFt) / 2;
      const exp = evaluateExposure(loc, { waveFt: avgWave, swellDir: h0.swellDir, windKt: avgWind, windDir: h0.windDir });
      let sc = 55, tr = "Low turn";
      if (td >= 0.45) { sc += 14; tr = "Incoming"; }
      else if (td >= -0.25 && (t0 + t2) / 2 >= 3.0) { sc += 10; tr = "High turn"; }
      else if (td <= -0.45) { sc += 6; tr = "Outgoing"; }
      else sc += 4;
      sc += avgWind <= 7 ? 14 : avgWind <= 11 ? 9 : avgWind <= 15 ? 2 : -10;
      sc += exp.delta;
      sc += exp.effWave >= 1.8 && exp.effWave <= 4.8 ? 8 : exp.effWave <= 6.5 ? 2 : -10;
      if (s <= 7) sc += 7; else if (s >= 17) sc += 5;
      if (sc > bestScore) {
        bestScore = sc; bestStart = s;
        bestReason = `${tr} • ${Math.round(avgWind)}kt${exp.windAspect === "Offshore" && avgWind <= 12 ? " offshore" : ""}`;
      }
    }
    const e = bestStart + 2;
    const s12 = bestStart % 12 || 12, e12 = e % 12 || 12;
    const label = (bestStart < 12) === (e < 12) ? `${s12}–${e12} ${bestStart < 12 ? "AM" : "PM"}` : `${s12} AM–${e12} PM`;
    return { label, reason: bestReason };
  }

  function recentCatchPoints(speciesId) {
    const cutoff = Date.now() - 14 * 86400000;
    const recent = state.catchLog.filter((e) => e.speciesId === speciesId && e.ts >= cutoff);
    if (!recent.length) return null;
    const fish = recent.reduce((a, b) => a + b.count, 0);
    const skunks = recent.filter((e) => e.count <= 0).length;
    const pts = fish >= 4 ? 8 : fish >= 1 ? 5 : skunks >= 2 ? -5 : -3;
    const txt = fish > 0 ? `${fish} caught in recent trips (14d)` : `${skunks} skunk(s) in last 14 days`;
    return { label: "Your recent catches", input: txt, points: pts };
  }

  function scoreSpecies(snap, loc) {
    const month = snap.month;
    const incoming = snap.tideState === "Rising";
    const slack = snap.tideState.includes("Slack");
    const windCalm = snap.windKt <= 12;
    const swellClean = snap.waveFt <= 4.8 && snap.periodSec >= 10;
    const exp = evaluateExposure(loc, snap);
    const crabOpen = month >= 11 || month <= 6;

    return SPECIES_META.map((sp) => {
      let base = 55;
      const factors = [];
      let minScore = 20, maxScore = 96;
      const isMontereyBayNoDungie = ["santa_cruz", "moss_landing", "monterey"].includes(loc.zoneId);
      if (sp.id === "CRAB") {
        if (!crabOpen) {
          base = 30; minScore = 30; maxScore = 30;
          factors.push({ label: "Season", input: "Dungeness closed — rock crab open yr-round", points: 0 });
        } else if (isMontereyBayNoDungie) {
          base = 12; minScore = 10; maxScore = 18;
          factors.push({ label: "Location range", input: "No Dungeness fishery in Monterey Bay — head north to Pescadero / HMB (rock crab only locally)", points: 0 });
        } else {
          base = 78;
          factors.push({
            label: "Location range",
            input: loc.zoneId === "davenport"
              ? "South edge of Dungeness range — Pescadero / HMB is stronger"
              : "Prime Hwy 1 Dungeness zone (Pescadero – HMB)",
            points: loc.zoneId === "davenport" ? -12 : 0
          });
          factors.push({ label: "Tide phase", input: `${snap.tideState} ${fmtFt(snap.tideFt)} ft`, points: slack ? 14 : incoming ? 9 : 4 });
          factors.push({ label: "Swell", input: `${snap.waveFt} ft @ ${snap.periodSec}s`, points: -Math.round(Math.max(0, snap.waveFt - 5.5) * 6) });
          factors.push({ label: "Coast exposure", input: `${loc.label} • ${exp.swellSummary}`, points: exp.delta });
        }
      } else if (sp.id === "SURFPERCH") {
        base = 40;
        factors.push({ label: "Season", input: "Barred surfperch run (Nov–Mar peak)", points: [11,12,1,2,3].includes(month) ? 14 : [4,5,6].includes(month) ? 8 : 2 });
        factors.push({ label: "Tide phase", input: `${snap.tideState} ${fmtFt(snap.tideFt)} ft`, points: incoming ? 12 : slack && snap.tideFt >= 2.5 ? 8 : 4 });
        factors.push({ label: "Swell", input: `${snap.waveFt} ft @ ${snap.periodSec}s`, points: snap.waveFt >= 2.5 && snap.waveFt <= 6 ? 8 : snap.waveFt > 8 ? -4 : 2 });
        factors.push({ label: "Wind", input: `${snap.windKt} kt ${degToCompass(snap.windDir)}`, points: snap.windKt <= 10 ? 4 : snap.windKt <= 15 ? 0 : -6 });
        factors.push({ label: "Coast exposure", input: `${loc.label} • ${exp.swellSummary}`, points: exp.delta });
      } else if (sp.id === "HALIBUT") {
        base = 50;
        factors.push({ label: "Season", input: month >= 4 && month <= 10 ? "Peak inshore months (Apr–Oct)" : "Outside peak", points: month >= 4 && month <= 10 ? 18 : 0 });
        factors.push({ label: "Swell", input: `${snap.waveFt} ft @ ${snap.periodSec}s`, points: swellClean ? 14 : -8 });
        factors.push({ label: "Water temp", input: `${snap.waterF}°F`, points: snap.waterF >= 54 ? 10 : 2 });
        factors.push({ label: "Coast exposure", input: `${loc.label} • ${exp.swellSummary}`, points: exp.delta });
      } else if (sp.id === "ROCKFISH" || sp.id === "LINGCOD") {
        base = 68;
        factors.push({ label: "Wind", input: `${snap.windKt} kt ${degToCompass(snap.windDir)}`, points: windCalm ? 11 : -9 });
        factors.push({ label: "Swell", input: `${snap.waveFt} ft`, points: snap.waveFt <= 5.5 ? 8 : -10 });
        factors.push({ label: "Coast exposure", input: `${loc.label} • ${exp.swellSummary}`, points: exp.delta });
      } else if (sp.id === "MONKEYFACE_EEL") {
        base = 66;
        const lowFt = snap.nextLow?.ft ?? 1.0;
        factors.push({ label: "Next low water", input: `${fmtFt(lowFt)} ft`, points: lowFt <= 0.5 ? 20 : 6 });
        factors.push({ label: "Swell", input: `${snap.waveFt} ft`, points: snap.waveFt <= 4.8 ? 10 : -12 });
      } else if (sp.id === "KING_SALMON") {
        base = 28;
        factors.push({ label: "Season", input: "CHECK CDFW — verify annual ocean salmon proclamation", points: 0 });
      } else {
        base = 52;
        const warmSeason = month >= 7 && month <= 11;
        factors.push({ label: "Season", input: warmSeason ? "Active window" : "Off-peak season", points: warmSeason ? 20 : 0 });
        factors.push({ label: "Wind & Swell", input: `${snap.windKt} kt / ${snap.waveFt} ft`, points: windCalm && snap.waveFt <= 5.5 ? 10 : -6 });
      }
      const cf = recentCatchPoints(sp.id);
      if (cf) factors.push(cf);
      const raw = base + factors.reduce((a, b) => a + b.points, 0);
      const score = Math.max(minScore, Math.min(maxScore, raw));
      const badge = score >= 82 ? "Prime" : score >= 68 ? "Good" : score >= 52 ? "Fair" : "Slow";
      const reason = sp.id === "KING_SALMON"
        ? "CHECK CDFW — verify active salmon season"
        : sp.id === "CRAB" && !crabOpen
          ? "Dungeness closed (Rock crab open yr-round)"
          : sp.id === "CRAB" && isMontereyBayNoDungie
            ? "No Dungeness in Monterey Bay — head north to Pescadero / HMB"
            : `${snap.tideState} tide • ${snap.waveFt}ft @ ${snap.periodSec}s`;
      return { ...sp, score, badge, reason, factors };
    }).sort((a, b) => b.score - a.score);
  }

  /* ==================== LIVE NOAA CO-OPS + OPEN-METEO FETCH ==================== */
  function buildFallbackDay(dateIso, dayLabel, offset) {
    const hourly = [], tides = [], extrema = [];
    for (let h = 0; h < 24; h++) {
      const wave = +(3.4 + 0.9 * Math.sin((h + offset * 3) / 5)).toFixed(1);
      const wind = Math.round(5 + 6 * Math.max(0, Math.sin((h - 9) / 4)));
      hourly.push({ hour: h, waveFt: wave, periodSec: 12, swellDir: 298, secWaveFt: 1.2, secPeriodSec: 14, windKt: wind, windDir: h < 11 ? 35 : 295, waterF: 56.4, airF: 59, pressureHpa: 1016.2 });
      const ft = +(2.6 + 2.8 * Math.sin(((h - 2 + offset * 0.8) * 2 * Math.PI) / 12.42)).toFixed(2);
      tides.push({ hour: h, ft });
    }
    for (let i = 1; i < 23; i++) {
      if (tides[i].ft > tides[i - 1].ft && tides[i].ft >= tides[i + 1].ft) extrema.push({ dec: i + 0.2, ft: tides[i].ft, isHigh: true });
      if (tides[i].ft < tides[i - 1].ft && tides[i].ft <= tides[i + 1].ft) extrema.push({ dec: i + 0.3, ft: tides[i].ft, isHigh: false });
    }
    return { dateIso, dayLabel, hourly, tides, extrema };
  }

  function buildFallbackTelemetry() {
    const now = new Date();
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(now.getTime() + d * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const lbl = d === 0 ? "Today" : d === 1 ? "Tomorrow" : dt.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
      days.push(buildFallbackDay(iso, lbl, d));
    }
    const zones = {};
    Object.keys(ZONES).forEach((k) => { zones[k] = { days }; });
    return { isLive: false, fetchedAt: Date.now(), sourceLabel: "Offline Preview", zones };
  }

  async function fetchLiveTelemetry() {
    const now = new Date();
    const fmtDate = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const begin = fmtDate(now);
    const end = fmtDate(new Date(now.getTime() + 6 * 86400000));

    async function fetchTides(station) {
      const base = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter";
      const [hRes, hlRes] = await Promise.all([
        fetch(`${base}?begin_date=${begin}&end_date=${end}&station=${station}&product=predictions&datum=MLLW&time_zone=lst_ldt&interval=h&units=english&format=json`).then((r) => r.json()),
        fetch(`${base}?begin_date=${begin}&end_date=${end}&station=${station}&product=predictions&datum=MLLW&time_zone=lst_ldt&interval=hilo&units=english&format=json`).then((r) => r.json())
      ]);
      const byDay = {};
      (hRes.predictions || []).forEach((p) => {
        const [d, t] = p.t.split(" ");
        const hr = parseInt(t.split(":")[0], 10);
        if (!byDay[d]) byDay[d] = { tides: [], extrema: [] };
        byDay[d].tides.push({ hour: hr, ft: parseFloat(p.v) });
      });
      (hlRes.predictions || []).forEach((p) => {
        const [d, t] = p.t.split(" ");
        const [hh, mm] = t.split(":").map(Number);
        if (!byDay[d]) byDay[d] = { tides: [], extrema: [] };
        byDay[d].extrema.push({ dec: hh + mm / 60, ft: parseFloat(p.v), isHigh: p.type === "H" });
      });
      return byDay;
    }

    function isMarineAlertEvent(ev) {
      const e = String(ev || "").toLowerCase();
      return ["surf","beach","sneaker","rip current","coastal flood","small craft","gale","storm warning","hazardous seas","wind","tsunami","marine","dense fog"].some((k) => e.includes(k));
    }

    async function fetchNwsAlerts() {
      const urls = [
        "https://api.weather.gov/alerts/active?point=36.96,-122.02",
        "https://api.weather.gov/alerts/active?point=37.50,-122.49"
      ];
      const out = [];
      const seen = new Set();
      await Promise.all(urls.map(async (u) => {
        try {
          const data = await fetch(u, { headers: { Accept: "application/geo+json" } }).then((r) => r.json());
          (data.features || []).forEach((f) => {
            const p = f.properties || {};
            if (!p.event || !isMarineAlertEvent(p.event)) return;
            const key = (p.event + "|" + (p.headline || "")).toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);
            const high = /warning/i.test(p.event) || p.severity === "Extreme" || p.severity === "Severe";
            out.push({
              event: p.event,
              severity: p.severity || "Moderate",
              isHighSeverity: high,
              headline: p.headline || p.event,
              description: (p.description || "").slice(0, 600),
              areaDesc: p.areaDesc || ""
            });
          });
        } catch (_) {}
      }));
      return out.sort((a, b) => Number(b.isHighSeverity) - Number(a.isHighSeverity));
    }

    function parseNwsCwfZone(cwfText, zoneCode) {
      if (!cwfText) return null;
      const idx = cwfText.toUpperCase().indexOf(zoneCode.toUpperCase());
      if (idx < 0) return null;
      const rest = cwfText.slice(idx);
      const end = rest.indexOf("$$");
      const block = (end > 0 ? rest.slice(0, end) : rest).trim();
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 3) return null;
      const zoneName = (lines[1] || zoneCode).replace(/-+$/, "").trim();
      const issuedLabel = lines[2] || "";
      const start = lines.findIndex((l) => l.startsWith(".") && l.includes("..."));
      if (start < 0) return null;
      const periods = [];
      let curLbl = null, curTxt = [];
      for (let i = start; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith(".") && line.includes("...")) {
          if (curLbl) periods.push({ label: curLbl, summary: curTxt.join(" ").trim() });
          const sep = line.indexOf("...");
          curLbl = line.slice(1, sep).trim();
          curTxt = [line.slice(sep + 3).trim()];
        } else if (curLbl) {
          curTxt.push(line);
        }
      }
      if (curLbl) periods.push({ label: curLbl, summary: curTxt.join(" ").trim() });
      return periods.length ? { zoneCode, zoneName, issuedLabel, periods: periods.slice(0, 4) } : null;
    }

    async function fetchNwsCwfForecasts() {
      try {
        const idx = await fetch("https://api.weather.gov/products/types/CWF/locations/MTR", { headers: { Accept: "application/ld+json" } }).then((r) => r.json());
        const latestUrl = idx?.["@graph"]?.[0]?.["@id"];
        if (!latestUrl) return {};
        const prod = await fetch(latestUrl, { headers: { Accept: "application/ld+json" } }).then((r) => r.json());
        const txt = prod?.productText || "";
        const out = {};
        ["PZZ535", "PZZ545", "PZZ540"].forEach((code) => {
          const parsed = parseNwsCwfZone(txt, code);
          if (parsed) out[code] = parsed;
        });
        return out;
      } catch (_) {
        return {};
      }
    }

    async function fetchZoneMarine(z, tideMap) {
      const [mRes, wRes] = await Promise.all([
        fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${z.lat}&longitude=${z.lon}&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,secondary_swell_wave_height,secondary_swell_wave_period,secondary_swell_wave_direction,wind_wave_height,wind_wave_period,wind_wave_direction,ocean_current_velocity,ocean_current_direction,sea_surface_temperature&length_unit=imperial&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&forecast_days=7`).then((r) => r.json()),
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${z.lat}&longitude=${z.lon}&hourly=temperature_2m,apparent_temperature,dew_point_2m,relative_humidity_2m,visibility,wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure,cloud_cover,precipitation_probability&daily=sunrise,sunset&wind_speed_unit=kn&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&forecast_days=7`).then((r) => r.json())
      ]);
      const times = mRes.hourly?.time || [];
      const dayBuckets = {};
      times.forEach((isoT, i) => {
        const [d, t] = isoT.split("T");
        const hr = parseInt(t.split(":")[0], 10);
        if (!dayBuckets[d]) dayBuckets[d] = [];
        const ww = mRes.hourly.wind_wave_height?.[i];
        const wwp = mRes.hourly.wind_wave_period?.[i];
        const wwd = mRes.hourly.wind_wave_direction?.[i];
        const wg = wRes.hourly?.wind_gusts_10m?.[i];
        const cv = mRes.hourly.ocean_current_velocity?.[i];
        const visM = wRes.hourly?.visibility?.[i];
        dayBuckets[d].push({
          hour: hr,
          waveFt: +(mRes.hourly.wave_height?.[i] ?? 3.5).toFixed(1),
          swellFt: +(mRes.hourly.swell_wave_height?.[i] ?? mRes.hourly.wave_height?.[i] ?? 3.5).toFixed(1),
          periodSec: Math.round(mRes.hourly.wave_period?.[i] ?? 12),
          swellDir: Math.round(mRes.hourly.wave_direction?.[i] ?? 295),
          secWaveFt: +(mRes.hourly.secondary_swell_wave_height?.[i] ?? 1.2).toFixed(1),
          secPeriodSec: Math.round(mRes.hourly.secondary_swell_wave_period?.[i] ?? 13),
          secDir: mRes.hourly.secondary_swell_wave_direction?.[i] != null ? Math.round(mRes.hourly.secondary_swell_wave_direction[i]) : null,
          windWaveFt: ww != null ? +ww.toFixed(1) : null,
          windWavePeriodSec: wwp != null ? Math.round(wwp) : null,
          windWaveDir: wwd != null ? Math.round(wwd) : null,
          currentKt: cv != null ? +(cv * 0.539957).toFixed(1) : null,
          currentDir: mRes.hourly.ocean_current_direction?.[i] != null ? Math.round(mRes.hourly.ocean_current_direction[i]) : null,
          waterF: +(mRes.hourly.sea_surface_temperature?.[i] ?? 56.5).toFixed(1),
          airF: Math.round(wRes.hourly?.temperature_2m?.[i] ?? 58),
          apparentF: wRes.hourly?.apparent_temperature?.[i] != null ? Math.round(wRes.hourly.apparent_temperature[i]) : null,
          dewPointF: wRes.hourly?.dew_point_2m?.[i] != null ? Math.round(wRes.hourly.dew_point_2m[i]) : null,
          humidityPct: wRes.hourly?.relative_humidity_2m?.[i] != null ? Math.round(wRes.hourly.relative_humidity_2m[i]) : null,
          visibilityMi: visM != null ? +(visM / 1609.344).toFixed(1) : null,
          windKt: Math.round(wRes.hourly?.wind_speed_10m?.[i] ?? 7),
          windGustKt: wg != null ? Math.round(wg) : null,
          windDir: Math.round(wRes.hourly?.wind_direction_10m?.[i] ?? 295),
          pressureHpa: wRes.hourly?.surface_pressure?.[i] ?? 1016.0,
          cloudCoverPct: wRes.hourly?.cloud_cover?.[i] ?? null,
          precipProbPct: wRes.hourly?.precipitation_probability?.[i] ?? null
        });
      });

      const sunByDate = {};
      (wRes.daily?.time || []).forEach((dIso, i) => {
        sunByDate[dIso] = {
          sunrise: wRes.daily?.sunrise?.[i] || null,
          sunset: wRes.daily?.sunset?.[i] || null
        };
      });

      const days = Object.keys(dayBuckets).sort().slice(0, 7).map((iso, idx) => {
        const dt = new Date(iso + "T12:00:00");
        const lbl = idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : dt.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
        const td = tideMap[iso] || buildFallbackDay(iso, lbl, idx);
        return {
          dateIso: iso, dayLabel: lbl, hourly: dayBuckets[iso], tides: td.tides, extrema: td.extrema,
          sunriseIso: sunByDate[iso]?.sunrise || null,
          sunsetIso: sunByDate[iso]?.sunset || null
        };
      });
      return { days };
    }

    try {
      const [tSc, tHmb, alerts, cwf] = await Promise.all([fetchTides("9413450"), fetchTides("9414131"), fetchNwsAlerts(), fetchNwsCwfForecasts()]);
      const [zSc, zMoss, zMtry, zDav, zPes, zHmb] = await Promise.all([
        fetchZoneMarine(ZONES.santa_cruz, tSc),
        fetchZoneMarine(ZONES.moss_landing, tSc),
        fetchZoneMarine(ZONES.monterey, tSc),
        fetchZoneMarine(ZONES.davenport, tSc),
        fetchZoneMarine(ZONES.pescadero, tHmb),
        fetchZoneMarine(ZONES.hmb, tHmb)
      ]);
      return {
        isLive: true,
        fetchedAt: Date.now(),
        sourceLabel: "Live NOAA Tides + Weather",
        alerts,
        cwf,
        zones: { santa_cruz: zSc, moss_landing: zMoss, monterey: zMtry, davenport: zDav, pescadero: zPes, hmb: zHmb }
      };
    } catch (err) {
      console.warn("Live fetch fallback:", err);
      return buildFallbackTelemetry();
    }
  }

  function getSnapshot(zoneId, dayIndex) {
    const tel = state.telemetry || buildFallbackTelemetry();
    const z = tel.zones[zoneId] || tel.zones.santa_cruz;
    const safeDay = Math.max(0, Math.min(z.days.length - 1, dayIndex));
    const day = z.days[safeDay];
    const isForecast = safeDay > 0;
    const nowHr = isForecast ? 8 : new Date().getHours();
    const cur = day.hourly[nowHr] || day.hourly[0];
    const spline = buildTideSpline(day.tides, day.extrema);
    const tideFt = spline.eval(nowHr);
    const slope = spline.slope(nowHr);
    const tideState = slope > 0.12 ? "Rising" : slope < -0.12 ? "Falling" : tideFt >= 2.8 ? "Slack High" : "Slack Low";

    const highs = (day.extrema || []).filter((e) => e.isHigh);
    const lows = (day.extrema || []).filter((e) => !e.isHigh);
    const nextHigh = highs.find((e) => e.dec >= nowHr) || highs[0] || { dec: 8, ft: 5.2, isHigh: true };
    const nextLow = lows.find((e) => e.dec >= nowHr) || lows[0] || { dec: 15, ft: 0.4, isHigh: false };

    const priorP = day.hourly[Math.max(0, nowHr - 3)]?.pressureHpa ?? cur.pressureHpa;
    const pDelta = cur.pressureHpa - priorP;
    const pressureTrend = pDelta >= 0.8 ? "↑ Rising" : pDelta <= -0.8 ? "↓ Falling" : "→ Steady";
    const activeAlerts = !isForecast ? (tel.alerts || []) : [];
    const hasSevereAlert = activeAlerts.some((a) => a.isHighSeverity && /(surf|gale|storm)/i.test(a.event));
    const steepChopDanger = cur.windWaveFt != null && cur.windWaveFt >= 4.5 && (cur.windWavePeriodSec ?? 10) <= 7;
    const steepChopCaution = cur.windWaveFt != null && cur.windWaveFt >= 3.0 && (cur.windWavePeriodSec ?? 10) <= 7;
    const goStatus =
      hasSevereAlert || cur.waveFt >= 8.0 || cur.windKt >= 20 || (cur.windGustKt ?? 0) >= 26 || steepChopDanger
        ? "NO-GO"
        : activeAlerts.length || cur.waveFt >= 5.5 || cur.windKt >= 14 || (cur.windGustKt ?? 0) >= 20 || steepChopCaution
          ? "CAUTION"
          : "GO";
    const month = parseInt((day.dateIso || "2026-12-01").split("-")[1], 10) || 12;

    const tideRate = +(slope).toFixed(1);
    const tideFts = (day.tides || []).map((t) => t.ft);
    const tideSwingFt = tideFts.length ? +(Math.max(...tideFts) - Math.min(...tideFts)).toFixed(1) : 0;
    const tidePushLabel = Math.abs(tideRate) < 0.15
      ? "Slack turn"
      : tideRate >= 0.9 ? `+${tideRate.toFixed(1)} ft/hr • Strong In`
      : tideRate > 0 ? `+${tideRate.toFixed(1)} ft/hr • Rising`
      : tideRate <= -0.9 ? `${tideRate.toFixed(1)} ft/hr • Fast Out`
      : `${tideRate.toFixed(1)} ft/hr • Falling`;

    const refWaterF = safeDay > 0
      ? z.days[safeDay - 1]?.hourly?.[nowHr]?.waterF
      : day.hourly[Math.max(0, nowHr - 6)]?.waterF;
    const waterTrendF = refWaterF != null ? +(cur.waterF - refWaterF).toFixed(1) : null;

    const nwsZone = ["santa_cruz", "moss_landing", "monterey"].includes(zoneId) ? "PZZ535" : zoneId === "hmb" ? "PZZ540" : "PZZ545";
    return {
      zoneId, dayIndex: safeDay, day, days: z.days, isForecast, nowHr, month,
      waveFt: cur.waveFt, swellFt: cur.swellFt ?? cur.waveFt, periodSec: cur.periodSec, swellDir: cur.swellDir,
      secWaveFt: cur.secWaveFt, secPeriodSec: cur.secPeriodSec, secDir: cur.secDir ?? null,
      windWaveFt: cur.windWaveFt ?? null, windWavePeriodSec: cur.windWavePeriodSec ?? null, windWaveDir: cur.windWaveDir ?? null,
      currentKt: cur.currentKt ?? null, currentDir: cur.currentDir ?? null,
      windKt: cur.windKt, windGustKt: cur.windGustKt ?? null, windMph: Math.round(cur.windKt * 1.15), windDir: cur.windDir,
      waterF: cur.waterF, waterTrendF, airF: cur.airF, apparentF: cur.apparentF ?? null, dewPointF: cur.dewPointF ?? null,
      humidityPct: cur.humidityPct ?? null, visibilityMi: cur.visibilityMi ?? null,
      pressureHpa: cur.pressureHpa, pressureTrend,
      cloudCoverPct: cur.cloudCoverPct ?? null, precipProbPct: cur.precipProbPct ?? null,
      tideFt, tideState, tideRate, tidePushLabel, tideSwingFt, nextHigh, nextLow, goStatus, spline, activeAlerts,
      nwsCwf: (tel.cwf || {})[nwsZone] || null
    };
  }

  /* ==================== RENDER: HOME TAB ==================== */
  function renderHome(container) {
    const loc = HOME_LOCATIONS.find((l) => l.id === state.locationId) || HOME_LOCATIONS[0];
    const snap = getSnapshot(loc.zoneId, state.dayIndex);
    const exp = evaluateExposure(loc, snap);
    const scored = scoreSpecies(snap, loc);
    const goCls = snap.goStatus === "GO" ? "go" : snap.goStatus === "CAUTION" ? "caution" : "nogo";
    const tel = state.telemetry || buildFallbackTelemetry();
    const timeStr = new Date(tel.fetchedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const hmbSnap = getSnapshot("hmb", state.dayIndex);
    const crabOpen = snap.month >= 11 || snap.month <= 6;

    container.innerHTML = `
      <div class="tab-pane">
        <!-- HEADER -->
        <div class="row-between">
          <div>
            <div class="row-wrap" style="gap:7px;">
              <span style="font-size:21px;font-weight:900;color:var(--navy);">831Angler • Coast</span>
              <span class="pill ${goCls}" style="cursor:default;">${snap.goStatus}</span>
            </div>
            <div style="margin-top:6px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
              <span class="pill soft-ocean" style="cursor:default;font-size:10.5px;">
                <span style="width:7px;height:7px;border-radius:50%;background:${tel.isLive ? "#24a87c" : "#d97706"};display:inline-block;"></span>
                ${tel.isLive ? "LIVE" : "PREVIEW"} • ${timeStr}
              </span>
              <a class="donate-coffee-pill" href="https://ko-fi.com/831builds" target="_blank" rel="noopener" title="Support 831Angler on Ko-fi">
                <svg class="coffee-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <path class="steam s1" d="M7 8.8C7 7 8.4 6.6 8.4 4.8C8.4 3.5 7.5 2.6 7.5 2.6" />
                  <path class="steam s2" d="M10.5 8.8C10.5 7 11.9 6.6 11.9 4.8C11.9 3.5 11 2.6 11 2.6" />
                  <path class="steam s3" d="M14 8.8C14 7 15.4 6.6 15.4 4.8C15.4 3.5 14.5 2.6 14.5 2.6" />
                  <path class="mug-body" d="M4.5 10.5h11.5v5.6a4.1 4.1 0 0 1-4.1 4.1H8.6a4.1 4.1 0 0 1-4.1-4.1v-5.6z" />
                  <path class="mug-handle" d="M16 11.8h1.8a2.3 2.3 0 0 1 0 4.6H16" />
                  <line class="mug-saucer" x1="3.5" y1="21.8" x2="17" y2="21.8" />
                </svg>
                <span>Donate</span>
              </a>
            </div>
          </div>
          <button id="btn-refresh" class="pill" title="Refresh live NOAA & Weather" style="padding:8px 11px;">↻ Refresh</button>
        </div>

        <!-- ACTIVE NWS MARINE ALERT BANNER (PASS 9) -->
        ${snap.activeAlerts.length ? (() => {
          const al = snap.activeAlerts[0];
          const bg = al.isHighSeverity ? "var(--coral-soft)" : "var(--amber-soft)";
          const bd = al.isHighSeverity ? "var(--coral-border)" : "var(--amber-border)";
          const col = al.isHighSeverity ? "var(--coral)" : "#b45309";
          return `
            <div id="btn-nws-alert" style="background:${bg};border:1px solid ${bd};border-radius:13px;padding:9px 12px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="min-width:0;">
                <div style="font-size:10.5px;font-weight:900;color:${col};">⚠️ NWS ${esc(al.event.toUpperCase())}${snap.activeAlerts.length > 1 ? ` (+${snap.activeAlerts.length - 1})` : ""}</div>
                <div style="font-size:11px;font-weight:700;color:var(--navy);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">${esc(al.headline)}</div>
              </div>
              <span style="font-size:10.5px;font-weight:900;color:${col};flex-shrink:0;">Details →</span>
            </div>`;
        })() : ""}

        <!-- LOCATION SWITCHER -->
        <div class="h-scroll">
          ${HOME_LOCATIONS.map((l) => `
            <button class="pill ${l.id === loc.id ? "active" : ""}" data-loc="${l.id}">${esc(l.label)}</button>
          `).join("")}
        </div>

        <!-- 7-DAY CHIPS -->
        <div>
          <div class="row-between" style="margin-bottom:6px;">
            <span style="font-size:13.5px;font-weight:900;">7-Day Forecast</span>
            <span style="font-size:10.5px;font-weight:700;color:var(--ocean);">Tap a day</span>
          </div>
          <div class="h-scroll">
            ${snap.days.map((d, idx) => {
              const maxW = Math.max(...d.hourly.map((x) => x.waveFt));
              const maxK = Math.max(...d.hourly.map((x) => x.windKt));
              return `
                <button class="day-chip ${idx === snap.dayIndex ? "active" : ""}" data-day="${idx}">
                  <div class="d-lbl">${esc(d.dayLabel)}</div>
                  <div class="d-sub">${Math.round(maxW)}ft • ${maxK}kt</div>
                </button>`;
            }).join("")}
          </div>
        </div>

        <!-- TIDE & SWELL CARD -->
        <div class="card">
          <div class="row-between">
            <div>
              <div style="font-size:17px;font-weight:900;">Tide & Swell</div>
              <div style="font-size:11.5px;color:var(--slate);font-weight:600;">${esc(loc.label)} • ${snap.isForecast ? esc(snap.day.dayLabel) + " Forecast" : esc(tel.sourceLabel)}</div>
            </div>
            <span class="pill soft-ocean" style="cursor:default;">${snap.tideState} (${fmtFt(snap.tideFt)} ft)</span>
          </div>

          <div class="metric-grid">
            <div class="metric-tile interactive ${state.condTab === "swell" ? "active" : ""}" data-cond-tile="swell" title="Tap for full Swell forecast & sea state">
              <div class="m-head"><span class="m-k">🌊 Swell</span><span class="m-chev">${state.condTab === "swell" ? "▴" : "▾"}</span></div>
              <div class="m-v">${snap.waveFt} ft</div>
              <div class="m-s">@ ${snap.periodSec}s ${degToCompass(snap.swellDir)}</div>
              <div class="m-t">${snap.windWaveFt != null && snap.windWaveFt >= 1.0 ? `Chop ${snap.windWaveFt}ft @ ${snap.windWavePeriodSec || 6}s` : `2nd: ${snap.secWaveFt}ft @ ${snap.secPeriodSec}s`}</div>
            </div>
            <div class="metric-tile interactive ${state.condTab === "wind" ? "active" : ""}" data-cond-tile="wind" title="Tap for Wind ramp, Drift & Bar Check">
              <div class="m-head"><span class="m-k">💨 Wind</span><span class="m-chev">${state.condTab === "wind" ? "▴" : "▾"}</span></div>
              <div class="m-v">${snap.windKt} kt</div>
              <div class="m-s">${snap.windGustKt != null && snap.windGustKt > snap.windKt + 2 ? `G ${snap.windGustKt} kt ${degToCompass(snap.windDir)}` : `${snap.windMph} mph ${degToCompass(snap.windDir)}`}</div>
              <div class="m-t">${exp.windSummary}</div>
            </div>
            <div class="metric-tile interactive ${state.condTab === "weather" ? "active" : ""}" data-cond-tile="weather" title="Tap for Fog, Visibility & Barometer bite note">
              <div class="m-head"><span class="m-k">🌡️ Water</span><span class="m-chev">${state.condTab === "weather" ? "▴" : "▾"}</span></div>
              <div class="m-v">${snap.waterF}°F</div>
              <div class="m-s">Air ${snap.airF}°F</div>
              <div class="m-t">${snap.waterTrendF != null && Math.abs(snap.waterTrendF) >= 0.4 ? `${snap.waterTrendF > 0 ? "↑ +" : "↓ "}${snap.waterTrendF.toFixed(1)}°F trend` : snap.precipProbPct != null && snap.precipProbPct >= 25 ? `Rain ${snap.precipProbPct}%` : snap.cloudCoverPct != null ? (snap.cloudCoverPct >= 75 ? "Fog / Overcast" : snap.cloudCoverPct >= 35 ? "Partly Cloudy" : "Clear Skies") : "Coastal SST"}</div>
            </div>
          </div>

          <!-- COMBINED EXPOSURE + BAROMETER STRIP -->
          <div class="strip-split">
            <div class="mini-strip ${exp.sheltered ? "sheltered" : ""}">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(exp.swellSummary)}</span>
            </div>
            <div class="mini-strip">
              <span>${hpaToInHg(snap.pressureHpa)}"</span>
              <span style="color:${snap.pressureTrend.includes("Rising") ? "var(--seafoam)" : snap.pressureTrend.includes("Falling") ? "var(--coral)" : "var(--slate)"};">${snap.pressureTrend}</span>
            </div>
          </div>

          <!-- EXPANDABLE ADVANCED CONDITIONS DRAWER (PASS 10) -->
          <button type="button" id="btn-adv-toggle" class="adv-toggle-bar ${state.condTab ? "open" : ""}">
            <span>${state.condTab ? `Advanced Conditions (${{ swell: "Swell", wind: "Wind", weather: "Weather", nws: "NWS VHF" }[state.condTab]})` : "More Conditions • Swell, Wind, Fog & NWS"}</span>
            <span>${state.condTab ? "Hide ▴" : "Expand ▾"}</span>
          </button>

          ${state.condTab ? (() => {
            const hrs = [6, 9, 12, 15, 18, 21].map((h) => snap.day.hourly[h]).filter(Boolean);
            let body = "";
            if (state.condTab === "swell") {
              const ratio = snap.periodSec / Math.max(0.5, snap.waveFt);
              const comfort = snap.waveFt <= 1.2 ? ["Glassy / Flat", "soft-green"] : ratio >= 2.2 ? ["Clean Rolling", "soft-green"] : ratio >= 1.5 ? ["Moderate Seas", "soft-amber"] : ["Steep / Choppy", "soft-coral"];
              const maxSet = (snap.waveFt * 1.5).toFixed(1);
              const secDirStr = snap.secDir != null ? ` ${degToCompass(snap.secDir)}` : "";
              const chopStr = snap.windWaveFt != null && snap.windWaveFt >= 0.4
                ? `${snap.windWaveFt}ft @ ${snap.windWavePeriodSec || 5}s${snap.windWaveDir != null ? " " + degToCompass(snap.windWaveDir) : ""}`
                : "Clean / Minimal";
              body = `
                <div class="row-between"><strong style="font-size:12px;">Sea State & Swell Breakdown</strong><span class="pill ${comfort[1]}" style="padding:2px 7px;font-size:9.5px;">${comfort[0]}</span></div>
                <div class="adv-row"><span class="k">Primary Swell</span><span class="v">${snap.swellFt} ft @ ${snap.periodSec}s ${degToCompass(snap.swellDir)} (${snap.swellDir}°)</span></div>
                <div class="adv-row"><span class="k">Secondary Swell</span><span class="v">${snap.secWaveFt} ft @ ${snap.secPeriodSec}s${secDirStr}</span></div>
                <div class="adv-row"><span class="k">Local Wind Chop</span><span class="v">${chopStr}</span></div>
                <div class="adv-row"><span class="k">Occasional Max Set</span><span class="v">Up to ~${maxSet} ft (1.5× sneaker sets)</span></div>
                <div style="font-size:10px;font-weight:900;color:var(--slate);margin-top:2px;">Hourly Swell Forecast</div>
                <div class="h-scroll" style="padding-bottom:2px;">
                  ${hrs.map((pt) => `
                    <div style="flex-shrink:0;min-width:66px;text-align:center;background:#fff;border:1px solid var(--border);border-radius:10px;padding:6px 7px;">
                      <div style="font-size:10px;font-weight:900;color:var(--navy);">${formatHourShort(pt.hour)}</div>
                      <div style="font-size:11px;font-weight:900;color:var(--ocean);margin-top:2px;">${pt.waveFt}ft</div>
                      <div style="font-size:9px;font-weight:700;color:var(--slate);">${pt.periodSec}s ${degToCompass(pt.swellDir)}</div>
                    </div>`).join("")}
                </div>`;
            } else if (state.condTab === "wind") {
              const strongEbb = snap.tideRate <= -0.8;
              const onshore = exp.windAspect === "Onshore";
              const bar = strongEbb && onshore && snap.windKt >= 10 ? ["Wind vs Ebb — Steep Bar", "soft-coral"]
                : strongEbb && snap.windKt >= 14 ? ["Strong Ebb + Wind", "soft-amber"] : ["Clean Bar Flow", "soft-green"];
              const driftStr = snap.currentKt != null
                ? `${snap.currentKt} kt${snap.currentDir != null ? " toward " + degToCompass(snap.currentDir) : ""}`
                : "Light coastal drift";
              body = `
                <div class="row-between"><strong style="font-size:12px;">Wind, Drift & Bar Check</strong><span class="pill ${bar[1]}" style="padding:2px 7px;font-size:9.5px;">${bar[0]}</span></div>
                <div class="adv-row"><span class="k">Wind & Gusts</span><span class="v">${snap.windKt} kt (${snap.windMph} mph) ${degToCompass(snap.windDir)}${snap.windGustKt ? ` • G ${snap.windGustKt} kt` : ""}</span></div>
                <div class="adv-row"><span class="k">Beach Aspect</span><span class="v">${esc(exp.windSummary)} (${exp.windAspect})</span></div>
                <div class="adv-row"><span class="k">Surface Drift</span><span class="v">${driftStr}</span></div>
                <div style="font-size:10px;font-weight:900;color:var(--slate);margin-top:2px;">Hourly Wind & Gust Ramp</div>
                <div class="h-scroll" style="padding-bottom:2px;">
                  ${hrs.map((pt) => {
                    const hi = pt.windKt >= 16 || (pt.windGustKt ?? 0) >= 22;
                    const mod = pt.windKt >= 11 || (pt.windGustKt ?? 0) >= 16;
                    const bg = hi ? "var(--coral-soft)" : mod ? "var(--amber-soft)" : "#fff";
                    const bd = hi ? "var(--coral-border)" : mod ? "var(--amber-border)" : "var(--border)";
                    const col = hi ? "var(--coral)" : mod ? "#b45309" : "var(--seafoam)";
                    const gStr = pt.windGustKt != null && pt.windGustKt > pt.windKt + 2 ? ` G${pt.windGustKt}` : "";
                    return `
                      <div style="flex-shrink:0;min-width:66px;text-align:center;background:${bg};border:1px solid ${bd};border-radius:10px;padding:6px 7px;">
                        <div style="font-size:10px;font-weight:900;color:var(--navy);">${formatHourShort(pt.hour)}</div>
                        <div style="font-size:10px;font-weight:900;color:${col};margin-top:2px;">${pt.windKt}kt${gStr}</div>
                        <div style="font-size:9px;font-weight:700;color:var(--slate);">${degToCompass(pt.windDir)}</div>
                      </div>`;
                  }).join("")}
                </div>`;
            } else if (state.condTab === "weather") {
              const visStr = snap.visibilityMi != null ? (snap.visibilityMi >= 10 ? "10+ mi (Clear)" : `${snap.visibilityMi} mi`) : "Clear";
              const spread = snap.dewPointF != null ? snap.airF - snap.dewPointF : null;
              const fogLbl = snap.visibilityMi != null && snap.visibilityMi < 1.5 ? "Dense Marine Fog"
                : snap.visibilityMi != null && snap.visibilityMi < 4.0 ? "Patchy Fog"
                : spread != null && spread <= 3 ? `High Fog Risk (${spread}°F spread)`
                : spread != null && spread <= 6 ? "Moderate Marine Layer" : "Low Fog Risk";
              const sky = [
                snap.cloudCoverPct != null ? `Cloud ${snap.cloudCoverPct}%` : null,
                snap.precipProbPct != null ? `Rain ${snap.precipProbPct}%` : null,
                snap.humidityPct != null ? `Humidity ${snap.humidityPct}%` : null
              ].filter(Boolean).join(" • ") || "Clear coastal skies";
              const baroNote = snap.pressureTrend.includes("Falling")
                ? "Falling pressure — classic pre-front feeding window"
                : snap.pressureTrend.includes("Rising")
                  ? "Rising pressure — post-front, fish slower & tighter to bottom"
                  : "Steady barometer — consistent, predictable bite";
              body = `
                <strong style="font-size:12px;">Weather, Marine Fog & Barometer</strong>
                <div class="adv-row"><span class="k">Air / Feels Like</span><span class="v">${snap.airF}°F (Feels like ${snap.apparentF ?? snap.airF}°F)</span></div>
                <div class="adv-row"><span class="k">Visibility & Fog</span><span class="v">${visStr} • ${fogLbl}</span></div>
                <div class="adv-row"><span class="k">Sky & Rain</span><span class="v">${sky}</span></div>
                <div class="adv-row"><span class="k">Barometer Bite</span><span class="v">${baroNote}</span></div>`;
            } else {
              const cwf = snap.nwsCwf;
              body = `
                <strong style="font-size:11.5px;">${cwf ? `NOAA VHF • ${esc(cwf.zoneCode)} (${esc(cwf.zoneName)})` : "Official NWS Coastal Waters Forecast"}</strong>
                ${cwf && cwf.periods.length ? cwf.periods.slice(0, 3).map((p) => `
                  <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:8px 9px;">
                    <div style="font-size:10px;font-weight:900;color:var(--ocean);">${esc(p.label)}</div>
                    <div style="font-size:11px;line-height:1.45;color:var(--navy);margin-top:2px;">${esc(p.summary)}</div>
                  </div>`).join("") : `<div style="font-size:11px;color:var(--slate);">Tap Refresh to load the live official NOAA KMTR Coastal Waters Forecast.</div>`}`;
            }
            return `
              <div class="adv-drawer">
                <div class="adv-tabs">
                  ${[["swell","Swell"],["wind","Wind"],["weather","Weather"],["nws","NWS VHF"]].map(([id, lbl]) => `
                    <button type="button" class="adv-tab ${state.condTab === id ? "active" : ""}" data-adv-tab="${id}">${lbl}</button>
                  `).join("")}
                </div>
                ${body}
              </div>`;
          })() : ""}

          <!-- SMOOTH SCRUBBABLE TIDE CHART -->
          <div class="tide-box">
            <div id="tide-header-bar"></div>
            <div class="tide-canvas-wrap ${state.tideExpanded ? "expanded" : ""}" id="tide-canvas-wrap">
              <canvas id="tide-canvas"></canvas>
            </div>
          </div>

          <div class="row-between" style="margin-top:9px;padding:0 4px;font-size:11.5px;font-weight:800;">
            <span>Next High: ${formatDecHour12h(snap.nextHigh.dec, 1)} (${fmtFt(snap.nextHigh.ft)}ft)</span>
            <span>Next Low: ${formatDecHour12h(snap.nextLow.dec, 1)} (${fmtFt(snap.nextLow.ft)}ft)</span>
          </div>
          <div class="row-between" style="margin-top:4px;padding:0 4px;font-size:10.5px;font-weight:700;color:var(--slate);">
            <span style="color:var(--ocean);">Flow: ${snap.tidePushLabel}</span>
            <span>Daily Swing: ${snap.tideSwingFt.toFixed(1)} ft</span>
          </div>
        </div>

        <!-- TODAY'S TARGET FISH -->
        <div>
          <div class="row-between" style="margin-bottom:8px;">
            <div>
              <div style="font-size:17px;font-weight:900;">${snap.isForecast ? esc(snap.day.dayLabel) + " • Target Fish" : "Today's Target Fish"}</div>
              <div style="font-size:11px;color:var(--slate);font-weight:600;">Conditions Score • Rules up to date as of ${state.regs?.publishedOn || "2026-12-02"}</div>
            </div>
            <div class="scroll-nav-group">
              <span style="font-size:10.5px;font-weight:800;color:var(--ocean);margin-right:2px;">Tap for rig</span>
              <button type="button" class="scroll-arrow-btn" data-scroll-target="species-scroll" data-scroll-dir="-1" aria-label="Scroll fish left">‹</button>
              <button type="button" class="scroll-arrow-btn" data-scroll-target="species-scroll" data-scroll-dir="1" aria-label="Scroll fish right">›</button>
            </div>
          </div>
          <div class="h-scroll drag-scroll" id="species-scroll">
            ${scored.map((sp) => {
              const barColor = sp.score >= 82 ? "var(--coral)" : sp.score >= 68 ? "var(--seafoam-bright)" : sp.score >= 52 ? "var(--amber)" : "var(--slate)";
              const pillCls = sp.score >= 82 ? "soft-coral" : sp.score >= 68 ? "soft-green" : sp.score >= 52 ? "soft-amber" : "soft-ocean";
              return `
                <div class="species-card" data-species="${sp.id}">
                  <div>
                    <img class="species-thumb" src="${sp.img}" alt="${esc(sp.name)}" loading="lazy" />
                    <div style="font-size:13px;font-weight:900;margin-top:7px;">${esc(sp.name)}</div>
                    <div style="font-size:10.5px;color:var(--slate);margin-top:2px;line-height:1.3;">${esc(sp.reason)}</div>
                  </div>
                  <div style="margin-top:8px;">
                    <div class="row-between">
                      <span class="pill ${pillCls}" style="padding:3px 7px;font-size:9.5px;">${sp.badge}</span>
                      <span style="font-size:12.5px;font-weight:900;">${sp.score}<span style="font-size:8.5px;color:var(--slate);">/100</span></span>
                    </div>
                    <div class="score-bar-bg"><div class="score-bar-fill" style="width:${sp.score}%;background:${barColor};"></div></div>
                  </div>
                </div>`;
            }).join("")}
          </div>
        </div>

        <!-- LIVE BAIT GUIDE -->
        <div class="card">
          <div class="row-between" style="margin-bottom:10px;">
            <div>
              <div style="font-size:16px;font-weight:900;">Live Bait Guide</div>
              <div style="font-size:11px;color:var(--slate);font-weight:600;">Tap any photo to zoom full-screen • Tap card for rig</div>
            </div>
            <div class="scroll-nav-group">
              <button type="button" class="scroll-arrow-btn" data-scroll-target="bait-scroll" data-scroll-dir="-1" aria-label="Scroll live bait left">‹</button>
              <button type="button" class="scroll-arrow-btn" data-scroll-target="bait-scroll" data-scroll-dir="1" aria-label="Scroll live bait right">›</button>
            </div>
          </div>
          <div class="h-scroll drag-scroll" id="bait-scroll">
            ${LIVE_BAITS.map((b) => `
              <div class="bait-card" data-bait="${b.id}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="bait-thumb-wrap" data-zoom-bait="${b.id}" title="Click to zoom full-screen">
                    <img src="${b.img}" alt="${esc(b.name)}" loading="lazy" />
                    <span class="zoom-dot">⤢</span>
                  </div>
                  <div>
                    <div style="font-size:13px;font-weight:900;">${esc(b.name)}</div>
                    <span class="pill soft-green" style="padding:2px 7px;font-size:9.5px;margin-top:3px;">${b.badge}</span>
                  </div>
                </div>
                <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:7px 8px;">
                  <div style="font-size:8.5px;font-weight:900;color:var(--ocean);">1. WHERE TO CATCH BAIT:</div>
                  <div style="font-size:10.5px;font-weight:700;margin-top:2px;line-height:1.35;">${esc(b.where)}</div>
                </div>
                <div>
                  <div style="font-size:8.5px;font-weight:900;color:var(--slate);">2. GOOD BAIT FOR:</div>
                  <div class="row-wrap" style="margin-top:4px;">
                    ${b.targets.map((t) => `<span class="pill soft-coral" style="padding:2px 7px;font-size:9px;">🎯 ${esc(t)}</span>`).join("")}
                  </div>
                </div>
              </div>`).join("")}
          </div>
        </div>

        <!-- DAWN, DUSK & MOON (REAL DAILY SUNRISE/SUNSET + MOON PHASE) -->
        ${(() => {
          const parseSunDec = (iso) => {
            if (!iso || !iso.includes("T")) return null;
            const [hh, mm] = iso.split("T")[1].split(":").map(Number);
            return hh + mm / 60;
          };
          const srDec = parseSunDec(snap.day.sunriseIso) ?? 7.15;
          const ssDec = parseSunDec(snap.day.sunsetIso) ?? 16.92;
          const flStr = formatDecHour12h(Math.max(0, srDec - 28 / 60), 1);
          const srStr = formatDecHour12h(srDec, 1);
          const ssStr = formatDecHour12h(ssDec, 1);
          const llStr = formatDecHour12h(Math.min(23.95, ssDec + 28 / 60), 1);
          const dt = new Date((snap.day.dateIso || "2026-12-15") + "T12:00:00Z");
          const synodic = 29.53058867;
          const refNew = Date.UTC(2000, 0, 6, 18, 14, 0);
          const age = (((dt.getTime() - refNew) / 86400000) % synodic + synodic) % synodic;
          const illum = Math.round((1 - Math.cos((2 * Math.PI * age) / synodic)) * 50);
          const phase = age < 1.85 ? "New Moon" : age < 5.54 ? "Waxing Crescent" : age < 9.23 ? "First Quarter"
            : age < 12.91 ? "Waxing Gibbous" : age < 16.61 ? "Full Moon" : age < 20.30 ? "Waning Gibbous"
            : age < 23.99 ? "Last Quarter" : age < 27.68 ? "Waning Crescent" : "New Moon";
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <div style="font-size:16px;font-weight:900;">Dawn, Dusk & Moon</div>
                  <div style="font-size:11px;color:var(--slate);font-weight:600;">${esc(snap.day.dayLabel)} • ${phase} (${illum}%)</div>
                </div>
                <span class="pill soft-ocean" style="cursor:default;font-size:10px;">${illum >= 85 || illum <= 15 ? "Spring Tides" : "Moderate Tides"}</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px;">
                ${[["First Light",flStr],["Sunrise",srStr],["Sunset",ssStr],["Last Light",llStr]].map(([k,v]) => `
                  <div class="metric-tile" style="text-align:center;padding:8px 4px;">
                    <div class="m-k" style="font-size:9.5px;">${k}</div>
                    <div class="m-v" style="font-size:11.5px;">${v}</div>
                  </div>`).join("")}
              </div>
            </div>`;
        })()}

        <!-- COLLAPSIBLE 7-DAY MARINE OUTLOOK -->
        <div class="card">
          <div class="row-between" id="toggle-outlook" style="cursor:pointer;">
            <div>
              <div style="font-size:15.5px;font-weight:900;">7-Day Marine Outlook</div>
              <div style="font-size:11px;color:var(--slate);font-weight:600;">Best 2-hr windows for ${esc(loc.label)}</div>
            </div>
            <span class="pill soft-ocean">${state.outlookExpanded ? "Hide ▴" : "All 7 Days ▾"}</span>
          </div>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px;">
            ${(state.outlookExpanded ? snap.days : snap.days.slice(0, 2)).map((d, i) => {
              const best = bestTwoHourWindow(d, loc);
              const minW = Math.min(...d.hourly.map((x) => x.waveFt)).toFixed(1);
              const maxW = Math.max(...d.hourly.map((x) => x.waveFt)).toFixed(1);
              const hi = Math.max(...d.tides.map((t) => t.ft));
              const lo = Math.min(...d.tides.map((t) => t.ft));
              return `
                <div class="row-between" data-day="${i}" style="padding:7px 8px;border-radius:10px;cursor:pointer;background:${i === snap.dayIndex ? "var(--mist)" : "transparent"};">
                  <div>
                    <div class="row-wrap"><strong style="font-size:12px;">${esc(d.dayLabel)}</strong><span class="pill soft-green" style="padding:2px 6px;font-size:9px;">Best ${best.label}</span></div>
                    <div style="font-size:10px;color:var(--slate);margin-top:2px;">${best.reason} • Swell ${minW}–${maxW} ft</div>
                  </div>
                  <div style="text-align:right;font-size:10px;color:var(--slate);font-weight:700;">H ${fmtFt(hi)} / L ${fmtFt(lo)} ft</div>
                </div>`;
            }).join("")}
          </div>
        </div>

        <!-- COMPACT HWY 1 CRAB RUN SHORTCUT -->
        <div class="card" id="open-crab-tab" style="cursor:pointer;">
          <div class="row-between">
            <div>
              <div style="font-size:16px;font-weight:900;">Hwy 1 Crab Snare Run</div>
              <div style="font-size:11.5px;color:var(--slate);font-weight:600;">HMB ${hmbSnap.waveFt}ft @ ${hmbSnap.periodSec}s • South Jetty: ${snareWeight(hmbSnap.waveFt, hmbSnap.periodSec, true)}</div>
            </div>
            <span class="pill ${crabOpen ? "soft-green" : "soft-amber"}">${crabOpen ? "SNARES OPEN" : "ROCK CRAB"}</span>
          </div>
          <div style="margin-top:10px;background:var(--mist);color:var(--ocean);border-radius:12px;padding:9px 12px;font-size:12px;font-weight:800;display:flex;justify-content:space-between;">
            <span>Plan Drive & Tide Timing + All 5 Hwy 1 Stops</span><span>→</span>
          </div>
        </div>

      </div>`;

    container.querySelector("#btn-refresh")?.addEventListener("click", async () => {
      state.telemetry = await fetchLiveTelemetry();
      renderCurrentTab();
    });
    container.querySelector("#btn-nws-alert")?.addEventListener("click", () => {
      if (!snap.activeAlerts.length) return;
      openModal(`
        <div class="row-between"><strong style="font-size:17px;color:var(--coral);">⚠️ Active NWS Marine Alerts</strong><button id="m-close" class="pill">✕</button></div>
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:10px;">
          ${snap.activeAlerts.map((a) => `
            <div style="background:${a.isHighSeverity ? "var(--coral-soft)" : "var(--amber-soft)"};border:1px solid ${a.isHighSeverity ? "var(--coral-border)" : "var(--amber-border)"};border-radius:13px;padding:11px;">
              <div style="font-size:13px;font-weight:900;color:${a.isHighSeverity ? "var(--coral)" : "#b45309"};">${esc(a.event)}</div>
              <div style="font-size:12px;font-weight:700;margin-top:3px;">${esc(a.headline)}</div>
              ${a.areaDesc ? `<div style="font-size:10.5px;color:var(--slate);margin-top:3px;">Area: ${esc(a.areaDesc)}</div>` : ""}
              ${a.description ? `<div style="font-size:11px;margin-top:6px;line-height:1.45;white-space:pre-line;">${esc(a.description)}</div>` : ""}
            </div>`).join("")}
        </div>
        <button id="m-done" class="btn-primary" style="width:100%;margin-top:14px;">Got It</button>
      `);
      modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
      modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
    });
    container.querySelectorAll("[data-cond-tile]").forEach((el) => el.addEventListener("click", () => {
      const t = el.dataset.condTile;
      state.condTab = state.condTab === t ? null : t;
      renderCurrentTab();
    }));
    container.querySelector("#btn-adv-toggle")?.addEventListener("click", () => {
      state.condTab = state.condTab ? null : "swell";
      renderCurrentTab();
    });
    container.querySelectorAll("[data-adv-tab]").forEach((el) => el.addEventListener("click", () => {
      state.condTab = el.dataset.advTab;
      renderCurrentTab();
    }));
    container.querySelectorAll("[data-loc]").forEach((el) => el.addEventListener("click", () => {
      state.locationId = el.dataset.loc; state.scrubHour = null; renderCurrentTab();
    }));
    container.querySelectorAll("[data-day]").forEach((el) => el.addEventListener("click", () => {
      state.dayIndex = +el.dataset.day; state.scrubHour = null; renderCurrentTab();
    }));
    container.querySelector("#toggle-outlook")?.addEventListener("click", () => {
      state.outlookExpanded = !state.outlookExpanded; renderCurrentTab();
    });
    container.querySelector("#open-crab-tab")?.addEventListener("click", () => {
      state.crabDayIndex = state.dayIndex; switchTab("crab");
    });
    let suppressCardClickUntil = 0;
    container.querySelectorAll(".h-scroll").forEach((scroller) => {
      scroller.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        let moved = false;
        const startX = e.pageX;
        const startScroll = scroller.scrollLeft;
        scroller.classList.add("is-dragging");
        const onMove = (ev) => {
          const dx = ev.pageX - startX;
          if (Math.abs(dx) > 6) moved = true;
          if (moved) scroller.scrollLeft = startScroll - dx;
        };
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
          scroller.classList.remove("is-dragging");
          if (moved) suppressCardClickUntil = Date.now() + 180;
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
    });

    container.querySelectorAll("[data-scroll-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = container.querySelector("#" + btn.dataset.scrollTarget);
        if (!target) return;
        const dir = Number(btn.dataset.scrollDir) || 1;
        target.scrollBy({ left: dir * 280, behavior: "smooth" });
      });
    });

    container.querySelectorAll("[data-species]").forEach((el) => el.addEventListener("click", () => {
      if (Date.now() < suppressCardClickUntil) return;
      const sp = scored.find((x) => x.id === el.dataset.species);
      if (sp) openSpeciesModal(sp);
    }));
    container.querySelectorAll("[data-zoom-bait]").forEach((el) => el.addEventListener("click", (ev) => {
      if (Date.now() < suppressCardClickUntil) return;
      ev.stopPropagation();
      const b = LIVE_BAITS.find((x) => x.id === el.dataset.zoomBait);
      if (b) openLightbox(b.name, b.where, b.img);
    }));
    container.querySelectorAll("[data-bait]").forEach((el) => el.addEventListener("click", () => {
      if (Date.now() < suppressCardClickUntil) return;
      const b = LIVE_BAITS.find((x) => x.id === el.dataset.bait);
      if (b) openBaitModal(b);
    }));

    mountTideChart(snap);
  }

  /* ==================== INTERACTIVE SMOOTH TIDE CHART CANVAS ==================== */
  function mountTideChart(snap) {
    const headerBar = document.getElementById("tide-header-bar");
    const wrap = document.getElementById("tide-canvas-wrap");
    const canvas = document.getElementById("tide-canvas");
    if (!canvas || !wrap || !headerBar) return;

    function draw() {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(260, rect.width);
      const h = Math.max(180, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Header bar (Scrub readout OR Hint + Expand toggle)
      if (state.scrubHour !== null) {
        const sHr = state.scrubHour;
        const ft = snap.spline.eval(sHr);
        const sl = snap.spline.slope(sHr);
        const st = sl > 0.12 ? "↑ Rising" : sl < -0.12 ? "↓ Falling" : ft >= 2.8 ? "• Slack High" : "• Slack Low";
        const rate = Math.abs(sl) >= 0.12 ? ` ${sl > 0 ? "+" : ""}${sl.toFixed(1)} ft/hr` : "";
        const hm = snap.day.hourly[Math.max(0, Math.min(23, Math.floor(sHr)))];
        headerBar.innerHTML = `
          <div class="tide-scrub-bar">
            <div>
              <div style="font-size:12.5px;font-weight:900;">
                ${formatDecHour12h(sHr)} <span style="color:#38bdf8;margin-left:5px;">${fmtFt(ft)} ft</span>
                <span style="color:${sl > 0.12 ? "#5eead4" : "#fca5a5"};font-size:10.5px;margin-left:5px;">${st}${rate}</span>
              </div>
              <div style="font-size:10px;opacity:0.8;margin-top:2px;">Swell ${hm.waveFt}ft @ ${hm.periodSec}s • Wind ${hm.windKt}kt ${degToCompass(hm.windDir)}</div>
            </div>
            <div style="display:flex;gap:5px;">
              <button id="btn-scrub-reset" class="btn-ghost" style="padding:4px 9px;font-size:10px;">${snap.isForecast ? "Reset" : "Now"}</button>
              <button id="btn-tide-expand" class="btn-ghost" style="padding:4px 8px;font-size:11px;">${state.tideExpanded ? "⤡" : "⤢"}</button>
            </div>
          </div>`;
        headerBar.querySelector("#btn-scrub-reset")?.addEventListener("click", () => { state.scrubHour = null; draw(); });
      } else {
        headerBar.innerHTML = `
          <div class="row-between" style="padding:2px 8px 4px;">
            <span style="font-size:10px;font-weight:700;color:var(--slate);">⟷ Drag chart to check any time</span>
            <button id="btn-tide-expand" class="pill ${state.tideExpanded ? "active" : "soft-ocean"}" style="padding:3px 9px;font-size:10px;">${state.tideExpanded ? "⤡ Shrink" : "⤢ Expand"}</button>
          </div>`;
      }
      headerBar.querySelector("#btn-tide-expand")?.addEventListener("click", () => {
        state.tideExpanded = !state.tideExpanded;
        wrap.classList.toggle("expanded", state.tideExpanded);
        setTimeout(draw, 260);
      });

      const padL = 34, padR = 14, padT = 26, padB = 26;
      const plotW = w - padL - padR, plotH = h - padT - padB;
      const samples = [];
      for (let i = 0; i <= 120; i++) {
        const hr = (i / 120) * 23;
        samples.push([hr, snap.spline.eval(hr)]);
      }
      const minV = Math.min(-0.8, Math.floor(Math.min(...samples.map((s) => s[1])) - 0.5));
      const maxV = Math.max(5.5, Math.ceil(Math.max(...samples.map((s) => s[1])) + 0.8));
      const rng = Math.max(2, maxV - minV);
      const xFor = (hr) => padL + (Math.max(0, Math.min(23, hr)) / 23) * plotW;
      const yFor = (v) => padT + plotH - ((v - minV) / rng) * plotH;

      // Night shading
      ctx.fillStyle = "rgba(15, 41, 66, 0.045)";
      ctx.fillRect(padL, padT, xFor(6) - padL, plotH);
      ctx.fillRect(xFor(19), padT, padL + plotW - xFor(19), plotH);

      // Vertical grid
      const vTicks = state.tideExpanded ? [3,6,9,12,15,18,21] : [6,12,18];
      ctx.strokeStyle = "#e8eff6"; ctx.lineWidth = 1;
      vTicks.forEach((hr) => { ctx.beginPath(); ctx.moveTo(xFor(hr), padT); ctx.lineTo(xFor(hr), padT + plotH); ctx.stroke(); });

      // Horizontal grid
      const step = state.tideExpanded ? 1 : 2;
      ctx.font = "bold 9.5px sans-serif"; ctx.textAlign = "right"; ctx.fillStyle = "#8a9bae";
      for (let lv = Math.floor(minV); lv <= Math.ceil(maxV); lv += step) {
        const y = yFor(lv);
        if (y < padT - 2 || y > padT + plotH + 2) continue;
        ctx.save();
        if (lv === 0) { ctx.setLineDash([7, 5]); ctx.strokeStyle = "rgba(27,108,168,0.4)"; ctx.lineWidth = 1.3; }
        else { ctx.strokeStyle = "#e6eef5"; ctx.lineWidth = 1; }
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.restore();
        ctx.fillText(`${lv}ft`, padL - 6, y + 3);
      }

      // Area fill
      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, "rgba(14,165,233,0.34)");
      grad.addColorStop(0.6, "rgba(27,108,168,0.12)");
      grad.addColorStop(1, "rgba(27,108,168,0.01)");
      ctx.beginPath();
      ctx.moveTo(xFor(samples[0][0]), yFor(samples[0][1]));
      samples.forEach(([hr, ft]) => ctx.lineTo(xFor(hr), yFor(ft)));
      ctx.lineTo(xFor(23), padT + plotH); ctx.lineTo(xFor(0), padT + plotH); ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();

      // Smooth stroke
      ctx.beginPath();
      ctx.moveTo(xFor(samples[0][0]), yFor(samples[0][1]));
      samples.forEach(([hr, ft]) => ctx.lineTo(xFor(hr), yFor(ft)));
      ctx.strokeStyle = "#1b6ca8"; ctx.lineWidth = state.tideExpanded ? 3.4 : 2.9; ctx.lineCap = "round"; ctx.stroke();

      // Time axis
      ctx.fillStyle = "#64748b"; ctx.textAlign = "center"; ctx.font = "bold 9.5px sans-serif";
      const lbls = state.tideExpanded ? [[0,"12a"],[3,"3a"],[6,"6a"],[9,"9a"],[12,"12p"],[15,"3p"],[18,"6p"],[21,"9p"]] : [[0,"12 AM"],[6,"6 AM"],[12,"12 PM"],[18,"6 PM"],[23,"11 PM"]];
      lbls.forEach(([hr, l]) => ctx.fillText(l, xFor(hr), h - 6));

      // Extrema pins + pills
      (snap.day.extrema || []).forEach((ex) => {
        const px = xFor(ex.dec), py = yFor(ex.ft);
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#fff"; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = ex.isHigh ? "#1b6ca8" : "#24a87c"; ctx.stroke();
        const txt = `${ex.isHigh ? "H" : "L"} ${fmtFt(ex.ft)} • ${formatCompactClock(ex.dec)}`;
        ctx.font = "bold 9px sans-serif";
        const tw = ctx.measureText(txt).width + 10;
        const cx = Math.max(padL + tw / 2 + 2, Math.min(w - padR - tw / 2 - 2, px));
        const ty = ex.isHigh ? Math.max(12, py - 14) : Math.min(padT + plotH - 6, py + 16);
        ctx.fillStyle = ex.isHigh ? "rgba(239,246,255,0.94)" : "rgba(236,253,245,0.94)";
        ctx.beginPath(); ctx.roundRect(cx - tw / 2, ty - 9, tw, 14, 7); ctx.fill();
        ctx.fillStyle = ex.isHigh ? "#0f2942" : "#0f766e"; ctx.textAlign = "center";
        ctx.fillText(txt, cx, ty + 1);
      });

      // NOW marker
      const nx = xFor(snap.nowHr), ny = yFor(snap.spline.eval(snap.nowHr));
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(224,90,63,0.7)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(nx, padT); ctx.lineTo(nx, padT + plotH); ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.arc(nx, ny, 5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.beginPath(); ctx.arc(nx, ny, 3.6, 0, Math.PI * 2); ctx.fillStyle = "#e05a3f"; ctx.fill();

      // Scrub cursor
      if (state.scrubHour !== null) {
        const sx = xFor(state.scrubHour), sy = yFor(snap.spline.eval(state.scrubHour));
        ctx.strokeStyle = "rgba(15,41,66,0.8)"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(sx, padT); ctx.lineTo(sx, padT + plotH); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fillStyle = "rgba(14,165,233,0.22)"; ctx.fill();
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
        ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fillStyle = "#0f2942"; ctx.fill();
      }
    }

    function updateScrub(clientX) {
      const r = canvas.getBoundingClientRect();
      const padL = 34, padR = 14, plotW = Math.max(1, r.width - padL - padR);
      const frac = Math.max(0, Math.min(1, (clientX - r.left - padL) / plotW));
      state.scrubHour = frac * 23;
      draw();
    }

    let dragging = false;
    canvas.onpointerdown = (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); updateScrub(e.clientX); };
    canvas.onpointermove = (e) => { if (dragging) updateScrub(e.clientX); };
    canvas.onpointerup = () => { dragging = false; };
    canvas.onpointercancel = () => { dragging = false; };
    draw();
  }

  /* ==================== RENDER: MAP TAB (LEAFLET + NOAA BATHY + 19 CDFW MPAS) ==================== */
  let leafletMap = null;
  let depthTimer = null;

  function renderMap(container) {
    container.innerHTML = `
      <div class="map-shell">
        <div id="leaflet-map"></div>
        <div class="map-crosshair"></div>

        <div class="map-top-bar">
          <div class="h-scroll">
            ${["All","Crab Snares","Surf","Kayak","Pier"].map((c) => `
              <button class="pill ${state.mapFilter === c ? "active" : ""}" data-mfilter="${c}" style="box-shadow:0 3px 10px rgba(0,0,0,0.2);">${c}</button>
            `).join("")}
          </div>
          <div class="row-wrap" style="justify-content:space-between;">
            <div class="row-wrap">
              <button id="btn-layer-cycle" class="pill" style="box-shadow:0 3px 10px rgba(0,0,0,0.2);">
                🗺️ ${state.mapLayer === "bathy" ? "NOAA 3D Bathy" : state.mapLayer === "ocean" ? "Ocean Bathy" : state.mapLayer === "nautical" ? "NOAA Chart" : "Street"}
              </button>
              <button id="btn-mpa-toggle" class="pill ${state.showMpas ? "active" : ""}" style="box-shadow:0 3px 10px rgba(0,0,0,0.2);">
                MPAs ${state.showMpas ? "ON" : "OFF"}
              </button>
            </div>
            <button id="btn-drop-net" class="pill nogo" style="box-shadow:0 3px 10px rgba(0,0,0,0.25);">🦀 +Net GPS (${state.crabNets.length})</button>
          </div>
          <div id="map-notice-banner" class="map-notice-bubble" style="${state.mapNotice ? "" : "display:none;"}">
            <span id="map-notice-text">${esc(state.mapNotice)}</span>
            <button id="btn-close-map-notice" type="button" style="border:none;background:transparent;color:#92400e;font-weight:900;cursor:pointer;font-size:12px;">✕</button>
          </div>
        </div>

        <div class="map-depth-hud" id="map-depth-hud">
          <div style="font-size:13px;font-weight:900;" id="depth-ft">Pan ocean…</div>
          <div style="font-size:9.5px;color:#93c5fd;" id="depth-sub">Live NOAA DEM</div>
        </div>

        <div id="map-sheet-slot"></div>
      </div>`;

    container.querySelectorAll("[data-mfilter]").forEach((el) => el.addEventListener("click", () => {
      state.mapFilter = el.dataset.mfilter; renderCurrentTab();
    }));
    container.querySelector("#btn-layer-cycle")?.addEventListener("click", () => {
      const order = ["bathy", "ocean", "nautical", "street"];
      state.mapLayer = order[(order.indexOf(state.mapLayer) + 1) % order.length];
      state.mapLayerManual = true;
      state.mapNotice = "";
      renderCurrentTab();
    });
    container.querySelector("#btn-close-map-notice")?.addEventListener("click", () => {
      state.mapNotice = "";
      const b = document.getElementById("map-notice-banner");
      if (b) b.style.display = "none";
    });
    container.querySelector("#btn-mpa-toggle")?.addEventListener("click", () => {
      state.showMpas = !state.showMpas; renderCurrentTab();
    });
    container.querySelector("#btn-drop-net")?.addEventListener("click", () => {
      if (!leafletMap) return;
      const c = leafletMap.getCenter();
      state.crabNets.unshift({ id: "net_" + Date.now(), name: `Crab Net #${state.crabNets.length + 1}`, lat: c.lat, lng: c.lng, ts: Date.now() });
      saveJson("831_crab_nets", state.crabNets);
      openCrabNetsModal();
    });

    if (leafletMap) { leafletMap.remove(); leafletMap = null; }
    leafletMap = L.map("leaflet-map", { zoomControl: false, attributionControl: false }).setView([36.96, -122.02], 11);

    // Base chart layer
    if (state.mapLayer === "bathy") {
      let noaaErrCount = 0;
      let noaaLoadedCount = 0;
      let noaaHandled = false;
      const triggerNoaaFallback = () => {
        if (noaaHandled || state.tab !== "map" || state.mapLayer !== "bathy") return;
        noaaHandled = true;
        if (!state.mapLayerManual) {
          state.mapLayer = "ocean";
          state.mapNotice = "⚠️ NOAA 3D Bathy servers are under maintenance — auto-switched to Ocean Bathy.";
          renderCurrentTab();
        } else {
          state.mapNotice = "⚠️ NOAA 3D Bathy servers are currently under maintenance. Tap the map button to use Ocean Bathy.";
          const b = document.getElementById("map-notice-banner");
          const t = document.getElementById("map-notice-text");
          if (b && t) { t.textContent = state.mapNotice; b.style.display = "flex"; }
        }
      };
      // If NOAA ImageServer hangs/stalls > 3.5s with zero loaded tiles, auto-fallback immediately
      const noaaTimeout = setTimeout(() => {
        if (noaaLoadedCount === 0) triggerNoaaFallback();
      }, 3500);
      const NoaaHiResBathy = L.GridLayer.extend({
        createTile(coords) {
          const img = document.createElement("img");
          const W = 20037508.342789244, n = Math.pow(2, coords.z), ts = (2 * W) / n;
          const minX = -W + coords.x * ts, maxX = minX + ts, maxY = W - coords.y * ts, minY = maxY - ts;
          img.onload = () => {
            noaaLoadedCount++;
            clearTimeout(noaaTimeout);
          };
          img.onerror = () => {
            img.style.display = "none";
            noaaErrCount++;
            if (noaaErrCount >= 2) {
              clearTimeout(noaaTimeout);
              triggerNoaaFallback();
            }
          };
          img.src = `https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/exportImage?bbox=${minX.toFixed(1)},${minY.toFixed(1)},${maxX.toFixed(1)},${maxY.toFixed(1)}&bboxSR=3857&size=256,256&imageSR=3857&format=png&f=image&renderingRule=%7B%22rasterFunction%22%3A%22ColorHillshade%22%7D`;
          return img;
        }
      });
      new NoaaHiResBathy().addTo(leafletMap);
    } else if (state.mapLayer === "ocean") {
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 13,
        maxZoom: 17,
        attribution: "Esri, GEBCO, NOAA"
      }).addTo(leafletMap);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 13,
        maxZoom: 17,
        opacity: 0.92
      }).addTo(leafletMap);
    } else if (state.mapLayer === "nautical") {
      // Reliable Ocean Base underneath so any slow NOAA ENC tile never shows a blank/broken square
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}", {
        maxNativeZoom: 13,
        maxZoom: 17
      }).addTo(leafletMap);
      const EncLayer = L.GridLayer.extend({
        createTile(coords) {
          const img = document.createElement("img");
          const W = 20037508.342789244, n = Math.pow(2, coords.z), ts = (2 * W) / n;
          const minX = -W + coords.x * ts, maxX = minX + ts, maxY = W - coords.y * ts, minY = maxY - ts;
          img.onerror = () => { img.style.display = "none"; };
          img.src = `https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/MapServer/export?bbox=${minX.toFixed(1)},${minY.toFixed(1)},${maxX.toFixed(1)},${maxY.toFixed(1)}&bboxSR=3857&size=256,256&imageSR=3857&format=png&f=image`;
          return img;
        }
      });
      new EncLayer().addTo(leafletMap);
    } else {
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 }).addTo(leafletMap);
    }

    // 19 Official CDFW MPA Polygons
    if (state.showMpas && state.mpas) {
      L.geoJSON(state.mpas, {
        style(feat) {
          const t = feat.properties?.type || "";
          const c = t === "SMR" ? "#dc2626" : t === "SMCA" ? "#2563eb" : "#d97706";
          return { color: c, weight: 2, fillColor: c, fillOpacity: 0.22 };
        },
        onEachFeature(feat, layer) {
          layer.on("click", () => openMpaModal(feat.properties));
        }
      }).addTo(leafletMap);
    }

    // Fishing spots
    const dotColors = { "Crab Snares": "#ee6c4d", Surf: "#38bdf8", Kayak: "#24a87c", Pier: "#94a3b8" };
    MAP_SPOTS.filter((s) => state.mapFilter === "All" || s.cats.includes(state.mapFilter)).forEach((spot) => {
      const icon = L.divIcon({
        className: "",
        iconSize: null,
        iconAnchor: [4, 7],
        html: `<div class="map-spot-label"><span class="map-spot-dot" style="background:${dotColors[spot.primary] || "#38bdf8"};"></span><span>${esc(spot.label)}</span></div>`
      });
      L.marker([spot.lat, spot.lng], { icon }).addTo(leafletMap).on("click", () => {
        state.selectedSpotId = spot.id;
        renderMapSpotSheet();
      });
    });

    // Live Crosshair NOAA Depth query
    const queryDepth = () => {
      clearTimeout(depthTimer);
      depthTimer = setTimeout(async () => {
        if (!leafletMap) return;
        const c = leafletMap.getCenter();
        try {
          const r = await fetch(`https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/identify?geometry=${c.lng.toFixed(5)},${c.lat.toFixed(5)}&geometryType=esriGeometryPoint&sr=4326&returnGeometry=false&returnCatalogItems=false&f=json`).then((x) => x.json());
          const val = parseFloat(r.value);
          const ftEl = document.getElementById("depth-ft"), subEl = document.getElementById("depth-sub");
          if (!ftEl || !subEl) return;
          if (!isNaN(val) && val < 0) {
            const ft = Math.round(Math.abs(val) * 3.28084);
            ftEl.textContent = `${ft} ft (${(ft / 6).toFixed(1)} fm)`;
            subEl.textContent = "Live NOAA DEM";
          } else {
            ftEl.textContent = "Land / Shore";
            subEl.textContent = `${c.lat.toFixed(3)}, ${c.lng.toFixed(3)}`;
          }
        } catch {
          const ftEl = document.getElementById("depth-ft"), subEl = document.getElementById("depth-sub");
          if (ftEl && subEl) {
            ftEl.textContent = "Depth N/A";
            subEl.textContent = "NOAA server busy";
          }
        }
      }, 380);
    };
    leafletMap.on("moveend", queryDepth);
    queryDepth();
    renderMapSpotSheet();

    if (!localStorage.getItem("831_map_demo_seen")) {
      setTimeout(openMapDemoModal, 220);
    }
  }

  function renderMapSpotSheet() {
    const slot = document.getElementById("map-sheet-slot");
    if (!slot) return;
    const spot = MAP_SPOTS.find((s) => s.id === state.selectedSpotId);
    if (!spot) { slot.innerHTML = ""; return; }
    const snap = getSnapshot(spot.zoneId, 0);
    slot.innerHTML = `
      <div class="map-bottom-sheet">
        <div class="row-between">
          <div>
            <div style="font-size:15.5px;font-weight:900;">${esc(spot.name)}</div>
            <div style="font-size:11px;color:var(--slate);font-weight:600;">${esc(spot.area)} • ${spot.cats.join(" / ")}</div>
          </div>
          <button id="close-spot-sheet" class="pill" style="padding:4px 9px;">✕</button>
        </div>
        <div class="metric-grid" style="grid-template-columns:repeat(4,1fr);margin-top:8px;">
          <div class="metric-tile" style="padding:7px;"><div class="m-k">Swell</div><div class="m-v" style="font-size:12.5px;">${snap.waveFt}ft</div></div>
          <div class="metric-tile" style="padding:7px;"><div class="m-k">Tide</div><div class="m-v" style="font-size:12.5px;">${snap.tideState}</div></div>
          <div class="metric-tile" style="padding:7px;"><div class="m-k">Wind</div><div class="m-v" style="font-size:12.5px;">${snap.windKt}kt</div></div>
          <div class="metric-tile" style="padding:7px;"><div class="m-k">Water</div><div class="m-v" style="font-size:12.5px;">${snap.waterF}°F</div></div>
        </div>
        <div class="info-box"><div class="lbl">Suggested Rig & Bait</div><div class="val">${esc(spot.rig)}</div></div>
        <div style="margin-top:10px;display:flex;gap:8px;">
          <a class="btn-ocean" style="text-decoration:none;flex:1;text-align:center;" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}">Directions in Google Maps</a>
        </div>
      </div>`;
    slot.querySelector("#close-spot-sheet")?.addEventListener("click", () => { state.selectedSpotId = null; renderMapSpotSheet(); });
  }

  /* ==================== RENDER: CRAB RUN TAB ==================== */
  function renderCrabRun(container) {
    const hmbSnap = getSnapshot("hmb", state.crabDayIndex);
    const origin = DRIVE_ORIGINS.find((o) => o.id === state.driveOriginId) || DRIVE_ORIGINS[0];
    const targetHigh = hmbSnap.nextHigh;
    const arriveDec = (targetHigh.dec - 1.5 + 24) % 24;
    const leaveDec = (arriveDec - origin.mins / 60 + 24) % 24;
    const jetties = evaluatePillarPointJetties(hmbSnap.waveFt, hmbSnap.periodSec, hmbSnap.swellDir, hmbSnap.windKt, hmbSnap.activeAlerts);
    const northW = snareWeight(hmbSnap.waveFt, hmbSnap.periodSec, false);
    const southW = jetties.south.snareWeight;
    const jettyStyle = (st, isNorth) => {
      if (st === "NO_GO") return { bg: "var(--coral-soft)", bd: "var(--coral-border)", pill: "nogo", col: "var(--coral)" };
      if (st === "CAUTION") return { bg: "var(--amber-soft)", bd: "var(--amber-border)", pill: "caution", col: "#b45309" };
      return isNorth
        ? { bg: "var(--tile)", bd: "var(--border)", pill: "soft-ocean", col: "var(--ocean)" }
        : { bg: "var(--seafoam-soft)", bd: "var(--seafoam-border)", pill: "go", col: "var(--seafoam)" };
    };
    const sSty = jettyStyle(jetties.south.status, false);
    const nSty = jettyStyle(jetties.north.status, true);

    container.innerHTML = `
      <div class="tab-pane">
        <div>
          <div style="font-size:21px;font-weight:900;">Hwy 1 Crab Snare Run</div>
          <div style="font-size:12px;color:var(--slate);font-weight:600;">Santa Cruz → Davenport → Pescadero → Half Moon Bay (48 mi)</div>
        </div>

        <div class="h-scroll">
          ${hmbSnap.days.map((d, i) => `
            <button class="day-chip ${i === state.crabDayIndex ? "active" : ""}" data-cday="${i}">
              <div class="d-lbl">${esc(d.dayLabel)}</div>
              <div class="d-sub">${Math.round(Math.max(...d.hourly.map((x) => x.waveFt)))}ft</div>
            </button>`).join("")}
        </div>

        <div>
          <div class="row-between" style="margin-bottom:6px;">
            <span style="font-size:13px;font-weight:900;">Driving From</span>
            <span style="font-size:11px;font-weight:800;color:var(--ocean);">~${origin.mins} min to HMB</span>
          </div>
          <div class="h-scroll">
            ${DRIVE_ORIGINS.map((o) => `<button class="pill ${o.id === origin.id ? "active" : ""}" data-origin="${o.id}">${esc(o.label)}</button>`).join("")}
          </div>
        </div>

        <div class="navy-banner">
          <div class="row-between" style="font-size:10.5px;color:#bae6fd;font-weight:800;">
            <span>BEST TIME TO LEAVE (HWY 1)</span>
            <span>${esc(hmbSnap.day.dayLabel).toUpperCase()} • ~${origin.mins} min</span>
          </div>
          <div style="font-size:18px;font-weight:900;margin-top:6px;">Leave ${esc(origin.label)} by ${formatDecHour12h(leaveDec, 1)} for HMB</div>
          <div style="font-size:12px;color:#e0f2fe;margin-top:5px;line-height:1.45;">
            Arrives ${formatDecHour12h(arriveDec, 1)} (90 min before the ${fmtFt(targetHigh.ft)}ft high slack turn at ${formatDecHour12h(targetHigh.dec, 1)}). Suggested snare: ${northW} (Beach) / ${southW} (South Jetty).
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:10px;">
            <div>
              <div style="font-size:15.5px;font-weight:900;">HMB North vs. South Jetty</div>
              <div style="font-size:11px;color:var(--slate);">Pillar Point swell & suggested snare weights</div>
            </div>
            <span style="font-size:11.5px;font-weight:900;color:var(--ocean);">${hmbSnap.waveFt}ft @ ${hmbSnap.periodSec}s</span>
          </div>
          <div class="jetty-grid">
            <div style="background:${sSty.bg};border:1px solid ${sSty.bd};border-radius:14px;padding:11px;">
              <div class="row-between"><strong style="font-size:13px;">South Jetty</strong><span class="pill ${sSty.pill}" style="padding:2px 6px;font-size:8.5px;">${jetties.south.badge}</span></div>
              <div style="font-size:12px;font-weight:900;color:${sSty.col};margin-top:5px;">Rig: ${jetties.south.snareWeight}</div>
              <div style="font-size:10.5px;margin-top:4px;line-height:1.35;">${esc(jetties.south.note)}</div>
            </div>
            <div style="background:${nSty.bg};border:1px solid ${nSty.bd};border-radius:14px;padding:11px;">
              <div class="row-between"><strong style="font-size:13px;">North Jetty</strong><span class="pill ${nSty.pill}" style="padding:2px 6px;font-size:8.5px;">${jetties.north.badge}</span></div>
              <div style="font-size:12px;font-weight:900;color:${nSty.col};margin-top:5px;">Rig: ${jetties.north.snareWeight}</div>
              <div style="font-size:10.5px;margin-top:4px;line-height:1.35;">${esc(jetties.north.note)}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div style="font-size:16px;font-weight:900;">Hwy 1 Beach-by-Beach Conditions</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
            ${CRAB_CORRIDOR.map((s) => {
              const z = getSnapshot(s.zoneId, state.crabDayIndex);
              return `
                <div style="background:var(--tile);border:1px solid #ebf1f7;border-radius:14px;padding:11px;">
                  <div class="row-between">
                    <div><strong style="font-size:13px;">${esc(s.name)} (${s.miles} mi N)</strong><div style="font-size:10.5px;color:var(--slate);">${esc(s.sub)}</div></div>
                    <span class="pill soft-ocean" style="font-size:10px;">${snareWeight(z.waveFt, z.periodSec, !s.exposed)}</span>
                  </div>
                  <div style="font-size:11px;font-weight:700;margin-top:6px;">Swell: ${z.waveFt}ft @ ${z.periodSec}s ${degToCompass(z.swellDir)} • Wind: ${z.windKt}kt • ${z.tideState}</div>
                </div>`;
            }).join("")}
          </div>
        </div>
      </div>`;

    container.querySelectorAll("[data-cday]").forEach((el) => el.addEventListener("click", () => { state.crabDayIndex = +el.dataset.cday; renderCurrentTab(); }));
    container.querySelectorAll("[data-origin]").forEach((el) => el.addEventListener("click", () => { state.driveOriginId = el.dataset.origin; renderCurrentTab(); }));
  }

  /* ==================== RENDER: REPORTS & CATCH LOGBOOK TAB ==================== */
  function renderReports(container) {
    const regCount = state.regs?.rules?.length || 58;
    const verified = (state.regs?.rules || []).filter((r) => r.status === "VERIFIED").length;
    const pubOn = state.regs?.publishedOn || "2026-12-02";

    container.innerHTML = `
      <div class="tab-pane">
        <div>
          <div style="font-size:21px;font-weight:900;">Reports & Rules</div>
          <div style="font-size:12px;color:var(--slate);font-weight:600;">Your catch log, official CDFW links & live harbor cams</div>
        </div>

        <!-- CATCH & SKUNK LOGBOOK -->
        <div class="card">
          <div class="row-between">
            <div>
              <div style="font-size:16px;font-weight:900;">My Catch & Trip Log</div>
              <div style="font-size:11px;color:var(--slate);">Saved in browser • Recent trips tune your Home scores</div>
            </div>
            <div style="display:flex;gap:6px;">
              ${state.catchLog.length ? `<button id="btn-export-csv" class="pill soft-ocean">Export CSV</button>` : ""}
              <button id="btn-log-trip" class="pill active">+ Log Trip</button>
            </div>
          </div>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
            ${!state.catchLog.length
              ? `<div style="background:var(--tile);border-radius:12px;padding:12px;font-size:11.5px;color:var(--slate);">No trips logged yet. Tap "+ Log Trip" to record a catch or skunk — live swell, tide, wind & water temp are stamped automatically.</div>`
              : state.catchLog.slice(0, 8).map((e) => `
                <div class="row-between" style="background:${e.count ? "var(--seafoam-soft)" : "var(--tile)"};border:1px solid ${e.count ? "var(--seafoam-border)" : "var(--border)"};border-radius:13px;padding:9px 11px;">
                  <div>
                    <div class="row-wrap"><span class="pill ${e.count ? "go" : ""}" style="padding:2px 6px;font-size:9px;">${e.count ? e.count + " CAUGHT" : "SKUNK"}</span><strong style="font-size:12.5px;">${esc(e.speciesName)}</strong></div>
                    <div style="font-size:10px;color:var(--slate);margin-top:3px;">${esc(e.spotName)} • ${e.waveFt}ft • ${e.tideState} • ${e.windKt}kt • ${e.waterF}°F</div>
                    ${e.notes ? `<div style="font-size:10.5px;margin-top:2px;">${esc(e.notes)}</div>` : ""}
                  </div>
                  <button data-del-log="${e.id}" class="pill" style="padding:4px 8px;font-size:10px;">✕</button>
                </div>`).join("")}
          </div>
        </div>

        <!-- OFFICIAL CDFW & LIVE HARBOR CAMS -->
        <div class="card">
          <div style="font-size:16px;font-weight:900;margin-bottom:10px;">Official CDFW & Live Harbor Cams</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            ${[
              ["Domoic Acid","CDFW Advisories","https://wildlife.ca.gov/Fishing/Ocean/Health-Advisories"],
              ["Central Regs","Rockfish & MPAs","https://wildlife.ca.gov/Fishing/Ocean/Regulations/Fishing-Map/Central"],
              ["SC Harbor Cam","Entrance & Bar","https://www.santacruzharbor.org/santa-cruz-harbor-webcam"],
              ["HMB Pillar Pt","Surfers Beach Cam","https://www.smharbor.com/live-camera-feed-surfers-beach"]
            ].map(([t,s,u]) => `
              <a href="${u}" target="_blank" rel="noopener" style="text-decoration:none;background:var(--tile);border:1px solid var(--border);border-radius:14px;padding:11px;display:block;">
                <div style="font-size:12.5px;font-weight:900;color:var(--navy);">${t} ↗</div>
                <div style="font-size:10.5px;color:var(--slate);margin-top:2px;">${s}</div>
              </a>`).join("")}
          </div>
        </div>

        <!-- OFFLINE FISHING RULES STATUS -->
        <div class="card">
          <div class="row-between">
            <div>
              <div style="font-size:15.5px;font-weight:900;">Offline Fishing Rules</div>
              <div style="font-size:11.5px;color:var(--slate);">Up to date as of ${pubOn} • Official CDFW rules</div>
            </div>
            <span class="pill soft-green">Ready</span>
          </div>
          <div style="margin-top:10px;font-size:11.5px;color:var(--slate);display:flex;justify-content:space-between;">
            <span>Rules verified offline</span><strong style="color:var(--navy);">${verified} of ${regCount}</strong>
          </div>
          <div style="margin-top:10px;">
            <a href="https://wildlife.ca.gov/Fishing/Ocean/Regulations/Sport-Fishing/Finfish-Shellfish-Seasons" target="_blank" rel="noopener" style="font-size:12px;font-weight:800;color:var(--ocean);text-decoration:none;">Open Official CDFW Regulations →</a>
          </div>
        </div>
      </div>`;

    container.querySelector("#btn-log-trip")?.addEventListener("click", openLogTripModal);
    container.querySelector("#btn-export-csv")?.addEventListener("click", () => {
      const rows = ["Date,Species,Count,Result,Spot,WaveFt,Tide,WindKt,WaterTempF,Notes"];
      state.catchLog.forEach((e) => rows.push(`"${new Date(e.ts).toISOString()}","${e.speciesName}",${e.count},${e.count ? "Catch" : "Skunk"},"${e.spotName}",${e.waveFt},${e.tideState},${e.windKt},${e.waterF},"${(e.notes || "").replace(/"/g, '""')}"`));
      const blob = new Blob([rows.join("\n")], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "831Angler-catch-log.csv"; a.click();
    });
    container.querySelectorAll("[data-del-log]").forEach((el) => el.addEventListener("click", () => {
      state.catchLog = state.catchLog.filter((x) => x.id !== el.dataset.delLog);
      saveJson("831_catch_log", state.catchLog);
      renderCurrentTab();
    }));
  }

  /* ==================== MODALS (SPECIES, BAIT, MPA, LOGBOOK, INSTALL) ==================== */
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalCard = document.getElementById("modal-card");
  function openModal(html) { modalCard.innerHTML = html; modalBackdrop.classList.add("open"); }
  function closeModal() { modalBackdrop.classList.remove("open"); }
  modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeModal(); });

  function openLightbox(title, sub, imgSrc) {
    document.getElementById("lb-title").textContent = title;
    document.getElementById("lb-sub").textContent = sub;
    const img = document.getElementById("lb-img");
    img.src = imgSrc; img.classList.remove("zoomed");
    document.getElementById("lightbox-backdrop").classList.add("open");
  }
  document.getElementById("lb-close").addEventListener("click", () => document.getElementById("lightbox-backdrop").classList.remove("open"));
  document.getElementById("lightbox-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "lightbox-backdrop") e.target.classList.remove("open");
  });
  document.getElementById("lb-img").addEventListener("click", (e) => { e.stopPropagation(); e.target.classList.toggle("zoomed"); });

  function buildRigSvg(sp) {
    return `
      <svg viewBox="0 0 320 110" style="width:100%;height:105px;background:#f4f9fd;border-radius:12px;border:1px solid #dbe7f3;display:block;">
        <line x1="20" y1="24" x2="295" y2="24" stroke="#1b6ca8" stroke-width="2.5" stroke-dasharray="5,3"/>
        <circle cx="110" cy="24" r="5" fill="#0f2942"/>
        <line x1="110" y1="24" x2="110" y2="78" stroke="#64748b" stroke-width="2"/>
        <rect x="98" y="76" width="24" height="16" rx="6" fill="#0f2942"/>
        <path d="M110 24 Q185 30 235 58" fill="none" stroke="#24a87c" stroke-width="2.5"/>
        <path d="M235 58 Q250 74 238 82 Q228 84 228 74" fill="none" stroke="#e05a3f" stroke-width="2.6" stroke-linecap="round"/>
        <text x="24" y="16" font-size="9" font-weight="700" fill="#1b6ca8">${esc(sp.rigParts[0] || "Mainline")}</text>
        <text x="122" y="88" font-size="9" font-weight="700" fill="#0f2942">${esc(sp.rigParts[2] || "Weight")}</text>
        <text x="180" y="45" font-size="9" font-weight="700" fill="#15803d">${esc(sp.rigParts[1] || "Leader")}</text>
        <text x="246" y="75" font-size="9" font-weight="700" fill="#e05a3f">${esc(sp.rigParts[3] || "Hook/Bait")}</text>
      </svg>`;
  }

  function openSpeciesModal(sp) {
    const spRules = (state.regs?.rules || []).filter((r) => r.species === sp.id);
    openModal(`
      <div style="position:relative;cursor:pointer;" id="sp-banner-zoom">
        <img src="${sp.img}" alt="${esc(sp.name)}" style="width:100%;height:130px;object-fit:cover;border-radius:16px;border:1px solid var(--border);display:block;" />
        <span style="position:absolute;right:8px;bottom:8px;background:rgba(15,41,66,0.78);color:#fff;font-size:10px;font-weight:800;padding:3px 9px;border-radius:99px;">⤢ Zoom</span>
      </div>
      <div class="row-between" style="margin-top:12px;">
        <div>
          <div style="font-size:19px;font-weight:900;">${esc(sp.name)}</div>
          <span class="pill soft-ocean" style="margin-top:4px;font-size:10.5px;">Conditions: ${sp.badge} • ${sp.score}/100</span>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>
      <div class="info-box">
        <div class="lbl">Rig Diagram • ${esc(sp.rigTitle)}</div>
        <div style="margin-top:6px;">${buildRigSvg(sp)}</div>
      </div>
      <div class="info-box"><div class="lbl">Recommended Rig & Bait</div><div class="val">${esc(sp.rigBait)}</div></div>
      <div class="info-box"><div class="lbl">Recommended Spot & Depth</div><div class="val">${esc(sp.spot)}</div></div>
      <div class="info-box">
        <div class="lbl">How Conditions Add Up</div>
        ${sp.factors.map((f) => `<div class="row-between" style="margin-top:5px;font-size:11.5px;"><span><strong>${esc(f.label)}</strong> <span style="color:var(--slate);">(${esc(f.input)})</span></span><strong style="color:${f.points > 0 ? "var(--seafoam)" : f.points < 0 ? "var(--coral)" : "var(--slate)"};">${f.points > 0 ? "+" + f.points : f.points}</strong></div>`).join("")}
      </div>
      ${spRules.length ? `
        <div class="info-box" style="background:var(--seafoam-soft);border-color:var(--seafoam-border);">
          <div class="lbl" style="color:#0f5132;">CDFW Sizes & Bag Limits (Up to date as of ${state.regs.publishedOn})</div>
          ${spRules.map((r) => `<div style="font-size:11.5px;margin-top:5px;"><strong>${esc(r.label)}:</strong> ${r.status === "CHECK_CDFW" ? '<span style="color:#b45309;font-weight:800;">CHECK CDFW</span>' : esc(r.value)}</div>`).join("")}
        </div>` : ""}
      <button id="m-done" class="btn-primary" style="width:100%;margin-top:14px;">Got It</button>
    `);
    modalCard.querySelector("#sp-banner-zoom")?.addEventListener("click", () => openLightbox(sp.name, sp.spot, sp.img));
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
  }

  function openBaitModal(b) {
    openModal(`
      <div class="row-between">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="bait-thumb-wrap" id="bait-modal-zoom" style="width:64px;height:64px;cursor:pointer;">
            <img src="${b.img}" alt="${esc(b.name)}" />
            <span class="zoom-dot">⤢</span>
          </div>
          <div>
            <div style="font-size:18px;font-weight:900;">${esc(b.name)}</div>
            <span class="pill soft-green" style="margin-top:4px;font-size:10px;">${b.badge}</span>
          </div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>
      <div class="info-box"><div class="lbl">1. Where to Catch Bait</div><div class="val">${esc(b.where)}</div></div>
      <div class="info-box"><div class="lbl">2. How to Catch It</div><div class="val">${esc(b.catchRig)}</div></div>
      <div class="info-box"><div class="lbl">3. How to Rig It for Gamefish</div><div class="val">${esc(b.gameRig)}</div></div>
      <div class="info-box"><div class="lbl">Keeping It Alive & Bait Rules</div><div class="val">${esc(b.notes)}</div></div>
      <button id="m-done" class="btn-primary" style="width:100%;margin-top:14px;">Close</button>
    `);
    modalCard.querySelector("#bait-modal-zoom")?.addEventListener("click", () => openLightbox(b.name, b.where, b.img));
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
  }

  function openMpaModal(p) {
    const isSmr = p.type === "SMR";
    const allowed = Array.isArray(p.allowedRec) ? p.allowedRec : [];
    openModal(`
      <div class="row-between">
        <div>
          <span class="pill ${isSmr ? "soft-coral" : "soft-ocean"}" style="font-size:10px;">${esc(p.type)} • ${isSmr ? "NO TAKE" : "RESTRICTED TAKE"}</span>
          <div style="font-size:18px;font-weight:900;margin-top:5px;">${esc(p.name)}</div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>
      ${allowed.length ? `
        <div class="rule-allowed">
          <div style="font-size:10px;font-weight:900;color:#0f5132;">ALLOWED (RECREATIONAL)</div>
          ${allowed.map((r) => `<div style="font-size:12px;font-weight:700;margin-top:5px;">✓ ${esc(r)}</div>`).join("")}
        </div>` : ""}
      <div class="rule-blocked">
        <div style="font-size:10px;font-weight:900;">${isSmr ? "NO-TAKE ZONE" : "NOT ALLOWED"}</div>
        <div style="font-size:12px;font-weight:700;margin-top:4px;line-height:1.45;">${esc(p.prohibitedRec || p.summary)}</div>
      </div>
      <div style="font-size:10.5px;color:var(--slate);font-weight:700;margin-top:10px;">Up to date as of ${esc(p.verifiedOn || "2026-12-05")} • Title 14 CCR ${esc(p.ccr)}</div>
      <div style="display:flex;gap:8px;margin-top:14px;">
        <a href="${esc(p.cdfwUrl)}" target="_blank" rel="noopener" class="btn-ocean" style="text-decoration:none;flex:1;text-align:center;">CDFW Zone Page ↗</a>
        <button id="m-done" class="btn-primary">Close</button>
      </div>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
  }

  function openCrabNetsModal() {
    openModal(`
      <div class="row-between">
        <div style="font-size:17px;font-weight:900;">🦀 Saved Crab Nets (${state.crabNets.length})</div>
        <button id="m-close" class="pill">✕</button>
      </div>
      <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
        ${state.crabNets.map((n) => {
          const mins = Math.max(0, Math.floor((Date.now() - n.ts) / 60000));
          return `
            <div class="row-between" style="background:var(--coral-soft);border:1px solid var(--coral-border);border-radius:13px;padding:10px;">
              <div>
                <strong style="font-size:13px;">${esc(n.name)}</strong>
                <div style="font-size:11px;color:var(--ocean);font-weight:700;">${n.lat.toFixed(5)}, ${n.lng.toFixed(5)}</div>
                <span class="pill" style="margin-top:4px;font-size:10px;color:var(--coral);">⏱ Soaking: ${mins < 1 ? "< 1m" : mins + "m"}</span>
              </div>
              <button data-del-net="${n.id}" class="pill" style="font-size:10px;">Delete</button>
            </div>`;
        }).join("")}
      </div>
      <button id="m-done" class="btn-primary" style="width:100%;margin-top:14px;">Done</button>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
    modalCard.querySelectorAll("[data-del-net]").forEach((el) => el.addEventListener("click", () => {
      state.crabNets = state.crabNets.filter((x) => x.id !== el.dataset.delNet);
      saveJson("831_crab_nets", state.crabNets);
      closeModal(); renderCurrentTab();
    }));
  }

  function openLogTripModal() {
    let count = 1;
    openModal(`
      <div class="row-between"><strong style="font-size:17px;">Log Fishing Trip</strong><button id="m-close" class="pill">✕</button></div>
      <div style="margin-top:12px;display:flex;flex-direction:column;gap:10px;">
        <select id="log-sp" class="input-field">${SPECIES_META.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select>
        <div class="row-between">
          <strong id="log-count-lbl" style="font-size:13px;">Fish Caught: 1</strong>
          <div style="display:flex;gap:6px;">
            <button id="c-dec" class="pill">−</button>
            <button id="c-inc" class="pill soft-ocean">+</button>
          </div>
        </div>
        <input id="log-spot" class="input-field" placeholder="Spot (optional, e.g. New Brighton)" />
        <input id="log-notes" class="input-field" placeholder="Rig / bait / notes (optional)" />
        <button id="log-save" class="btn-primary">Save Trip</button>
      </div>
    `);
    const upd = () => { modalCard.querySelector("#log-count-lbl").textContent = count === 0 ? "Result: Skunk (0)" : `Fish Caught: ${count}`; };
    modalCard.querySelector("#c-dec").addEventListener("click", () => { count = Math.max(0, count - 1); upd(); });
    modalCard.querySelector("#c-inc").addEventListener("click", () => { count = Math.min(50, count + 1); upd(); });
    modalCard.querySelector("#m-close").addEventListener("click", closeModal);
    modalCard.querySelector("#log-save").addEventListener("click", () => {
      const spId = modalCard.querySelector("#log-sp").value;
      const sp = SPECIES_META.find((s) => s.id === spId) || SPECIES_META[0];
      const loc = HOME_LOCATIONS.find((l) => l.id === state.locationId) || HOME_LOCATIONS[0];
      const snap = getSnapshot(loc.zoneId, 0);
      state.catchLog.unshift({
        id: "log_" + Date.now(), ts: Date.now(), speciesId: sp.id, speciesName: sp.name, count,
        spotName: modalCard.querySelector("#log-spot").value.trim() || loc.label,
        waveFt: snap.waveFt, tideState: snap.tideState, windKt: snap.windKt, waterF: snap.waterF,
        notes: modalCard.querySelector("#log-notes").value.trim()
      });
      saveJson("831_catch_log", state.catchLog);
      closeModal(); renderCurrentTab();
    });
  }

  const APP_BUILD_VERSION = "v0.10.0 (Build 10)";
  const APP_BUILD_DATE = "Dec 15, 2026 • 7:22 PM PST";

  function openAndroidInstallModal(isDownloadPrompt) {
    const title = isDownloadPrompt
      ? "Download 831Angler for Android"
      : "How to Install 831Angler on Android";
    openModal(`
      <div class="row-between">
        <div>
          <strong style="font-size:17px;">${title}</strong>
          <div style="font-size:11px;color:var(--slate);font-weight:700;margin-top:2px;">Free Beta • Updated Dec 15, 2026 • <a href="patch-notes.html" style="color:var(--ocean);text-decoration:none;font-weight:800;">Patch Notes ↗</a></div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>

      <div style="margin-top:10px;background:var(--mist);border:1px solid rgba(27,108,168,0.28);border-radius:12px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="pill active" style="padding:3px 8px;font-size:10px;cursor:default;">Android Only</span>
          <span class="pill soft-amber" style="padding:3px 8px;font-size:10px;cursor:default;">Beta Version</span>
        </div>
        <span style="font-size:11px;font-weight:700;color:var(--navy);">For Android phones only (iPhone users: tap "Add to iPhone Home Screen" instead).</span>
      </div>

      <div class="warn-callout">
        <div class="warn-title">⚠️ Heads Up: Your phone will warn you before installing</div>
        <p>Because 831Angler is a free beta app and isn't on the Google Play Store yet, Android automatically warns you about <strong>any</strong> app downloaded directly from a website. This is completely normal — here's what to tap:</p>
        <ul>
          <li><strong>"File might be harmful"</strong> → Tap <strong>Download anyway</strong>.</li>
          <li><strong>"Unknown apps" permission</strong> → Tap <strong>Settings</strong>, turn on <strong>Allow from this source</strong>, then go back and tap <strong>Install</strong>.</li>
          <li><strong>Google Play Protect warning</strong> → Tap <strong>More details</strong> → <strong>Install anyway</strong>.</li>
        </ul>
      </div>

      <div class="info-box"><div class="lbl">Step 1 • Download the App</div><div class="val">Tap the blue <strong>Download Android App</strong> button below on your Android phone (33.1 MB).</div></div>
      <div class="info-box"><div class="lbl">Step 2 • Open the Download</div><div class="val">Once it finishes, tap the downloaded app file in your browser's <strong>Downloads</strong> list or top notification bar.</div></div>
      <div class="info-box"><div class="lbl">Step 3 • Tap Install</div><div class="val">Approve the prompts above if your phone asks, then tap <strong>Install</strong> and you're ready to fish!</div></div>

      <div style="display:flex;gap:8px;margin-top:14px;">
        <a id="m-start-dl" class="btn-ocean" style="text-decoration:none;flex:1;text-align:center;" href="downloads/831Angler-test.apk" download="831Angler-v0.11.0-test.apk">⬇ Download Android App (33.1 MB)</a>
        <button id="m-done" class="btn-primary">Close</button>
      </div>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-start-dl")?.addEventListener("click", (ev) => {
      ev.currentTarget.textContent = "✓ Downloading — Check Your Downloads!";
    });
  }

  function openMapDemoModal() {
    try { localStorage.setItem("831_map_demo_seen", "1"); } catch {}
    openModal(`
      <div class="row-between">
        <div>
          <strong style="font-size:17px;">🗺️ Demo Map Preview</strong>
          <div style="font-size:11px;color:var(--slate);font-weight:700;margin-top:2px;">Simplified browser bathymetry</div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>
      <p style="font-size:12.5px;line-height:1.5;color:var(--navy);margin:10px 0 8px;font-weight:600;">
        This web map uses a lighter preview chart so it loads fast in any browser. The <strong>full Android app</strong> has a much sharper, more detailed ocean map built for the water:
      </p>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <div class="info-box" style="margin-top:0;"><div class="lbl">🌊 Higher-Detail 3D Seafloor &amp; Depth Lines</div><div class="val">Color-coded depth contour lines right over the 3D ocean floor so reefs, ledges, and Soquel Canyon stand out clearly.</div></div>
        <div class="info-box" style="margin-top:0;"><div class="lbl">📶 Saved Offline on Your Phone</div><div class="val">Maps stay cached on your phone so they keep working on Highway 1 or offshore with no cell service.</div></div>
        <div class="info-box" style="margin-top:0;"><div class="lbl">📍 Live GPS, MPA Warnings &amp; Crab Net Finder</div><div class="val">Tracks your live dot on the chart, warns if you drift into a closed MPA, and shows distance &amp; direction back to your crab nets.</div></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
        <button id="m-map-ok" class="btn-primary" style="flex:1;min-width:150px;">Got It — View Demo Map</button>
        <button id="m-map-dl" class="btn-ocean" style="flex:1;min-width:150px;">Download Android App</button>
      </div>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-map-ok")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-map-dl")?.addEventListener("click", () => openAndroidInstallModal(true));
  }

  function openWelcomeDemoModal() {
    try { localStorage.setItem("831_welcome_seen", "1"); } catch {}
    const dismissWelcome = () => {
      closeModal();
    };
    openModal(`
      <div class="row-between">
        <div style="display:flex;align-items:center;gap:9px;">
          <img class="brand-logo-img" src="assets/logo-icon.png" alt="831Angler" style="width:36px;height:36px;border-radius:9px;" />
          <div>
            <strong style="font-size:17px;">Welcome to the 831Angler Web Demo</strong>
            <div style="font-size:11px;color:var(--slate);font-weight:700;">Try live tides, swell, spots &amp; rigs right in your browser</div>
          </div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>

      <p style="font-size:12.5px;line-height:1.5;color:var(--navy);margin:10px 0 8px;font-weight:600;">
        This website is a <strong>live preview</strong> of the 831Angler app. You can test the conditions, fish guides, and map here — and if you have an Android phone, the <strong>full app</strong> unlocks extra features built for actually being out on the water:
      </p>

      <div style="display:flex;flex-direction:column;gap:7px;">
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">🗺️ 1. Offline Maps &amp; Hwy 1 Dead-Zone Ready</div>
          <div class="val">Saves your ocean maps, tides, and fishing rules on your phone so everything keeps working on Highway 1 or offshore with zero cell service.</div>
        </div>
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">📍 2. Live GPS Tracking, MPA Alerts &amp; Crab Net Finder</div>
          <div class="val">Tracks your live dot on the chart, warns you if you're inside a no-fishing MPA zone, and gives live distance &amp; direction back to your dropped crab nets.</div>
        </div>
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">🌊 3. Color-Coded Seafloor Depth Lines</div>
          <div class="val">Turn on depth contour lines over the 3D ocean floor to spot reefs, drop-offs, and canyon edges like Soquel Canyon at a glance.</div>
        </div>
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">🛟 4. Live Local Ocean Buoys (Side-by-Side)</div>
          <div class="val">Pulls real-time measured wave, wind, and water temp straight from 4 local buoys (Monterey Bay, Monterey Canyon, Cabrillo Pt &amp; Half Moon Bay).</div>
        </div>
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">📱 5. Built for the Boat or Kayak</div>
          <div class="val">Optional "Keep Screen Awake" while viewing the map, pinch-to-zoom fish &amp; bait photos, and smoother touch controls.</div>
        </div>
        <div class="info-box" style="margin-top:0;">
          <div class="lbl">🎣 6. Local Fish Reports &amp; Card Themes</div>
          <div class="val">Includes the latest Bayside Marine Santa Cruz fish reports and 3 fish card art styles you can switch in Settings.</div>
        </div>
      </div>

      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
        <button id="m-try-demo" class="btn-primary" style="flex:1;min-width:160px;">Got It — Try Web Demo</button>
        <button id="m-get-android" class="btn-ocean" style="flex:1;min-width:160px;">Get Full Android App</button>
      </div>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", dismissWelcome);
    modalCard.querySelector("#m-try-demo")?.addEventListener("click", dismissWelcome);
    modalCard.querySelector("#m-get-android")?.addEventListener("click", () => {
      try { localStorage.setItem("831_welcome_seen", "1"); } catch {}
      openAndroidInstallModal(true);
    });
  }

  function openIosInstallModal() {
    openModal(`
      <div class="row-between">
        <div style="display:flex;align-items:center;gap:7px;">
          <svg style="width:18px;height:18px;color:var(--navy);flex-shrink:0;" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.67-.81 1.12-1.94 1-3.08-.96.04-2.13.64-2.82 1.45-.61.71-1.15 1.86-1.01 2.97 1.08.08 2.16-.53 2.83-1.34z"/></svg>
          <div>
            <strong style="font-size:16.5px;">iPhone Web Demo Shortcut</strong>
            <div style="font-size:11px;color:var(--slate);font-weight:700;">Web Demo Only • Full App Is Currently Android-Only</div>
          </div>
        </div>
        <button id="m-close" class="pill">✕</button>
      </div>

      <div class="warn-callout" style="margin-top:12px;">
        <div class="warn-title">
          <svg style="width:14px;height:14px;flex-shrink:0;" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.67-.81 1.12-1.94 1-3.08-.96.04-2.13.64-2.82 1.45-.61.71-1.15 1.86-1.01 2.97 1.08.08 2.16-.53 2.83-1.34z"/></svg>
          <span>Heads Up: iPhone Gets the Web Demo Only</span>
        </div>
        <ul>
          <li><strong>Not the Full App:</strong> Adding this to your Home Screen only saves a shortcut to this <strong>web demo</strong>. There is no native iPhone / App Store version yet — the full app is Android-only for now.</li>
          <li><strong>No Offline Maps:</strong> Seafloor bathymetry, nautical charts, and depth lookups require cell signal on iPhone and will <strong>not</strong> load in Hwy 1 or offshore dead zones.</li>
          <li><strong>No Live GPS Tracking or Depth Contours:</strong> Live boat/kayak blue-dot GPS tracking, real-time "inside an MPA" boundary alerts, and color-coded depth contour lines are only in the full Android app.</li>
          <li><strong>What Still Works on iPhone:</strong> Live tides, swell/wind forecasts, fish &amp; rig guides, live bait tips, Hwy 1 Crab Run, and browsing spots/MPAs while you have cell service.</li>
        </ul>
      </div>

      <div class="info-box"><div class="lbl">Step 1 • Open in Safari</div><div class="val">Open <strong>831builds.github.io/831Angler</strong> in <strong>Safari</strong> on your iPhone (Chrome on iOS also supports Share → Add to Home Screen).</div></div>
      <div class="info-box"><div class="lbl">Step 2 • Tap Share</div><div class="val">Tap the <strong>Share</strong> icon (square with an upward arrow <strong>⬆️</strong>) at the bottom of your screen.</div></div>
      <div class="info-box"><div class="lbl">Step 3 • Add to Home Screen</div><div class="val">Scroll down and tap <strong>Add to Home Screen</strong> → tap <strong>Add</strong> to save a quick web demo icon to your Home Screen.</div></div>

      <button id="m-done" class="btn-primary" style="width:100%;margin-top:14px;">Got It</button>
    `);
    modalCard.querySelector("#m-close")?.addEventListener("click", closeModal);
    modalCard.querySelector("#m-done")?.addEventListener("click", closeModal);
  }

  function setHeaderDismissed(dismissed) {
    state.headerDismissed = dismissed;
    document.body.classList.toggle("header-dismissed", dismissed);
    const fullEl = document.querySelector(".top-bar-full");
    const miniEl = document.getElementById("top-bar-mini");
    if (fullEl) fullEl.hidden = dismissed;
    if (miniEl) miniEl.hidden = !dismissed;
    try { localStorage.setItem("831_hide_header", dismissed ? "1" : "0"); } catch {}
    if (state.tab === "map" && leafletMap) setTimeout(() => leafletMap.invalidateSize(), 120);
  }

  setHeaderDismissed(state.headerDismissed);
  document.getElementById("btn-dismiss-header")?.addEventListener("click", () => setHeaderDismissed(true));
  document.getElementById("btn-expand-header")?.addEventListener("click", () => setHeaderDismissed(false));
  document.getElementById("btn-about")?.addEventListener("click", openWelcomeDemoModal);
  document.getElementById("btn-ios-install")?.addEventListener("click", openIosInstallModal);
  document.getElementById("btn-install-help").addEventListener("click", () => openAndroidInstallModal(false));
  document.getElementById("btn-download-apk")?.addEventListener("click", (e) => {
    e.preventDefault();
    openAndroidInstallModal(true);
  });

  document.getElementById("btn-toggle-width").addEventListener("click", (e) => {
    document.body.classList.toggle("wide-mode");
    e.target.textContent = document.body.classList.contains("wide-mode") ? "📱 Phone View" : "⤢ Full Width";
    if (state.tab === "map" && leafletMap) setTimeout(() => leafletMap.invalidateSize(), 260);
    if (state.tab === "home") setTimeout(() => renderCurrentTab(), 260);
  });

  /* ==================== TAB ROUTER & BOOTSTRAP ==================== */
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    renderCurrentTab();
  }
  document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  function renderTrailer(container) {
    // Fresh ocean data redraws the open tab. Leave the video alone so it doesn't start over.
    if (container.querySelector(".trailer-video")) return;
    container.innerHTML = `
      <div class="tab-pane">
        <div>
          <div style="font-size:21px;font-weight:900;">Trailer</div>
          <div style="font-size:12px;color:var(--slate);font-weight:600;">The Android app in 30 seconds. Turn your sound on.</div>
        </div>
        <video class="trailer-video" controls playsinline preload="metadata" poster="assets/trailer/poster.jpg" src="assets/trailer/831angler-trailer.mp4" aria-label="831Angler app trailer"></video>
        <a class="btn-ocean" style="text-decoration:none;text-align:center;" href="downloads/831Angler-test.apk" download="831Angler-v0.11.0-test.apk">⬇ Download for Android</a>
      </div>
    `;
  }

  function renderCurrentTab() {
    const vp = document.getElementById("tab-viewport");
    const isMap = state.tab === "map";
    vp.classList.toggle("map-active", isMap);
    document.body.classList.toggle("map-tab-active", isMap);
    if (state.tab === "home") renderHome(vp);
    else if (state.tab === "map") renderMap(vp);
    else if (state.tab === "crab") renderCrabRun(vp);
    else if (state.tab === "trailer") renderTrailer(vp);
    else renderReports(vp);
  }

  async function init() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    if (!sessionStorage.getItem("831_v")) {
      sessionStorage.setItem("831_v", "1");
      fetch("https://abacus.jasoncameron.dev/hit/831angler-web/home-visits").catch(() => {});
    }
    const cachedTel = loadJson("831_last_telemetry", null);
    state.telemetry = cachedTel ? { ...cachedTel, isLive: false, sourceLabel: "Cached Offline" } : buildFallbackTelemetry();
    const openTrailer = window.location.hash === "#trailer"; // shareable link straight to the trailer
    if (openTrailer) switchTab("trailer");
    else renderCurrentTab();

    const forceWelcome = new URLSearchParams(window.location.search).get("welcome") === "1";
    if (forceWelcome || (!openTrailer && !localStorage.getItem("831_welcome_seen"))) {
      setTimeout(openWelcomeDemoModal, 250);
    }

    const [regs, mpas, live] = await Promise.all([
      fetch("data/cdfw_ocean_sport_regs.json").then((r) => r.json()).catch(() => null),
      fetch("data/cdfw_831_mpas.geojson").then((r) => r.json()).catch(() => null),
      fetchLiveTelemetry()
    ]);
    state.regs = regs;
    state.mpas = mpas;
    if (live && live.isLive) {
      state.telemetry = live;
      saveJson("831_last_telemetry", live);
    }
    renderCurrentTab();
  }

  init();
})();
