// mission-logic.js — the 5-leg campaign: ring scoring, radio cues, landing verdicts, Bram's par.
// One complete incident per leg: named cargo, named voices, a clock with a rival's name on it.

import { MISSIONS, laneById } from "./world-data.js";
import { createPlaneState, landingGrade } from "./flight-model.js";

// Airborne starts, already trimmed toward the first ring so every leg opens flying.
const LEG_STARTS = [
  { x: -350, z: -950, alt: 185, heading: 34, speedKnots: 98, throttle: 0.66 },
  { x: 2550, z: 1150, alt: 240, heading: 18, speedKnots: 100, throttle: 0.68 },
  { x: 3550, z: 4050, alt: 300, heading: 292, speedKnots: 102, throttle: 0.68 },
  { x: 1050, z: 6250, alt: 320, heading: 52, speedKnots: 104, throttle: 0.7 },
  { x: 3050, z: 8850, alt: 360, heading: 308, speedKnots: 106, throttle: 0.7 },
];

export function createCampaign() {
  const game = {
    screen: "menu",           // menu | briefing | flying | paused | legComplete | crash | campaign
    missionIndex: 0,
    mission: MISSIONS[0],
    lane: laneById(MISSIONS[0].laneId),
    plane: createPlaneState(LEG_STARTS[0]),
    ringIndex: 0,
    phase: "rings",           // rings | land
    score: 0,
    legScoreStart: 0,
    legTime: 0,
    minuteOfDay: MISSIONS[0].startMinute,
    viewMode: "chase",
    radio: null,
    radioQueue: [],
    flash: null,
    lastResult: null,
    landingRoll: null,
    totalOdometer: 0,
    stallHornAt: 0,
  };
  return game;
}

export function startLeg(game, missionIndex, keepScore = true) {
  game.missionIndex = missionIndex;
  game.mission = MISSIONS[missionIndex];
  game.lane = laneById(game.mission.laneId);
  const hullCarry = keepScore && missionIndex > 0 ? Math.min(100, game.plane.hull + 14) : 100;
  game.plane = createPlaneState(LEG_STARTS[missionIndex]);
  game.plane.hull = hullCarry;
  game.ringIndex = 0;
  game.phase = "rings";
  game.legTime = 0;
  game.legScoreStart = game.score;
  game.minuteOfDay = game.mission.startMinute;
  game.landingRoll = null;
  game.flash = null;
  game.radioQueue = game.mission.radio.map((line, i) => ({
    who: line.who, text: line.text, atSeconds: [1.2, 16, 34][i] ?? 50,
  }));
  game.radio = null;
  game.screen = "flying";
}

export function queueRadio(game, who, text, delaySeconds, nowSeconds) {
  game.radioQueue.push({ who, text, atSeconds: game.legTime + delaySeconds });
  game.radioQueue.sort((a, b) => a.atSeconds - b.atSeconds);
}

export function updateRadio(game, nowSeconds, audio) {
  if (game.radioQueue.length && game.legTime >= game.radioQueue[0].atSeconds) {
    const line = game.radioQueue.shift();
    game.radio = { who: line.who, text: line.text, until: nowSeconds + 7.5 };
    audio?.radioSquelch();
  }
}

export function flashMessage(game, text, sub, nowSeconds, colour = "#ffc93c") {
  game.flash = { text, sub, until: nowSeconds + 2.6, colour };
}

// Returns an event object when the active ring is threaded this frame, else null.
export function checkRingGate(game, nowSeconds) {
  if (game.phase !== "rings") return null;
  const ring = game.mission.rings[game.ringIndex];
  if (!ring) return null;
  const dx = game.plane.x - ring.x, dz = game.plane.z - ring.z, dy = game.plane.alt - ring.alt;
  const dist3d = Math.sqrt(dx * dx + dz * dz + dy * dy);
  if (dist3d > ring.r) return null;
  const centreFactor = 1 - dist3d / ring.r;             // 1 = dead centre
  const points = Math.round(600 + centreFactor * 450);
  game.score += points;
  game.ringIndex += 1;
  const done = game.ringIndex >= game.mission.rings.length;
  if (done) {
    game.phase = "land";
    flashMessage(game, "ALL RINGS THREADED", `Now land on ${game.lane.name} — heading ${String(game.lane.heading).padStart(3, "0")}°`, nowSeconds, "#38e07a");
    queueRadio(game, "ilyas", `Clean through, Mara. ${game.lane.name}, wind is yours to judge.`, 1.5, nowSeconds);
  } else {
    flashMessage(game, centreFactor > 0.72 ? "DEAD CENTRE!" : `RING ${game.ringIndex} THREADED`,
      `+${points.toLocaleString("en-US")} pts · ${game.mission.rings.length - game.ringIndex} to go`, nowSeconds);
    if (game.ringIndex === Math.ceil(game.mission.rings.length / 2)) {
      queueRadio(game, "bram", "Halfway, Voss. I can hear my par time sweating.", 2, nowSeconds);
    }
  }
  return { points, centreFactor, done };
}

export function planeInsideLane(game, slackMetres = 0) {
  const lane = game.lane;
  const hRad = lane.heading * Math.PI / 180;
  const dx = game.plane.x - lane.x, dz = game.plane.z - lane.z;
  const along = dx * Math.sin(hRad) + dz * Math.cos(hRad);
  const across = dx * Math.cos(hRad) - dz * Math.sin(hRad);
  return Math.abs(along) <= lane.length / 2 + slackMetres && Math.abs(across) <= lane.width / 2 + slackMetres;
}

// Watches the touchdown roll; returns the leg result once PK-DWN slows inside the lane.
export function checkLanding(game, nowSeconds, audio) {
  const plane = game.plane;
  if (game.phase !== "land" || plane.crashed) return null;
  if (plane.onWater && !game.landingRoll && planeInsideLane(game, 60) && plane.speedKnots < 86) {
    game.landingRoll = {
      grade: landingGrade(plane, game.lane),
      touchdownSpeed: Math.round(plane.speedKnots),
    };
    audio?.touchdownSoft();
    flashMessage(game, "TOUCHDOWN", `${game.landingRoll.grade.word} · brake with B and stay in the buoys`, nowSeconds, "#5fe3c8");
  }
  if (game.landingRoll && plane.onWater && plane.speedKnots < 13 && planeInsideLane(game, 140)) {
    const landing = game.landingRoll.grade;
    const ringPoints = game.score - game.legScoreStart;
    const timeBonus = Math.round((game.mission.parSeconds - game.legTime) * 18);
    const fuelBonus = Math.round(plane.fuelLitres * 6);
    game.score += landing.score + timeBonus + fuelBonus;
    game.totalOdometer += plane.odometerMetres;
    game.lastResult = { landing, ringPoints, timeBonus, fuelBonus, legTime: game.legTime };
    game.screen = game.missionIndex >= MISSIONS.length - 1 ? "campaign" : "legComplete";
    audio?.fanfare();
    return game.lastResult;
  }
  if (game.landingRoll && !plane.onWater && plane.alt > 26) {
    // Went around: the grade is void, the lane is still there, Bram is still watching.
    game.landingRoll = null;
    flashMessage(game, "GOING AROUND", "Full power, climb out, come back slower", nowSeconds, "#ffb03a");
  }
  return null;
}

export function handleFlightEvents(game, events, nowSeconds, audio) {
  for (const ev of events) {
    if (ev === "hard-landing") {
      audio?.splashHard();
      flashMessage(game, "HARD ARRIVAL", `Hull now ${Math.round(game.plane.hull)}% — Ilyas felt that in Tumbak`, nowSeconds, "#ff9a5c");
    } else if (ev === "fuel-empty") {
      queueRadio(game, "ilyas", "Mara? Your engine just went quiet on my radio. Glide, girl.", 0.5, nowSeconds);
    } else if (ev === "crash-land" || ev === "crash-water") {
      audio?.crashThud();
      game.screen = "crash";
    }
  }
  if (game.plane.stallWarning && !game.plane.onWater && nowSeconds - game.stallHornAt > 0.85) {
    game.stallHornAt = nowSeconds;
    audio?.stallHorn();
  }
}
