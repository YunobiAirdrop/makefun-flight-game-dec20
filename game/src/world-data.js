// world-data.js — the Kala Archipelago: 9 named islands, 5 mail legs, the people on the radio.
// All distances in metres, altitudes in metres internally (HUD shows feet), speeds in knots.

export const ARCHIPELAGO_NAME = "Kala Archipelago";
export const PLANE_NAME = "Kestrel K-7 'Postbird'";
export const PLANE_REGISTRATION = "PK-DWN";
export const PILOT_NAME = "Mara Voss";

// x = metres east, z = metres north, r = island radius, peak = summit height in metres.
export const ISLANDS = [
  { id: "tumbak",  name: "Tumbak",       x: 0,     z: 0,     r: 950,  peak: 210, kind: "harbour",  houses: 34, hue: 0 },
  { id: "sore",    name: "Sore Kecil",   x: 2600,  z: 1800,  r: 620,  peak: 130, kind: "village",  houses: 18, hue: 12 },
  { id: "bara",    name: "Gunung Bara",  x: -1800, z: 4200,  r: 1500, peak: 1180, kind: "volcano", houses: 6,  hue: -8 },
  { id: "lilin",   name: "Lilin",        x: 3400,  z: 4600,  r: 780,  peak: 260, kind: "lighthouse", houses: 11, hue: 20 },
  { id: "pasir",   name: "Pasir Putih",  x: 900,   z: 6800,  r: 1100, peak: 90,  kind: "atoll",    houses: 22, hue: 34 },
  { id: "kembar",  name: "Kembar Dua",   x: -3200, z: 7600,  r: 860,  peak: 430, kind: "twin",     houses: 9,  hue: -16 },
  { id: "ombak",   name: "Ombak",        x: 2800,  z: 9400,  r: 700,  peak: 180, kind: "village",  houses: 26, hue: 8 },
  { id: "tanjung", name: "Tanjung Senja", x: -600, z: 11200, r: 1250, peak: 520, kind: "harbour",  houses: 41, hue: -24 },
  { id: "karang",  name: "Karang Sunyi", x: 5200,  z: 8200,  r: 480,  peak: 64,  kind: "reef",     houses: 0,  hue: 44 },
];

// Buoy landing lanes: centre, heading the pilot should land on (degrees), length/width in metres.
export const LANES = [
  { id: "lane-tumbak",  island: "tumbak",  name: "Tumbak Harbour Lane 09",  x: 0,     z: -1500, heading: 0,   length: 900, width: 90 },
  { id: "lane-sore",    island: "sore",    name: "Sore Kecil Lane 04",      x: 2600,  z: 700,   heading: 40,  length: 760, width: 80 },
  { id: "lane-lilin",   island: "lilin",   name: "Lilin Light Lane 36",     x: 3400,  z: 3400,  heading: 0,   length: 820, width: 84 },
  { id: "lane-pasir",   island: "pasir",   name: "Pasir Putih Lagoon 27",   x: 900,   z: 5400,  heading: 270, length: 980, width: 96 },
  { id: "lane-ombak",   island: "ombak",   name: "Ombak Lane 18",           x: 2800,  z: 8200,  heading: 180, length: 780, width: 80 },
  { id: "lane-tanjung", island: "tanjung", name: "Tanjung Senja Lane 36",   x: -600,  z: 9600,  heading: 0,   length: 1040, width: 100 },
];

export const PEOPLE = {
  mara:  { name: "Mara Voss",     role: "you, pilot of PK-DWN" },
  ilyas: { name: "Ilyas Rahman",  role: "Tumbak harbour master, 61" },
  sinta: { name: "Sinta Pramudya", role: "Sore Kecil schoolteacher" },
  bram:  { name: "Bram Kala",     role: "rival pilot, red Kestrel PK-BRM" },
  ayu:   { name: "Ayu Lestari",   role: "Lilin lighthouse keeper" },
  darto: { name: "Darto Wijaya",  role: "Pasir Putih fisherman, 4 boats" },
  nina:  { name: "Nina Hartono",  role: "Ombak clinic nurse" },
  rudi:  { name: "Rudi Saputra",  role: "Tanjung Senja post chief" },
};

// Each leg: ring gates in order (x, z, altitude metres, radius metres), then a landing lane.
// par = seconds Bram Kala flew it in 1987; cargo is what is actually in the mail sacks.
export const MISSIONS = [
  {
    id: "leg1", title: "Leg 1 — The Exam Papers",
    from: "Tumbak", to: "Sore Kecil", laneId: "lane-sore", parSeconds: 168,
    cargo: "214 exam papers, 3 kg of chalk, 1 birthday cake (fragile)",
    brief: "Sinta's class sits the island exam at 07:30 sharp. Thread 3 rings, then put PK-DWN on the Sore Kecil buoy lane before the cake melts.",
    rings: [
      { x: 700, z: 300, alt: 170, r: 52 }, { x: 1500, z: 800, alt: 230, r: 48 }, { x: 2150, z: 500, alt: 150, r: 46 },
    ],
    radio: [
      { who: "ilyas", text: "Mara, wind 040 at 9 knots. Cake is iced, clock is rude. Go." },
      { who: "sinta", text: "214 children, Mara. Not one has slept. Bring those papers." },
      { who: "bram", text: "168 seconds, Voss. I did it with a headwind and a hangover." },
    ],
    windFromDeg: 40, windKnots: 9, gustKnots: 4, startMinute: 5 * 60 + 42,
  },
  {
    id: "leg2", title: "Leg 2 — The Lighthouse Oil",
    from: "Sore Kecil", to: "Lilin", laneId: "lane-lilin", parSeconds: 196,
    cargo: "40 litres of lamp oil, 12 wicks, Ayu's wedding ring",
    brief: "Ayu's lamp burned its last litre at 03:17. Four rings past Gunung Bara's smoke, then land facing the light itself.",
    rings: [
      { x: 2900, z: 2200, alt: 260, r: 50 }, { x: 2400, z: 3100, alt: 340, r: 46 },
      { x: 3100, z: 3900, alt: 280, r: 44 }, { x: 3450, z: 3100, alt: 170, r: 46 },
    ],
    radio: [
      { who: "ayu", text: "Mara, the lamp is dark and 6 fishing boats are guessing. Hurry." },
      { who: "bram", text: "Careful by Bara. The smoke ate my left float in '85." },
      { who: "ilyas", text: "Ring is in the blue tin, Mara. Do not shake the blue tin." },
    ],
    windFromDeg: 310, windKnots: 13, gustKnots: 7, startMinute: 6 * 60 + 18,
  },
  {
    id: "leg3", title: "Leg 3 — Nets and Antibiotics",
    from: "Lilin", to: "Pasir Putih", laneId: "lane-pasir", parSeconds: 224,
    cargo: "9 fishing nets, 60 vials of antibiotics, 1 live goat (named Biscuit)",
    brief: "Darto's fleet lost its nets to the reef; the clinic lost its cold box. Five rings, a crosswind lagoon landing, and Biscuit hates turbulence.",
    rings: [
      { x: 2600, z: 5200, alt: 300, r: 48 }, { x: 1800, z: 5800, alt: 380, r: 44 },
      { x: 1200, z: 6400, alt: 300, r: 42 }, { x: 1500, z: 5600, alt: 200, r: 44 }, { x: 1250, z: 5300, alt: 130, r: 46 },
    ],
    radio: [
      { who: "darto", text: "Nine nets, Mara! My cousin owes me 400,000 rupiah if you land soft." },
      { who: "nina", text: "Those vials die above 8 degrees. You have 41 minutes of cold left." },
      { who: "bram", text: "The goat. Voss. Whatever you do, do not look at the goat." },
    ],
    windFromDeg: 90, windKnots: 16, gustKnots: 9, startMinute: 7 * 60 + 5,
  },
  {
    id: "leg4", title: "Leg 4 — The Clinic Run",
    from: "Pasir Putih", to: "Ombak", laneId: "lane-ombak", parSeconds: 241,
    cargo: "2 oxygen bottles, 1 incubator battery, 37 blood samples on ice",
    brief: "Nina's clinic has one baby, one battery at 11%, and no patience. Five rings between Kembar Dua's twin peaks, then the narrow Ombak lane.",
    rings: [
      { x: 1300, z: 7000, alt: 340, r: 46 }, { x: 2000, z: 7900, alt: 420, r: 42 },
      { x: 2700, z: 8600, alt: 330, r: 42 }, { x: 3100, z: 7900, alt: 220, r: 44 }, { x: 2850, z: 8550, alt: 140, r: 46 },
    ],
    radio: [
      { who: "nina", text: "Battery at 11 percent, Mara. That is 26 minutes. Fly like it." },
      { who: "bram", text: "241 seconds is mine. The twins took my wingtip paint, not my time." },
      { who: "ayu", text: "I lit the lamp for you at noon, Mara. First time in 19 years." },
    ],
    windFromDeg: 200, windKnots: 12, gustKnots: 11, startMinute: 8 * 60 + 12,
  },
  {
    id: "leg5", title: "Leg 5 — The Last Post Home",
    from: "Ombak", to: "Tanjung Senja", laneId: "lane-tanjung", parSeconds: 287,
    cargo: "1,042 letters, the harbour payroll, Bram's retirement medal",
    brief: "The whole archipelago's post, and a medal Bram swore he did not want. Six rings into the evening light, then the long lane home.",
    rings: [
      { x: 2000, z: 9600, alt: 360, r: 46 }, { x: 1100, z: 10200, alt: 460, r: 42 },
      { x: 200, z: 10600, alt: 380, r: 42 }, { x: -300, z: 9900, alt: 260, r: 44 },
      { x: -650, z: 10300, alt: 180, r: 46 }, { x: -600, z: 9450, alt: 130, r: 48 },
    ],
    radio: [
      { who: "rudi", text: "1,042 letters, Mara. Half the harbour is already on the pier." },
      { who: "bram", text: "That medal... fine. Fly it home gentle, Voss. 287 seconds." },
      { who: "ilyas", text: "Forty-one years of dawn post ends tonight. Make it a good one." },
    ],
    windFromDeg: 270, windKnots: 10, gustKnots: 6, startMinute: 17 * 60 + 38,
  },
];

export const TOTAL_RINGS = MISSIONS.reduce((sum, m) => sum + m.rings.length, 0); // 23
export const TOTAL_LETTERS = 1042;
export const HARBOUR_FOUNDED = 1946;

export function islandById(id) { return ISLANDS.find((i) => i.id === id); }
export function laneById(id) { return LANES.find((l) => l.id === id); }

// Deterministic hash noise so trees, sparkle and clouds sit still between frames and runs.
export function hashNoise(a, b) {
  let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function terrainHeightAt(x, z) {
  let best = 0;
  for (const isl of ISLANDS) {
    const dx = x - isl.x, dz = z - isl.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      const h = isl.peak * Math.pow(t, 1.6);
      if (h > best) best = h;
    }
  }
  return best;
}
