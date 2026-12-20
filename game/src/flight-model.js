// flight-model.js — Kestrel K-7 seaplane physics: throttle, bank, stall, gusts, fuel, hull.
// Arcade-honest: speed answers throttle, turns cost altitude, slow flight stalls, water forgives once.

import { terrainHeightAt } from "./world-data.js";

export const KNOTS_TO_MS = 0.514444;
export const METRES_TO_FEET = 3.28084;

export function createPlaneState(start) {
  return {
    x: start.x, z: start.z, alt: start.alt,          // metres; alt above sea level
    heading: start.heading,                            // degrees, 0 = north, clockwise
    pitch: 0, bank: 0,                                // degrees; pitch up positive, bank right positive
    speedKnots: start.speedKnots ?? 92,
    throttle: start.throttle ?? 0.62,                  // 0..1
    verticalMs: 0,
    fuelLitres: 118, fuelCapacity: 118,
    hull: 100,                                         // percent; floats and pride
    onWater: false, crashed: false, crashReason: "",
    stallWarning: false, gustMs: 0, turbulence: 0,
    propRpm: 1850, odometerMetres: 0,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function wrapDegrees(d) { return ((d % 360) + 360) % 360; }
export function angleDeltaDeg(from, to) {
  let d = wrapDegrees(to - from);
  return d > 180 ? d - 360 : d;
}

// input: { pitchAxis -1..1 (pull up positive), rollAxis -1..1 (right positive), throttleDelta, brake }
export function stepFlight(plane, input, env, dt) {
  if (plane.crashed) return [];
  const events = [];
  const speedMs = plane.speedKnots * KNOTS_TO_MS;

  // Throttle lever moves at a human pace; engine answers with lag.
  plane.throttle = clamp(plane.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const targetRpm = 620 + plane.throttle * 1980;
  plane.propRpm += (targetRpm - plane.propRpm) * Math.min(1, dt * 1.7);
  if (plane.fuelLitres <= 0) { plane.throttle = 0; plane.propRpm = Math.max(0, plane.propRpm - dt * 900); }

  // Control authority grows with airspeed: at 45 kt the yoke is soup, at 120 kt it bites.
  const authority = clamp((plane.speedKnots - 38) / 62, 0.12, 1.15);
  const targetBank = input.rollAxis * 52;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * (2.2 * authority + 0.4));
  const targetPitch = input.pitchAxis * 17;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * (1.9 * authority + 0.35));

  // Coordinated turn: bank turns the nose, harder bank at low speed turns tighter.
  const turnRateDeg = (Math.tan(plane.bank * Math.PI / 180) * 9.81) / Math.max(18, speedMs) * 180 / Math.PI;
  plane.heading = wrapDegrees(plane.heading + turnRateDeg * dt * 0.82);

  // Energy: throttle adds, drag and climbing spend, diving refunds.
  const thrustAccel = plane.throttle * 3.1 * (plane.fuelLitres > 0 ? 1 : 0);
  // Drag tuned so 66% throttle cruises at 104 kt, full power reaches 128 kt,
  // and a 30% approach settles near 70 kt — the numbers on the briefing card.
  const dragAccel = 0.00019 * plane.speedKnots * plane.speedKnots + Math.abs(plane.bank) * 0.003;
  const gravityAccel = -Math.sin(plane.pitch * Math.PI / 180) * 9.81 * 0.62;
  plane.speedKnots = clamp(plane.speedKnots + (thrustAccel - dragAccel + gravityAccel) * dt * 1.944, 0, 168);
  if (input.brake) plane.speedKnots = Math.max(0, plane.speedKnots - dt * 26);

  // Stall: below 54 kt with the nose up, the wing quits and the nose drops by itself.
  plane.stallWarning = plane.speedKnots < 58 && !plane.onWater;
  const liftFactor = clamp((plane.speedKnots - 46) / 34, 0, 1);
  let climbMs = Math.sin(plane.pitch * Math.PI / 180) * speedMs * liftFactor;
  if (plane.speedKnots < 54 && !plane.onWater) {
    climbMs -= (54 - plane.speedKnots) * 0.34;
    plane.pitch -= dt * 14;
    if (plane.speedKnots < 47) events.push("stall-drop");
  }
  // Banking bleeds lift: a steep turn sinks unless the pilot pulls.
  climbMs -= Math.max(0, Math.abs(plane.bank) - 24) * 0.055;

  // Wind gusts: layered sine weather, stronger near the volcano and at low altitude.
  const t = env.timeSeconds;
  const gust = Math.sin(t * 0.9 + plane.x * 0.0011) * 0.6 + Math.sin(t * 2.37 + plane.z * 0.0017) * 0.4;
  plane.gustMs = gust * env.gustKnots * KNOTS_TO_MS;
  plane.turbulence = Math.abs(gust) * env.gustKnots / 12;
  climbMs += plane.gustMs * 0.55;

  // Ground effect: within a wingspan of the water the cushion softens the sink,
  // which is why a good flare floats the last 40 metres into the buoys.
  if (!plane.onWater && terrainHeightAt(plane.x, plane.z) < 6 && plane.alt < 14 && plane.speedKnots > 52) {
    climbMs *= 0.55;
    plane.speedKnots = Math.max(0, plane.speedKnots - dt * 2.2);
  }
  plane.verticalMs = climbMs;
  plane.alt += climbMs * dt;

  // Ground track: heading plus wind drift.
  const hRad = plane.heading * Math.PI / 180;
  const windRad = (env.windFromDeg + 180) * Math.PI / 180;
  const windMs = env.windKnots * KNOTS_TO_MS;
  const vx = Math.sin(hRad) * speedMs + Math.sin(windRad) * windMs;
  const vz = Math.cos(hRad) * speedMs + Math.cos(windRad) * windMs;
  plane.x += vx * dt;
  plane.z += vz * dt;
  plane.odometerMetres += speedMs * dt;

  // Fuel burn: 38 litres an hour at cruise, 61 at full throttle, scaled for game time.
  if (plane.fuelLitres > 0) {
    plane.fuelLitres = Math.max(0, plane.fuelLitres - dt * (0.010 + plane.throttle * plane.throttle * 0.030) * 3.2);
    if (plane.fuelLitres === 0) events.push("fuel-empty");
  }

  // Surface contact: water is a runway, land is a wall, steep water is a crash.
  const ground = terrainHeightAt(plane.x, plane.z);
  const floor = Math.max(0, ground);
  if (plane.alt <= floor + 0.4) {
    plane.alt = floor + 0.4;
    if (ground > 6) {
      plane.crashed = true;
      plane.crashReason = "You flew PK-DWN into the hillside. The mail is confetti.";
      events.push("crash-land");
    } else if (plane.verticalMs < -7.5 || Math.abs(plane.bank) > 34) {
      plane.crashed = true;
      plane.crashReason = plane.verticalMs < -7.5
        ? "You hit the water at " + Math.abs(Math.round(plane.verticalMs * 196.85)) + " ft/min. The floats folded like deckchairs."
        : "A wingtip caught the swell and cartwheeled the Postbird.";
      events.push("crash-water");
    } else {
      if (!plane.onWater && plane.verticalMs < -3.4) {
        plane.hull = Math.max(0, plane.hull - Math.round((-plane.verticalMs - 3.4) * 7));
        events.push("hard-landing");
      }
      plane.onWater = true;
      plane.pitch *= Math.max(0, 1 - dt * 3);
      plane.bank *= Math.max(0, 1 - dt * 3);
      plane.speedKnots = Math.max(0, plane.speedKnots - dt * (input.brake ? 34 : 9));
      if (plane.speedKnots > 58 && plane.throttle > 0.55) { plane.onWater = false; plane.alt += dt * 6; }
    }
  } else if (plane.alt > floor + 3) {
    plane.onWater = false;
  }

  // Ceiling and world edge keep the story inside the archipelago.
  plane.alt = Math.min(plane.alt, 2400);
  plane.x = clamp(plane.x, -7000, 9000);
  plane.z = clamp(plane.z, -4500, 15000);
  return events;
}

export function landingGrade(plane, lane) {
  // Score a touchdown: sink rate, speed, heading alignment, distance from lane centre line.
  const sinkFpm = Math.abs(Math.min(0, plane.verticalMs)) * 196.85;
  const headingError = Math.abs(angleDeltaDeg(plane.heading, lane.heading));
  const hRad = lane.heading * Math.PI / 180;
  const dx = plane.x - lane.x, dz = plane.z - lane.z;
  const along = dx * Math.sin(hRad) + dz * Math.cos(hRad);
  const across = Math.abs(dx * Math.cos(hRad) - dz * Math.sin(hRad));
  let score = 1000;
  score -= Math.max(0, sinkFpm - 120) * 0.9;
  score -= Math.max(0, plane.speedKnots - 62) * 9;
  score -= headingError * 7;
  score -= Math.max(0, across - lane.width / 2) * 4;
  score -= Math.max(0, Math.abs(along) - lane.length / 2) * 1.2;
  score = Math.max(0, Math.round(score));
  const word = score >= 880 ? "GREASED IT" : score >= 700 ? "SMOOTH" : score >= 480 ? "FIRM" : score >= 240 ? "HEAVY" : "ARRIVAL, TECHNICALLY";
  return { score, word, sinkFpm: Math.round(sinkFpm), headingError: Math.round(headingError), acrossMetres: Math.round(across), alongMetres: Math.round(along) };
}
