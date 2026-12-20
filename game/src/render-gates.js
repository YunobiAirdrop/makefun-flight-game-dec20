// render-gates.js — ring gates, buoy landing lanes, Bram's rival Kestrel, and moving boats.
// The active ring is gold and pulsing; the lane is a lit strip of buoys you can read from 3 nm.

import { LANES } from "./world-data.js";

export function drawRingGates(ctx, rings, activeIndex, projector, timeSeconds) {
  // Far rings first so the active gate always paints on top.
  const items = rings.map((ring, i) => ({ ring, i, p: projector.project(ring.x, ring.z, ring.alt) }))
    .filter((it) => it.p && it.p.fwd > 20 && it.p.fwd < 12000)
    .sort((a, b) => b.p.fwd - a.p.fwd);

  for (const { ring, i, p } of items) {
    const radiusPx = ring.r * p.scale;
    if (radiusPx < 3) continue;
    if (i < activeIndex && p.fwd < 620) continue; // threaded gates retire quietly
    const isActive = i === activeIndex;
    const isDone = i < activeIndex;
    const pulse = isActive ? 1 + Math.sin(timeSeconds * 4.2) * 0.045 : 1;
    const r = radiusPx * pulse;

    // Mooring lines down to a pair of floats so the ring reads as built, not pasted.
    const sea = projector.project(ring.x, ring.z, 0);
    if (sea && p.fwd < 3600) {
      ctx.strokeStyle = "rgba(240,240,235,0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.72, p.y + r * 0.7); ctx.lineTo(sea.x - r * 0.4, sea.y);
      ctx.moveTo(p.x + r * 0.72, p.y + r * 0.7); ctx.lineTo(sea.x + r * 0.4, sea.y);
      ctx.stroke();
      ctx.fillStyle = "#d8572e";
      for (const s of [-0.4, 0.4]) {
        ctx.beginPath(); ctx.ellipse(sea.x + r * s, sea.y, Math.max(2, r * 0.09), Math.max(1.2, r * 0.045), 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (isActive) {
      const glow = ctx.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r * 1.45);
      glow.addColorStop(0, "rgba(255,196,64,0)");
      glow.addColorStop(0.72, "rgba(255,196,64,0.34)");
      glow.addColorStop(1, "rgba(255,196,64,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.45, 0, Math.PI * 2); ctx.fill();
    }

    // Segmented hoop: alternating lit panels, like harbour festival lights.
    const segments = 18;
    for (let s = 0; s < segments; s++) {
      const a0 = (s / segments) * Math.PI * 2, a1 = ((s + 0.82) / segments) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, a0, a1);
      ctx.strokeStyle = isDone ? "rgba(84,220,140,0.85)"
        : isActive ? (s % 2 === 0 ? "#ffc93c" : "#ff8a3c")
        : "rgba(210,228,238,0.55)";
      ctx.lineWidth = Math.max(2, Math.min(17, r * 0.13));
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86, 0, Math.PI * 2);
    ctx.strokeStyle = isActive ? "rgba(255,244,200,0.75)" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.stroke();

    // Gate number on a small pennant at the top of the hoop.
    if (r > 17) {
      const label = isDone ? "✓" : String(i + 1);
      ctx.save();
      ctx.font = `800 ${Math.max(13, Math.min(30, r * 0.34))}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = isActive ? "#3a2404" : "rgba(240,248,252,0.92)";
      if (isActive) {
        ctx.fillStyle = "#ffc93c";
        ctx.beginPath(); ctx.arc(p.x, p.y - r, Math.max(11, r * 0.21), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a2404";
      }
      ctx.fillText(label, p.x, p.y - r + 1);
      ctx.restore();
    }

    // Altitude pennant under the active ring: how high the gate floats, in feet.
    if (isActive && r > 26) {
      ctx.save();
      ctx.font = "700 12.5px system-ui, sans-serif"; ctx.textAlign = "center";
      const altLabel = `${Math.round(ring.alt * 3.28084).toLocaleString("en-US")} FT`;
      const w = ctx.measureText(altLabel).width + 14;
      ctx.fillStyle = "rgba(7,22,34,0.66)";
      ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y + r + 6, w, 20, 8); ctx.fill();
      ctx.fillStyle = "#ffe9a8";
      ctx.fillText(altLabel, p.x, p.y + r + 20);
      ctx.restore();
    }
    // Chevrons inside the active ring point the way through.
    if (isActive && r > 34) {
      ctx.strokeStyle = "rgba(255,236,180,0.85)";
      ctx.lineWidth = Math.max(2.5, r * 0.055);
      ctx.lineCap = "round";
      for (let c = 0; c < 2; c++) {
        const cy = p.y - r * 0.18 + c * r * 0.34 + Math.sin(timeSeconds * 3.4) * r * 0.03;
        ctx.beginPath();
        ctx.moveTo(p.x - r * 0.3, cy); ctx.lineTo(p.x, cy + r * 0.2); ctx.lineTo(p.x + r * 0.3, cy);
        ctx.stroke();
      }
    }
  }
}

export function drawLandingLane(ctx, lane, isActive, projector, timeSeconds) {
  const hRad = lane.heading * Math.PI / 180;
  const fx = Math.sin(hRad), fz = Math.cos(hRad);
  const rx = Math.cos(hRad), rz = -Math.sin(hRad);
  const corner = (along, across) => projector.project(
    lane.x + fx * along + rx * across, lane.z + fz * along + rz * across, 0);
  const hl = lane.length / 2, hw = lane.width / 2 * 1.55; // drawn wider than scored, readable from 1 nm
  const c1 = corner(-hl, -hw), c2 = corner(-hl, hw), c3 = corner(hl, hw), c4 = corner(hl, -hw);
  if (!c1 || !c2 || !c3 || !c4) return;
  if (c1.fwd > 13000) return;

  // Calm-water strip inside the buoys, greener than the open sea.
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y);
  ctx.closePath();
  ctx.fillStyle = isActive ? "rgba(46,205,180,0.46)" : "rgba(120,180,190,0.20)";
  ctx.fill();
  ctx.strokeStyle = isActive ? "rgba(140,255,220,0.8)" : "rgba(220,240,244,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Centreline dashes converging to the touchdown zone.
  ctx.strokeStyle = "rgba(255,252,240,0.85)";
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = -hl + (i / 9) * lane.length;
    const pA = corner(a, 0), pB = corner(a + lane.length / 16, 0);
    if (pA && pB) {
      ctx.lineWidth = Math.max(1, 340 / pA.fwd);
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
    }
  }

  // Edge buoys: orange drums with white bands, bobbing; green threshold pair at the near end.
  const buoyCount = 11;
  for (let i = 0; i < buoyCount; i++) {
    const along = -hl + (i / (buoyCount - 1)) * lane.length;
    for (const side of [-1, 1]) {
      const p = corner(along, side * hw);
      if (!p || p.fwd > 7000) continue;
      const s = Math.max(2.2, Math.min(19, 2100 / p.fwd));
      const bob = Math.sin(timeSeconds * 2.1 + i * 1.3 + side) * s * 0.12;
      ctx.fillStyle = i === 0 ? "#2fd67a" : "#e86a2e";
      ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, s * 0.62, s * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,250,238,0.92)";
      ctx.fillRect(p.x - s * 0.62, p.y + bob - s * 0.12, s * 1.24, s * 0.22);
      if (isActive && s > 4) {
        ctx.fillStyle = `rgba(255,220,130,${0.5 + 0.5 * Math.sin(timeSeconds * 5 + i)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y + bob - s * 0.62, s * 0.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // Lane name board floating at the threshold, like a harbour sign.
  const sign = corner(-hl - 60, 0);
  if (sign && sign.fwd < 6500 && isActive) {
    ctx.save();
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    const label = `▼ ${lane.name} · land ${String(lane.heading).padStart(3, "0")}°`;
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = "rgba(6,32,34,0.72)";
    ctx.beginPath(); ctx.roundRect(sign.x - w / 2, sign.y - 46, w, 24, 8); ctx.fill();
    ctx.strokeStyle = "rgba(140,255,220,0.7)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#d8fff0";
    ctx.fillText(label, sign.x, sign.y - 30);
    ctx.restore();
  }
}

export function drawAllLanes(ctx, activeLaneId, projector, timeSeconds) {
  const sorted = LANES.map((lane) => ({ lane, p: projector.project(lane.x, lane.z, 0) }))
    .filter((it) => it.p).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { lane } of sorted) drawLandingLane(ctx, lane, lane.id === activeLaneId, projector, timeSeconds);
}

// Bram Kala's red Kestrel circles the destination, a living reminder of the par time.
export function drawRivalPlane(ctx, mission, projector, timeSeconds) {
  const lane = LANES.find((l) => l.id === mission.laneId);
  if (!lane) return;
  const ang = timeSeconds * 0.22;
  const x = lane.x + Math.cos(ang) * 850;
  const z = lane.z + Math.sin(ang) * 850;
  const alt = 330 + Math.sin(timeSeconds * 0.5) * 26;
  const p = projector.project(x, z, alt);
  if (!p || p.fwd < 140 || p.fwd > 8000) return;
  const s = Math.max(3, Math.min(46, 5200 / p.fwd));
  const bankTilt = Math.sin(ang + Math.PI / 2) * 0.5;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(bankTilt);
  ctx.fillStyle = "#b6372a";
  ctx.beginPath(); // wing
  ctx.moveTo(-s * 1.5, 0); ctx.lineTo(-s * 0.18, -s * 0.16); ctx.lineTo(s * 0.18, -s * 0.16); ctx.lineTo(s * 1.5, 0);
  ctx.lineTo(s * 0.18, s * 0.14); ctx.lineTo(-s * 0.18, s * 0.14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d84c38";
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.2, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2e3c8";
  ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s * 0.13, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (s > 9) {
    ctx.save();
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(10,22,34,0.6)";
    const label = "Bram · PK-BRM";
    const w = ctx.measureText(label).width + 12;
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - s - 20, w, 17, 8); ctx.fill();
    ctx.fillStyle = "#ffd9c9";
    ctx.fillText(label, p.x, p.y - s - 8);
    ctx.restore();
  }
}

export function drawMovingBoats(ctx, projector, timeSeconds) {
  // Three ferries on fixed routes give the sea traffic and a speed reference.
  const routes = [
    { x0: -600, z0: 900, x1: 2400, z1: 1500, period: 190, colour: "#e8e2d2" },
    { x0: 3600, z0: 5600, x1: 1300, z1: 6200, period: 240, colour: "#d8572e" },
    { x0: -2400, z0: 8200, x1: 600, z1: 9800, period: 270, colour: "#2f7d8c" },
  ];
  for (const r of routes) {
    const t = (timeSeconds % r.period) / r.period;
    const pingpong = t < 0.5 ? t * 2 : 2 - t * 2;
    const x = r.x0 + (r.x1 - r.x0) * pingpong;
    const z = r.z0 + (r.z1 - r.z0) * pingpong;
    const p = projector.project(x, z, 0);
    if (!p || p.fwd < 90 || p.fwd > 9000) continue;
    const s = Math.max(2.5, Math.min(34, 4600 / p.fwd));
    // Wake V trailing behind the hull.
    ctx.strokeStyle = "rgba(240,250,252,0.4)";
    ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - s * 2.6, p.y + s * 0.5);
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + s * 2.6, p.y + s * 0.5);
    ctx.stroke();
    ctx.fillStyle = r.colour;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.62, p.y + s * 0.34); ctx.lineTo(p.x - s * 0.62, p.y + s * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f6efdd";
    ctx.fillRect(p.x - s * 0.42, p.y - s * 0.42, s * 0.84, s * 0.42);
    ctx.fillStyle = "#33414e";
    ctx.fillRect(p.x - s * 0.42, p.y - s * 0.42, s * 0.84, s * 0.14);
  }
}
