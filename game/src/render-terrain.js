// render-terrain.js — sky by time of day, glittering sea, and the 9 islands of the Kala Archipelago.
// One projector turns world metres into screen pixels; every renderer shares it so the world agrees.

import { ISLANDS, hashNoise } from "./world-data.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

export function makeProjector(plane) {
  const hRad = plane.heading * Math.PI / 180;
  const sinH = Math.sin(hRad), cosH = Math.cos(hRad);
  const horizon = 338 + plane.pitch * 6.4;
  const tilt = -plane.bank * 0.52 * Math.PI / 180;
  const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  const focal = 780;
  function project(x, z, alt) {
    const dx = x - plane.x, dz = z - plane.z;
    const fwd = dx * sinH + dz * cosH;
    const right = dx * cosH - dz * sinH;
    if (fwd < 6) return null;
    const scale = focal / fwd;
    let sx = 640 + right * scale;
    let sy = horizon - (alt - plane.alt) * scale;
    const ox = sx - 640, oy = sy - 360;
    sx = 640 + ox * cosT - oy * sinT;
    sy = 360 + ox * sinT + oy * cosT;
    return { x: sx, y: sy, scale, fwd, right, dist: Math.sqrt(dx * dx + dz * dz) };
  }
  return { project, horizon, focal };
}

// Sky palettes keyed by minute of day: pre-dawn, sunrise, morning, noon, afternoon, sunset, dusk.
const SKY_KEYS = [
  { min: 320, top: [24, 32, 66], mid: [96, 74, 110], low: [232, 122, 84], sea: [22, 52, 78], seaLow: [10, 30, 52], sun: [255, 166, 88] },
  { min: 365, top: [52, 86, 150], mid: [240, 150, 110], low: [255, 196, 120], sea: [28, 96, 128], seaLow: [14, 52, 86], sun: [255, 196, 110] },
  { min: 500, top: [64, 132, 205], mid: [150, 200, 232], low: [224, 238, 240], sea: [24, 116, 150], seaLow: [12, 66, 104], sun: [255, 240, 200] },
  { min: 760, top: [44, 118, 204], mid: [132, 196, 238], low: [214, 240, 246], sea: [18, 122, 158], seaLow: [10, 70, 112], sun: [255, 248, 220] },
  { min: 1010, top: [58, 104, 182], mid: [236, 168, 116], low: [255, 206, 140], sea: [26, 100, 134], seaLow: [14, 56, 92], sun: [255, 190, 104] },
  { min: 1085, top: [40, 52, 104], mid: [214, 108, 96], low: [255, 158, 92], sea: [24, 66, 98], seaLow: [12, 38, 66], sun: [255, 150, 80] },
  { min: 1160, top: [16, 24, 54], mid: [70, 58, 96], low: [168, 92, 84], sea: [16, 40, 64], seaLow: [8, 24, 44], sun: [240, 120, 76] },
];

export function skyPalette(minuteOfDay) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (minuteOfDay >= SKY_KEYS[i].min && minuteOfDay <= SKY_KEYS[i + 1].min) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = Math.max(0, Math.min(1, (minuteOfDay - a.min) / Math.max(1, b.min - a.min)));
  const mix = (ca, cb) => ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
  return {
    top: css(mix(a.top, b.top)), mid: css(mix(a.mid, b.mid)), low: css(mix(a.low, b.low)),
    sea: css(mix(a.sea, b.sea)), seaLow: css(mix(a.seaLow, b.seaLow)), sun: css(mix(a.sun, b.sun)),
    sunRgb: mix(a.sun, b.sun),
  };
}

export function drawSky(ctx, plane, minuteOfDay, timeSeconds) {
  const pal = skyPalette(minuteOfDay);
  const grad = ctx.createLinearGradient(0, 0, 0, 470);
  grad.addColorStop(0, pal.top); grad.addColorStop(0.55, pal.mid); grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Early stars fade as the sun climbs.
  const starAlpha = Math.max(0, 0.75 - Math.max(0, minuteOfDay - 330) / 90);
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha})`;
    for (let i = 0; i < 90; i++) {
      const sx = hashNoise(i, 7) * VIEW_W, sy = hashNoise(i, 13) * 250;
      const tw = 0.6 + 0.4 * Math.sin(timeSeconds * 2 + i);
      ctx.globalAlpha = starAlpha * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun: azimuth swings east (morning) to west (evening); elevation follows the clock.
  const dayT = (minuteOfDay - 350) / (1100 - 350);
  const sunAzimuth = 85 + dayT * 190;
  const rel = ((sunAzimuth - plane.heading + 540) % 360) - 180;
  const sunElev = Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI);
  const horizon = 338 + plane.pitch * 6.4;
  if (Math.abs(rel) < 78) {
    const sx = 640 + Math.tan(rel * Math.PI / 180) * 780;
    const sy = horizon - 26 - sunElev * 300;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 230);
    glow.addColorStop(0, `rgba(${pal.sunRgb[0]},${pal.sunRgb[1]},${pal.sunRgb[2]},0.85)`);
    glow.addColorStop(0.25, `rgba(${pal.sunRgb[0]},${pal.sunRgb[1]},${pal.sunRgb[2]},0.30)`);
    glow.addColorStop(1, "rgba(255,180,100,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 240, sy - 240, 480, 480);
    ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fillStyle = pal.sun; ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy, 23, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,252,238,0.95)"; ctx.fill();
  }
  return pal;
}

export function drawClouds(ctx, plane, projector, timeSeconds) {
  // 46 deterministic cloud banks drifting slowly east; drawn far to near as soft puffs.
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    const cx = (hashNoise(i, 31) * 16000 - 5000) + (timeSeconds * 3.2 % 900);
    const cz = hashNoise(i, 47) * 17000 - 2500;
    const alt = 620 + hashNoise(i, 59) * 780;
    const p = projector.project(cx, cz, alt);
    if (p && p.fwd > 500 && p.fwd < 15000) clouds.push({ p, i, size: 240 + hashNoise(i, 61) * 420 });
  }
  clouds.sort((a, b) => b.p.fwd - a.p.fwd);
  for (const c of clouds) {
    const w = c.size * c.p.scale, h = w * 0.30;
    if (w < 14 || c.p.x < -w || c.p.x > VIEW_W + w) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0.16, Math.min(0.82, 2600 / c.p.fwd));
    for (let puff = 0; puff < 6; puff++) {
      const px = c.p.x + (hashNoise(c.i, puff + 70) - 0.5) * w * 0.9;
      const py = c.p.y + (hashNoise(c.i, puff + 90) - 0.5) * h * 0.7;
      const pr = w * (0.16 + hashNoise(c.i, puff + 110) * 0.15);
      const g = ctx.createRadialGradient(px, py - pr * 0.3, pr * 0.1, px, py, pr);
      g.addColorStop(0, "rgba(255,246,236,0.95)");
      g.addColorStop(0.65, "rgba(248,226,214,0.55)");
      g.addColorStop(1, "rgba(240,210,205,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawSea(ctx, plane, projector, pal, minuteOfDay, timeSeconds) {
  const horizon = projector.horizon;
  const grad = ctx.createLinearGradient(0, horizon - 6, 0, VIEW_H);
  grad.addColorStop(0, pal.low);
  grad.addColorStop(0.10, pal.sea);
  grad.addColorStop(1, pal.seaLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, Math.max(0, horizon - 6), VIEW_W, VIEW_H);

  // Sparkle field: hashed glints on a 170 m grid around the plane, twinkling with time.
  const grid = 170;
  const gx0 = Math.floor((plane.x - 5200) / grid), gx1 = Math.floor((plane.x + 5200) / grid);
  const gz0 = Math.floor((plane.z - 5200) / grid), gz1 = Math.floor((plane.z + 5200) / grid);
  ctx.lineCap = "round";
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const jx = gx * grid + hashNoise(gx, gz) * grid;
      const jz = gz * grid + hashNoise(gz, gx + 5) * grid;
      const p = projector.project(jx, jz, 0);
      if (!p || p.fwd < 60 || p.fwd > 6200 || p.x < -20 || p.x > VIEW_W + 20 || p.y > VIEW_H) continue;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSeconds * 1.7 + hashNoise(gx, gz + 9) * 19));
      const len = Math.max(2, Math.min(26, 900 / p.fwd));
      ctx.strokeStyle = `rgba(255,236,200,${(0.22 * twinkle * Math.min(1, 2400 / p.fwd)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 130 / p.fwd);
      ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
    }
  }

  // Swell lines sweeping under the floats at low altitude sell the speed.
  if (plane.alt < 260) {
    ctx.strokeStyle = "rgba(220,244,250,0.20)";
    for (let i = 0; i < 14; i++) {
      const ahead = 140 + i * 130 + ((timeSeconds * 46 + i * 37) % 130);
      const hRad = plane.heading * Math.PI / 180;
      const cx = plane.x + Math.sin(hRad) * ahead, cz = plane.z + Math.cos(hRad) * ahead;
      const left = projector.project(cx - Math.cos(hRad) * 420, cz + Math.sin(hRad) * 420, 0);
      const right = projector.project(cx + Math.cos(hRad) * 420, cz - Math.sin(hRad) * 420, 0);
      if (left && right) {
        ctx.lineWidth = Math.max(1, 260 / ahead);
        ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.quadraticCurveTo(640, (left.y + right.y) / 2 + 7, right.x, right.y); ctx.stroke();
      }
    }
  }
}

function shadeColour(colour, lightenBy) {
  const m = colour.match(/hsl\((\d+),(\d+)%,(\d+)%\)/);
  if (!m) return colour;
  return `hsl(${m[1]},${m[2]}%,${Math.min(72, Number(m[3]) + lightenBy / 3)}%)`;
}

function islandPalette(hue, minuteOfDay) {
  const dawn = minuteOfDay < 480 || minuteOfDay > 1000;
  return {
    beach: dawn ? "#e8c491" : "#f0d9a0",
    shallow: "rgba(64,196,190,0.55)",
    low: `hsl(${128 + hue},44%,${dawn ? 30 : 36}%)`,
    mid: `hsl(${122 + hue},46%,${dawn ? 24 : 29}%)`,
    high: `hsl(${104 + hue},34%,${dawn ? 20 : 24}%)`,
    rock: dawn ? "#6d5a52" : "#7d6a5e",
    shadow: "rgba(10,34,52,0.30)",
  };
}

export function drawIslands(ctx, plane, projector, minuteOfDay, timeSeconds) {
  const drawn = [];
  for (const isl of ISLANDS) {
    const p = projector.project(isl.x, isl.z, 0);
    if (!p || p.fwd > 16000) continue;
    drawn.push({ isl, p });
  }
  drawn.sort((a, b) => b.p.fwd - a.p.fwd);

  for (const { isl, p } of drawn) {
    const pal = islandPalette(isl.hue, minuteOfDay);
    const rx = isl.r * p.scale;
    if (rx < 3) continue;
    const ry = rx * 0.30;
    const peakPoint = projector.project(isl.x, isl.z, isl.peak);
    const peakY = peakPoint ? peakPoint.y : p.y - isl.peak * p.scale;

    // Coastline as a true projected polygon: every vertex is a world point, so the
    // island keeps its shape and perspective from any heading and altitude.
    const seedA = hashNoise(isl.x, 3) * 6.28, seedB = hashNoise(isl.z, 7) * 6.28;
    const coastWobble = (a) => 1 + 0.10 * Math.sin(3 * a + seedA) + 0.065 * Math.sin(5 * a + seedB) + 0.04 * Math.sin(8 * a + seedA * 2);
    const contourPoints = (radiusFrac, alt, wobbleScale = 1) => {
      const pts = [];
      const steps = 34;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const rr = isl.r * radiusFrac * (1 + (coastWobble(a) - 1) * wobbleScale);
        pts.push(projector.project(isl.x + Math.cos(a) * rr, isl.z + Math.sin(a) * rr, alt));
      }
      return pts;
    };
    const fillRing = (pts, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      let started = false;
      for (const pt of [...pts, pts[0]]) {
        if (!pt) { started = false; continue; }
        if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath(); ctx.fill();
    };
    const ringPolygon = (radiusFrac, alt, colour, wobbleScale = 1) =>
      fillRing(contourPoints(radiusFrac, alt, wobbleScale), colour);
    // Solid slope wall between two contour rings, shaded by which way each facet faces.
    const slopeBand = (lowPts, highPts, colour, lightColour) => {
      for (let i = 0; i < lowPts.length; i++) {
        const j = (i + 1) % lowPts.length;
        const a = lowPts[i], b = lowPts[j], c = highPts[j], d = highPts[i];
        if (!a || !b || !c || !d) continue;
        const facingEast = Math.cos((i / lowPts.length) * Math.PI * 2) > 0.25;
        ctx.fillStyle = facingEast && lightColour ? lightColour : colour;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
        ctx.closePath(); ctx.fill();
      }
    };

    // Reef shallows, dawn shadow offset east, beach, then green contours to the summit.
    ringPolygon(1.20, -2, pal.shallow);
    ctx.save();
    ctx.translate(rx * 0.16, ry * 0.22);
    ringPolygon(1.02, -1, pal.shadow);
    ctx.restore();
    ringPolygon(1.0, 2, pal.beach);
    const contourSteps = isl.kind === "atoll"
      ? [[0.92, 0.18, pal.low], [0.70, 0.55, pal.mid], [0.40, 0.9, pal.high]]
      : [[0.95, 0.04, pal.low], [0.82, 0.16, pal.low], [0.65, 0.32, pal.mid], [0.47, 0.50, pal.mid], [0.29, 0.70, pal.high], [0.13, 0.87, pal.high]];
    let lowPts = contourPoints(1.0, 2, 1);
    for (const [frac, heightFrac, colour] of contourSteps) {
      const highPts = contourPoints(frac, isl.peak * heightFrac, 0.55);
      slopeBand(lowPts, highPts, colour, shadeColour(colour, 26));
      fillRing(highPts, colour);
      lowPts = highPts;
    }
    // Summit cap.
    const summitPts = contourPoints(0.045, isl.peak, 0.3);
    slopeBand(lowPts, summitPts, pal.high, shadeColour(pal.high, 26));
    fillRing(summitPts, pal.high);

    if (isl.kind === "volcano" || isl.kind === "twin") {
      // Rocky cone as solid slope bands over the green; Bara breathes a smoke plume.
      const rockSteps = [[0.46, 0.46, "#6d5a52"], [0.31, 0.68, "#7d665c"], [0.17, 0.87, "#8d7468"], [0.07, 0.98, "#9a8172"]];
      let rockLow = contourPoints(0.58, isl.peak * 0.30, 0.45);
      for (const [frac, heightFrac, colour] of rockSteps) {
        const rockHigh = contourPoints(frac, isl.peak * heightFrac, 0.35);
        slopeBand(rockLow, rockHigh, colour, "#c9a582");
        fillRing(rockHigh, colour);
        rockLow = rockHigh;
      }
      if (isl.kind === "volcano") {
        for (let s = 0; s < 9; s++) {
          const age = (timeSeconds * 0.09 + s / 9) % 1;
          const sx = p.x + age * rx * 0.85 + Math.sin(age * 9 + s) * 6;
          const sy = peakY - age * 150 * p.scale * 2.2;
          const sr = (10 + age * 46) * Math.max(0.35, p.scale);
          ctx.fillStyle = `rgba(238,230,226,${(0.5 * (1 - age)).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "rgba(255,120,52,0.9)";
        ctx.beginPath(); ctx.ellipse(p.x, peakY + 3, Math.max(2, rx * 0.055), Math.max(1, rx * 0.018), 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Palm / canopy dots and village houses appear as the island grows on screen.
    if (rx > 60) {
      const trees = Math.min(150, Math.round(rx * 0.6));
      for (let i = 0; i < trees; i++) {
        const ang = hashNoise(i, isl.x) * Math.PI * 2;
        const rad = Math.sqrt(hashNoise(i, isl.z)) * 0.86;
        const wx = isl.x + Math.cos(ang) * isl.r * rad;
        const wz = isl.z + Math.sin(ang) * isl.r * rad;
        const wAlt = isl.peak * Math.pow(1 - rad, 1.18) + 7; // canopy sits on the slope band
        const pt = projector.project(wx, wz, wAlt);
        if (!pt) continue;
        if (isl.kind === "volcano" && rad < 0.52) continue; // bare rock above the tree line
        const tr = Math.max(1.2, Math.min(7.5, 19 * pt.scale)) * (0.7 + hashNoise(i, 3) * 0.7);
        ctx.fillStyle = i % 5 === 0 ? "rgba(52,132,68,0.95)" : "rgba(26,88,48,0.92)";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, tr, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (rx > 90 && isl.houses > 0) {
      for (let i = 0; i < isl.houses; i++) {
        const ang = hashNoise(i + 40, isl.z) * Math.PI * 2;
        const rad = 0.52 + hashNoise(i + 40, isl.x) * 0.38;
        const wx = isl.x + Math.cos(ang) * isl.r * rad;
        const wz = isl.z + Math.sin(ang) * isl.r * rad;
        const wAlt = isl.peak * Math.pow(1 - rad, 1.18) + 5; // village terraces follow the contour
        const pt = projector.project(wx, wz, wAlt);
        if (!pt) continue;
        const hx = pt.x, hy = pt.y;
        const hw = Math.max(2.5, Math.min(17, 34 * pt.scale)), hh = hw * 0.72;
        ctx.fillStyle = "#f4ead6";
        ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
        ctx.fillStyle = i % 3 === 0 ? "#b6492f" : "#8a4a34";
        ctx.beginPath();
        ctx.moveTo(hx - hw * 0.62, hy - hh); ctx.lineTo(hx, hy - hh * 1.75); ctx.lineTo(hx + hw * 0.62, hy - hh);
        ctx.closePath(); ctx.fill();
        if (minuteOfDay < 430 || minuteOfDay > 1030) {
          ctx.fillStyle = "rgba(255,196,92,0.95)";
          ctx.fillRect(hx - hw * 0.14, hy - hh * 0.62, hw * 0.28, hh * 0.34);
        }
      }
    }

    if (isl.kind === "lighthouse" && rx > 40) drawLighthouse(ctx, p, rx, peakY, timeSeconds);
    if (isl.kind === "harbour" && rx > 70) drawHarbour(ctx, p, rx, ry, timeSeconds);

    // Name label with distance once the island is close enough to matter.
    if (p.fwd < 4300 && rx > 34) {
      ctx.save();
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      const label = `${isl.name} · ${(p.dist / 1852).toFixed(1)} nm`;
      const w = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(8,24,38,0.55)";
      ctx.beginPath(); ctx.roundRect(p.x - w / 2, peakY - 30, w, 20, 9); ctx.fill();
      ctx.fillStyle = "rgba(255,244,220,0.95)";
      ctx.fillText(label, p.x, peakY - 16);
      ctx.restore();
    }
  }
}

function drawLighthouse(ctx, p, rx, peakY, timeSeconds) {
  const baseY = peakY + rx * 0.10;
  const h = rx * 0.34, w = Math.max(5, rx * 0.045);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#e8e2d4" : "#c33d2a";
    const segH = h / 5;
    ctx.fillRect(p.x - w / 2 + i * 0.4, baseY - segH * (i + 1), w - i * 0.8, segH);
  }
  ctx.fillStyle = "#26313c";
  ctx.fillRect(p.x - w * 0.62, baseY - h - w * 0.7, w * 1.24, w * 0.72);
  const beamAng = timeSeconds * 0.55;
  const lampX = p.x, lampY = baseY - h - w * 0.35;
  const beamLen = rx * 2.6;
  const grad = ctx.createLinearGradient(lampX, lampY, lampX + Math.cos(beamAng) * beamLen, lampY + Math.sin(beamAng) * beamLen * 0.24);
  grad.addColorStop(0, "rgba(255,226,150,0.55)");
  grad.addColorStop(1, "rgba(255,226,150,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(lampX, lampY);
  ctx.lineTo(lampX + Math.cos(beamAng - 0.09) * beamLen, lampY + Math.sin(beamAng - 0.09) * beamLen * 0.24);
  ctx.lineTo(lampX + Math.cos(beamAng + 0.09) * beamLen, lampY + Math.sin(beamAng + 0.09) * beamLen * 0.24);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(lampX, lampY, Math.max(2.5, w * 0.34), 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a8"; ctx.fill();
}

function drawHarbour(ctx, p, rx, ry, timeSeconds) {
  // Pier reaching south with moored fishing boats bobbing on the swell.
  const pierY = p.y + ry * 0.92;
  ctx.strokeStyle = "rgba(92,66,48,0.95)";
  ctx.lineWidth = Math.max(2, rx * 0.018);
  ctx.beginPath(); ctx.moveTo(p.x - rx * 0.3, pierY - ry * 0.2); ctx.lineTo(p.x + rx * 0.42, pierY + ry * 0.34); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const bx = p.x - rx * 0.26 + t * rx * 0.72;
    const by = pierY + ry * 0.1 + t * ry * 0.3 + Math.sin(timeSeconds * 1.6 + i * 1.7) * 1.6;
    const bw = Math.max(4, rx * 0.055);
    ctx.fillStyle = ["#c8552f", "#2f7d8c", "#e0b84e", "#4a7d4f"][i % 4];
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2, by); ctx.lineTo(bx + bw / 2, by); ctx.lineTo(bx + bw * 0.32, by + bw * 0.3); ctx.lineTo(bx - bw * 0.32, by + bw * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(60,44,34,0.9)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - bw * 0.85); ctx.stroke();
  }
}

export function drawHorizonHaze(ctx, projector) {
  // A pale haze band where sea meets sky, so distant islands sit in air, not on a seam.
  const y = projector.horizon;
  const grad = ctx.createLinearGradient(0, y - 46, 0, y + 30);
  grad.addColorStop(0, "rgba(255,238,214,0)");
  grad.addColorStop(0.62, "rgba(255,238,214,0.34)");
  grad.addColorStop(1, "rgba(255,238,214,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, y - 46, VIEW_W, 76);
}

export function drawBirds(ctx, plane, projector, timeSeconds) {
  // Two skeins of frigate birds circling thermals — life in the sky, and a height cue.
  for (let flock = 0; flock < 2; flock++) {
    const cx = flock === 0 ? 1500 : -900, cz = flock === 0 ? 2600 : 5600, alt = 340 + flock * 160;
    for (let i = 0; i < 9; i++) {
      const ang = timeSeconds * 0.16 + i * 0.7 + flock * 2;
      const bx = cx + Math.cos(ang) * (120 + i * 26);
      const bz = cz + Math.sin(ang) * (120 + i * 26);
      const p = projector.project(bx, bz, alt + Math.sin(timeSeconds + i) * 9);
      if (!p || p.fwd > 4200 || p.fwd < 120) continue;
      const s = Math.max(2, 2600 / p.fwd);
      const flap = Math.sin(timeSeconds * 7 + i * 1.3) * s * 0.55;
      ctx.strokeStyle = "rgba(30,38,48,0.85)";
      ctx.lineWidth = Math.max(1, s * 0.22);
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x - s * 0.3, p.y + s * 0.25, p.x, p.y);
      ctx.quadraticCurveTo(p.x + s * 0.3, p.y + s * 0.25, p.x + s, p.y - flap);
      ctx.stroke();
    }
  }
}
