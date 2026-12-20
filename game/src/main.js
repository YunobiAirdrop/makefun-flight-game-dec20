// main.js — DAWN POST boot, frame loop, screen flow, and screenshot poses (?shot=dawn etc.).
// Keyboard + mouse, fully offline: every file this page loads lives under game/.

import { MISSIONS, laneById } from "./world-data.js";
import { stepFlight, angleDeltaDeg } from "./flight-model.js";
import { InputControls } from "./input-controls.js";
import { AudioEngine } from "./audio-engine.js";
import {
  createCampaign, startLeg, updateRadio, checkRingGate, checkLanding,
  handleFlightEvents, flashMessage, queueRadio,
} from "./mission-logic.js";
import { makeProjector, drawSky, drawClouds, drawSea, drawIslands, drawBirds, drawHorizonHaze } from "./render-terrain.js";
import { drawRingGates, drawAllLanes, drawRivalPlane, drawMovingBoats } from "./render-gates.js";
import { drawChasePlane, drawCockpit, drawPlaneShadow } from "./render-aircraft.js";
import {
  drawCompassTape, drawFlightTapes, drawMissionCard, drawScoreCard,
  drawThrottleAndFuel, drawRadioBox, drawMinimap, drawTargetMarker, drawWarnings, drawAttitudeBall,
} from "./render-hud.js";
import {
  BUTTONS, pointInButton, drawTitleScreen, drawBriefingScreen,
  drawLegCompleteScreen, drawCrashScreen, drawCampaignCompleteScreen, drawPauseScreen,
} from "./render-screens.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const input = new InputControls(canvas);
const audio = new AudioEngine();
const game = createCampaign();

const params = new URLSearchParams(window.location.search);
const shotPose = params.get("shot");
let timeSeconds = 0;
let lastTimestamp = null;
let announcedScreen = "";

function announce(text) {
  if (statusEl && text !== announcedScreen) { announcedScreen = text; statusEl.textContent = text; }
}

// Screenshot poses: real game state, frozen flight, live water/prop/strobes. Used for screenshots/.
function applyShotPose(name) {
  const poses = {
    dawn: () => {
      startLeg(game, 0, false);
      Object.assign(game.plane, { x: 548, z: -197, alt: 146, heading: 17, pitch: 4, bank: -8, speedKnots: 104, throttle: 0.72, fuelLitres: 104, verticalMs: 2.4, propRpm: 2210 });
      game.score = 0; game.legTime = 41; game.minuteOfDay = 374;
      game.radio = { who: "sinta", text: "214 children, Mara. Not one has slept. Bring those papers.", until: 1e9 };
    },
    cockpit: () => {
      startLeg(game, 1, false);
      game.viewMode = "cockpit";
      game.ringIndex = 1; game.score = 1012; game.legTime = 74;
      Object.assign(game.plane, { x: -150, z: 1650, alt: 640, heading: 324, pitch: 2, bank: 7, speedKnots: 108, throttle: 0.74, fuelLitres: 88, verticalMs: 1.8, propRpm: 2280 });
      game.minuteOfDay = 402;
      game.radio = { who: "ayu", text: "Mara, the lamp is dark and 6 fishing boats are guessing. Hurry.", until: 1e9 };
    },
    landing: () => {
      startLeg(game, 0, false);
      game.ringIndex = 3; game.phase = "land"; game.score = 2846; game.legTime = 151;
      Object.assign(game.plane, { x: 2302, z: 141, alt: 54, heading: 36, pitch: -4, bank: 3, speedKnots: 67, throttle: 0.3, fuelLitres: 79, verticalMs: -2.6, propRpm: 1420 });
      game.minuteOfDay = 386;
      game.radio = { who: "bram", text: "168 seconds, Voss. Lane's yours. Don't grease it better than me.", until: 1e9 };
    },
    evening: () => {
      startLeg(game, 4, false);
      game.ringIndex = 1; game.score = 17440; game.legTime = 96;
      Object.assign(game.plane, { x: 1373, z: 9556, alt: 392, heading: 337, pitch: 4, bank: -13, speedKnots: 112, throttle: 0.78, fuelLitres: 63, verticalMs: 3.1, propRpm: 2360 });
      game.minuteOfDay = 1064;
      game.radio = { who: "rudi", text: "1,042 letters, Mara. Half the harbour is already on the pier.", until: 1e9 };
    },
    menu: () => { game.screen = "menu"; game.minuteOfDay = 352; },
  };
  if (poses[name]) { poses[name](); return true; }
  return false;
}
const frozenPose = shotPose ? applyShotPose(shotPose) : false;

function beginCampaign() {
  game.score = 0;
  game.totalOdometer = 0;
  startLeg(game, 0, false);
  game.screen = "briefing";
  announce("Leg 1 briefing. Press Enter to take off.");
}

function advanceFromBriefing() {
  startLeg(game, game.missionIndex, game.missionIndex > 0);
  announce(`${game.mission.title}. Thread ${game.mission.rings.length} rings, then land.`);
}

function handleScreenInput() {
  const click = input.consumeClick();
  if (click) audio.ensureStarted();
  if (input.consumePress("m")) {
    const muted = audio.toggleMute();
    flashMessage(game, muted ? "SOUND OFF" : "SOUND ON", "", timeSeconds, "#5fe3c8");
  }
  switch (game.screen) {
    case "menu":
      if (input.consumePress("enter") || pointInButton(click, BUTTONS.start)) beginCampaign();
      break;
    case "briefing":
      if (input.consumePress("enter") || pointInButton(click, BUTTONS.next)) advanceFromBriefing();
      break;
    case "flying":
      if (input.consumePress("c")) {
        game.viewMode = game.viewMode === "chase" ? "cockpit" : "chase";
        flashMessage(game, game.viewMode === "cockpit" ? "COCKPIT VIEW" : "CHASE VIEW", "", timeSeconds, "#5fe3c8");
      }
      if (input.consumePress("p")) game.screen = "paused";
      if (input.consumePress("r")) { game.score = game.legScoreStart; startLeg(game, game.missionIndex, game.missionIndex > 0); }
      break;
    case "paused":
      if (input.consumePress("p") || input.consumePress("enter") || pointInButton(click, BUTTONS.resume)) game.screen = "flying";
      if (input.consumePress("r")) { game.score = game.legScoreStart; startLeg(game, game.missionIndex, game.missionIndex > 0); }
      break;
    case "legComplete":
      if (input.consumePress("enter") || pointInButton(click, BUTTONS.next)) {
        startLeg(game, game.missionIndex + 1, true);
        game.screen = "briefing";
      }
      break;
    case "crash":
      if (input.consumePress("r") || input.consumePress("enter") || pointInButton(click, BUTTONS.retry)) {
        game.score = game.legScoreStart;
        startLeg(game, game.missionIndex, game.missionIndex > 0);
      }
      break;
    case "campaign":
      if (input.consumePress("r") || input.consumePress("enter") || pointInButton(click, BUTTONS.retry)) beginCampaign();
      break;
  }
  // Any key also wakes the audio context (browser autoplay rules).
  if (input.keys.size > 0) audio.ensureStarted();
}

function stepGame(dt) {
  if (game.screen !== "flying" || frozenPose) return;
  const axes = input.readAxes(dt);
  game.lastAxes = axes;
  const env = {
    windFromDeg: game.mission.windFromDeg,
    windKnots: game.mission.windKnots,
    gustKnots: game.mission.gustKnots,
    timeSeconds,
  };
  const events = stepFlight(game.plane, axes, env, dt);
  game.legTime += dt;
  game.minuteOfDay = game.mission.startMinute + game.legTime / 9; // 1 game minute per 9 real seconds
  handleFlightEvents(game, events, timeSeconds, audio);
  updateRadio(game, timeSeconds, audio);
  const ringEvent = checkRingGate(game, timeSeconds);
  if (ringEvent) audio.ringChime(ringEvent.centreFactor > 0.72);
  checkLanding(game, timeSeconds, audio);
  audio.updateEngine(game.plane.propRpm, game.plane.speedKnots, game.plane.onWater);
  if (game.screen === "flying") {
    announce(`${game.mission.title}, ${Math.round(game.plane.alt * 3.28084)} feet, ${Math.round(game.plane.speedKnots)} knots, heading ${Math.round(game.plane.heading)} degrees.`);
  }
}

function render() {
  const plane = game.plane;
  const projector = makeProjector(plane);
  const pal = drawSky(ctx, plane, game.minuteOfDay, timeSeconds);
  drawClouds(ctx, plane, projector, timeSeconds);
  drawSea(ctx, plane, projector, pal, game.minuteOfDay, timeSeconds);
  drawHorizonHaze(ctx, projector);
  drawIslands(ctx, plane, projector, game.minuteOfDay, timeSeconds);
  drawAllLanes(ctx, game.phase === "land" ? game.lane.id : null, projector, timeSeconds);
  drawMovingBoats(ctx, projector, timeSeconds);
  drawRingGates(ctx, game.mission.rings, game.phase === "land" ? game.mission.rings.length : game.ringIndex, projector, timeSeconds);
  drawRivalPlane(ctx, game.mission, projector, timeSeconds);
  drawBirds(ctx, plane, projector, timeSeconds);

  if (game.viewMode === "cockpit" && game.screen !== "menu") {
    drawCockpit(ctx, plane, timeSeconds, game.lastAxes);
  } else {
    drawPlaneShadow(ctx, plane, projector);
    drawChasePlane(ctx, plane, timeSeconds);
  }

  if (game.screen !== "menu") {
    const bearing = drawTargetMarker(ctx, game, projector, timeSeconds);
    drawCompassTape(ctx, plane, bearing);
    drawFlightTapes(ctx, plane);
    drawMissionCard(ctx, game);
    drawScoreCard(ctx, game);
    drawThrottleAndFuel(ctx, plane);
    drawMinimap(ctx, game);
    drawRadioBox(ctx, game, timeSeconds);
    if (game.viewMode !== "cockpit") drawAttitudeBall(ctx, plane);
    drawWarnings(ctx, game, timeSeconds);
  }

  switch (game.screen) {
    case "menu": drawTitleScreen(ctx, game, input.mousePos); break;
    case "briefing": drawBriefingScreen(ctx, game, input.mousePos); break;
    case "paused": drawPauseScreen(ctx, input.mousePos); break;
    case "legComplete": drawLegCompleteScreen(ctx, game, input.mousePos); break;
    case "crash": drawCrashScreen(ctx, game, input.mousePos); break;
    case "campaign": drawCampaignCompleteScreen(ctx, game, input.mousePos); break;
  }
}

function frame(timestamp) {
  if (lastTimestamp === null) lastTimestamp = timestamp;
  const dt = Math.min(0.05, Math.max(0.0001, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  timeSeconds += dt;
  handleScreenInput();
  stepGame(dt);
  render();
  requestAnimationFrame(frame);
}

// Menu backdrop: PK-DWN cruising toward Sore Kecil at first light.
if (!frozenPose) {
  startLeg(game, 0, false);
  game.screen = "menu";
  game.minuteOfDay = 352;
  Object.assign(game.plane, { x: -260, z: -620, alt: 196, heading: 39, pitch: 3, bank: -9, speedKnots: 104, throttle: 0.72 });
}
announce("Dawn Post. Press Enter to start the seaplane mail run.");
requestAnimationFrame(frame);

// Exposed for local playtesting and screenshot tooling; the game itself never reads it.
window.__dawnPost = { game, startLeg, MISSIONS, laneById, angleDeltaDeg, queueRadio };
