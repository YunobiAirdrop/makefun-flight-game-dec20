// render-aircraft.js — the Kestrel K-7 'Postbird' PK-DWN, drawn as a built machine:
// cream wings with teal tips, twin floats on struts, spinning prop, lit cockpit, mail sacks aft.

export function drawPlaneShadow(ctx, plane, projector) {
  if (plane.alt > 420) return;
  const p = projector.project(plane.x, plane.z, 0);
  if (!p) return;
  const fade = Math.max(0, 1 - plane.alt / 420);
  const w = 190 * fade + 40;
  ctx.save();
  ctx.fillStyle = `rgba(8,30,46,${(0.34 * fade).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, w, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, w * 0.34, w * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Spray roostertail when the floats are planing on the water.
  if (plane.onWater && plane.speedKnots > 16) {
    ctx.save();
    ctx.strokeStyle = "rgba(244,252,255,0.75)";
    ctx.lineCap = "round";
    for (let i = 0; i < 22; i++) {
      const spread = (i / 21 - 0.5) * 300;
      const len = 40 + (i % 5) * 22 + plane.speedKnots * 0.7;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(640 + spread * 0.36, 618);
      ctx.quadraticCurveTo(640 + spread * 0.8, 618 + len * 0.4, 640 + spread, 618 + len * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawChasePlane(ctx, plane, timeSeconds) {
  const shake = plane.turbulence * 5 + (plane.onWater && plane.speedKnots > 20 ? 2.2 : 0);
  const cx = 640 + Math.sin(timeSeconds * 31) * shake * 0.4;
  const cy = 478 - plane.pitch * 2.1 + Math.sin(timeSeconds * 23) * shake * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * Math.PI / 180 * 0.86);
  // Wing flex under load: the tips rise a few pixels in a hard turn.
  const wingFlex = Math.min(9, Math.abs(plane.bank) * 0.16);

  const cream = "#f3e7cf", creamShade = "#dcc9a4", teal = "#14707e", tealDark = "#0d4f5c";
  const orange = "#e86a2e", ink = "#22303c";

  // Twin floats first (they hang lowest), with planing steps and orange noses.
  for (const side of [-1, 1]) {
    const fx = side * 86;
    // Struts from fuselage and wing down to the float.
    ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(side * 26, 26); ctx.lineTo(fx, 96);
    ctx.moveTo(side * 118, -6); ctx.lineTo(fx + side * 6, 92);
    ctx.moveTo(side * 20, 44); ctx.lineTo(fx - side * 4, 104);
    ctx.stroke();
    // Float body: long pontoon seen from behind-above.
    const floatGrad = ctx.createLinearGradient(fx - 22, 0, fx + 22, 0);
    floatGrad.addColorStop(0, tealDark); floatGrad.addColorStop(0.45, teal); floatGrad.addColorStop(1, tealDark);
    ctx.fillStyle = floatGrad;
    ctx.beginPath();
    ctx.moveTo(fx - 21, 128);
    ctx.quadraticCurveTo(fx - 24, 82, fx - 10, 58);
    ctx.quadraticCurveTo(fx, 46, fx + 10, 58);
    ctx.quadraticCurveTo(fx + 24, 82, fx + 21, 128);
    ctx.quadraticCurveTo(fx, 140, fx - 21, 128);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = orange;
    ctx.beginPath(); ctx.ellipse(fx, 62, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,244,214,0.85)";
    ctx.fillRect(fx - 15, 96, 30, 5);
  }
  // Cross brace between floats.
  ctx.strokeStyle = ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-86, 104); ctx.lineTo(86, 104); ctx.stroke();

  // Main wing: broad cream slab with teal tips, orange cheatline, registration letters.
  const wingGrad = ctx.createLinearGradient(0, -34, 0, 26);
  wingGrad.addColorStop(0, "#fbf2dc"); wingGrad.addColorStop(0.6, cream); wingGrad.addColorStop(1, creamShade);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-252, -8 - wingFlex);
  ctx.quadraticCurveTo(-258, -30 - wingFlex, -228, -34 - wingFlex * 0.7);
  ctx.lineTo(228, -34);
  ctx.quadraticCurveTo(258, -30, 252, -8);
  ctx.quadraticCurveTo(160, 14, 60, 16);
  ctx.lineTo(-60, 16);
  ctx.quadraticCurveTo(-160, 14, -252, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,70,44,0.45)"; ctx.lineWidth = 2; ctx.stroke();
  // Teal wingtips with navigation lights: red left, green right, strobing white.
  for (const side of [-1, 1]) {
    ctx.fillStyle = teal;
    ctx.beginPath();
    ctx.moveTo(side * 252, -8);
    ctx.quadraticCurveTo(side * 258, -30, side * 228, -34);
    ctx.lineTo(side * 196, -33);
    ctx.quadraticCurveTo(side * 200, -6, side * 196, 4);
    ctx.quadraticCurveTo(side * 228, 0, side * 252, -8);
    ctx.closePath(); ctx.fill();
    const strobe = (timeSeconds * 1.4 + (side > 0 ? 0.5 : 0)) % 1 < 0.07;
    ctx.beginPath(); ctx.arc(side * 250, -14, strobe ? 8 : 5, 0, Math.PI * 2);
    ctx.fillStyle = strobe ? "#ffffff" : side < 0 ? "#ff4a3c" : "#38e07a";
    ctx.fill();
    if (strobe) {
      ctx.beginPath(); ctx.arc(side * 250, -14, 17, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fill();
    }
  }
  // Aileron hinge lines and rivet rows: the wing was riveted by someone named on the plate.
  ctx.strokeStyle = "rgba(120,96,60,0.5)"; ctx.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 92, 8); ctx.lineTo(side * 232, -6); ctx.stroke();
    ctx.fillStyle = "rgba(120,96,60,0.55)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.arc(side * (104 + i * 15), -22 + i * 0.7, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.save();
  ctx.font = "800 25px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = tealDark;
  ctx.fillText("PK-DWN", -142, -6);
  ctx.fillStyle = orange;
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText("DAWN POST", 142, -6);
  ctx.restore();

  // Fuselage tapering to the tail, cream over teal belly, orange cheatline.
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, creamShade); bodyGrad.addColorStop(0.42, "#fdf6e3");
  bodyGrad.addColorStop(0.62, cream); bodyGrad.addColorStop(1, creamShade);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-30, -96);
  ctx.quadraticCurveTo(-48, -30, -42, 34);
  ctx.quadraticCurveTo(-36, 92, -15, 122);
  ctx.lineTo(15, 122);
  ctx.quadraticCurveTo(36, 92, 42, 34);
  ctx.quadraticCurveTo(48, -30, 30, -96);
  ctx.quadraticCurveTo(0, -112, -30, -96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,70,44,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.moveTo(-43, 30); ctx.quadraticCurveTo(0, 44, 43, 30);
  ctx.lineTo(40, 46); ctx.quadraticCurveTo(0, 60, -40, 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = teal;
  ctx.beginPath();
  ctx.moveTo(-40, 46); ctx.quadraticCurveTo(0, 60, 40, 46);
  ctx.quadraticCurveTo(34, 96, 15, 122); ctx.lineTo(-15, 122);
  ctx.quadraticCurveTo(-34, 96, -40, 46);
  ctx.closePath(); ctx.fill();

  // Canopy glass with Mara's helmet and scarf; instrument glow spills onto the coaming.
  const glass = ctx.createLinearGradient(0, -104, 0, -34);
  glass.addColorStop(0, "#bfe6f2"); glass.addColorStop(0.55, "#5d97ad"); glass.addColorStop(1, "#2c5a6e");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-27, -38);
  ctx.quadraticCurveTo(-30, -92, 0, -102);
  ctx.quadraticCurveTo(30, -92, 27, -38);
  ctx.quadraticCurveTo(0, -28, -27, -38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a4a34"; // helmet
  ctx.beginPath(); ctx.arc(0, -66, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#e8b98d"; // face in profile shadow
  ctx.beginPath(); ctx.arc(0, -62, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a4a34";
  ctx.beginPath(); ctx.arc(0, -68, 13, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.strokeStyle = "#c33d2a"; ctx.lineWidth = 5; ctx.lineCap = "round"; // scarf streaming
  ctx.beginPath();
  ctx.moveTo(6, -52);
  ctx.quadraticCurveTo(26 + Math.sin(timeSeconds * 9) * 4, -40, 40 + Math.sin(timeSeconds * 7.3) * 6, -26);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,190,90,0.5)"; // lit instruments reflection
  ctx.beginPath(); ctx.ellipse(0, -40, 20, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-18, -92); ctx.quadraticCurveTo(-8, -70, -12, -48); ctx.stroke();

  // Mail sacks strapped aft of the cabin, stencilled with the island count.
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? "#c9b083" : "#bfa276";
    ctx.beginPath(); ctx.ellipse(side * 30, 8, 17, 24, side * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7d6540"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(side * 16, -8); ctx.lineTo(side * 44, 22); ctx.stroke();
    ctx.fillStyle = "#5d4a2c";
    ctx.font = "800 10px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("POST", side * 30, 12);
  }

  // Tail: teal fin with the dawn-post sun roundel, cream stabiliser, rudder hinge.
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.moveTo(-96, 104); ctx.quadraticCurveTo(-100, 88, -78, 86);
  ctx.lineTo(78, 86); ctx.quadraticCurveTo(100, 88, 96, 104);
  ctx.quadraticCurveTo(40, 116, 0, 116); ctx.quadraticCurveTo(-40, 116, -96, 104);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,70,44,0.45)"; ctx.lineWidth = 1.8; ctx.stroke();
  const finGrad = ctx.createLinearGradient(0, 30, 0, 120);
  finGrad.addColorStop(0, teal); finGrad.addColorStop(1, tealDark);
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(-9, 118);
  ctx.quadraticCurveTo(-13, 62, -6, 34);
  ctx.quadraticCurveTo(0, 24, 8, 34);
  ctx.quadraticCurveTo(14, 66, 10, 118);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 72, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#ffb03a"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 72, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8a3c"; ctx.fill();
  ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + timeSeconds * 0.12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 16.5, 72 + Math.sin(a) * 16.5);
    ctx.lineTo(Math.cos(a) * 21, 72 + Math.sin(a) * 21);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 124, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = (timeSeconds * 1.4) % 1 < 0.07 ? "#ffffff" : "#ffd9c9"; ctx.fill();

  // Propeller blur disc peeking over the nose, with two blade ghosts.
  const propAlpha = Math.min(0.5, plane.propRpm / 5200);
  ctx.save();
  ctx.translate(0, -112);
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(38,44,52,${propAlpha.toFixed(3)})`; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 17, 0, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(240,240,235,${(propAlpha * 0.8).toFixed(3)})`; ctx.lineWidth = 2.4; ctx.stroke();
  const bladeAng = timeSeconds * plane.propRpm * 0.11;
  ctx.strokeStyle = "rgba(30,34,40,0.55)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(Math.cos(bladeAng) * -68, Math.sin(bladeAng) * -14);
  ctx.lineTo(Math.cos(bladeAng) * 68, Math.sin(bladeAng) * 14);
  ctx.stroke();
  ctx.restore();

  // Exhaust puffs at high throttle, drifting back past the tail.
  if (plane.throttle > 0.72 && plane.fuelLitres > 0) {
    for (let i = 0; i < 6; i++) {
      const age = (timeSeconds * 1.9 + i / 6) % 1;
      ctx.fillStyle = `rgba(235,232,228,${(0.30 * (1 - age)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(34 + age * 30, 30 + age * 96, 5 + age * 15, 4 + age * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Cockpit view: windshield frame, nose and prop ahead, six lit gauges and a yoke that moves.
export function drawCockpit(ctx, plane, timeSeconds, inputAxes) {
  const shake = plane.turbulence * 4;
  ctx.save();
  ctx.translate(Math.sin(timeSeconds * 29) * shake * 0.4, Math.cos(timeSeconds * 25) * shake * 0.4);

  // Nose cowling and prop disc in the windscreen.
  ctx.fillStyle = "#14707e";
  ctx.beginPath();
  ctx.moveTo(520, 486); ctx.quadraticCurveTo(640, 420, 760, 486);
  ctx.lineTo(800, 560); ctx.lineTo(480, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e86a2e";
  ctx.fillRect(612, 448, 56, 10);
  ctx.save();
  ctx.translate(640, 452);
  ctx.beginPath(); ctx.ellipse(0, 0, 210, 196, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(38,44,52,${Math.min(0.20, plane.propRpm / 13000).toFixed(3)})`; ctx.fill();
  ctx.strokeStyle = "rgba(240,240,235,0.35)"; ctx.lineWidth = 3; ctx.stroke();
  const bladeAng = timeSeconds * plane.propRpm * 0.11;
  ctx.strokeStyle = "rgba(30,34,40,0.5)"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(Math.cos(bladeAng) * -196, Math.sin(bladeAng) * -182);
  ctx.lineTo(Math.cos(bladeAng) * 196, Math.sin(bladeAng) * 182);
  ctx.stroke();
  ctx.restore();

  // Windshield pillars and roof.
  ctx.fillStyle = "#1c2a34";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(300, 540); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 0); ctx.lineTo(1130, 0); ctx.lineTo(980, 540); ctx.lineTo(1280, 620); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, 1280, 40);
  ctx.fillRect(633, 38, 14, 104);

  // Instrument panel: dark crackle finish, amber backlight, six gauges plus placards.
  const panelGrad = ctx.createLinearGradient(0, 520, 0, 720);
  panelGrad.addColorStop(0, "#2b3944"); panelGrad.addColorStop(1, "#141e26");
  ctx.fillStyle = panelGrad;
  ctx.beginPath();
  ctx.moveTo(120, 720); ctx.lineTo(190, 540); ctx.quadraticCurveTo(640, 492, 1090, 540); ctx.lineTo(1160, 720);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,190,90,0.35)"; ctx.lineWidth = 2; ctx.stroke();

  const gauges = [
    { x: 330, label: "KNOTS", value: plane.speedKnots, min: 0, max: 170, major: 20 },
    { x: 470, label: "ALT ×100 FT", value: plane.alt * 3.28084 / 100, min: 0, max: 80, major: 10 },
    { x: 610, label: "HEADING", value: plane.heading, min: 0, max: 360, major: 30, compass: true },
    { x: 750, label: "CLIMB FPM", value: plane.verticalMs * 196.85 / 100, min: -20, max: 20, major: 5 },
    { x: 890, label: "RPM ×100", value: plane.propRpm / 100, min: 0, max: 28, major: 4 },
  ];
  for (const g of gauges) drawGauge(ctx, g.x, 622, 56, g);

  // Fuel and hull as lit bar gauges with exact numbers.
  drawBarGauge(ctx, 206, 694, 138, "FUEL", `${Math.round(plane.fuelLitres)} L`, plane.fuelLitres / plane.fuelCapacity, "#ffb03a");
  drawBarGauge(ctx, 936, 694, 124, "HULL", `${Math.round(plane.hull)}%`, plane.hull / 100, "#38e07a");
  ctx.save();
  ctx.font = "700 13px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.fillText("PK-DWN · KESTREL K-7 · DAWN POST", 640, 548);
  ctx.restore();

  // Yoke that rolls and pushes with the pilot's actual input.
  ctx.save();
  ctx.translate(640 + (inputAxes?.rollAxis ?? 0) * 16, 700 - (inputAxes?.pitchAxis ?? 0) * 12);
  ctx.rotate((inputAxes?.rollAxis ?? 0) * 0.5);
  ctx.strokeStyle = "#0e151c"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-104, -6); ctx.quadraticCurveTo(0, 26, 104, -6); ctx.stroke();
  ctx.strokeStyle = "#3a2c20"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-104, -6); ctx.quadraticCurveTo(0, 26, 104, -6); ctx.stroke();
  ctx.fillStyle = "#e86a2e";
  ctx.beginPath(); ctx.arc(0, 12, 15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawGauge(ctx, cx, cy, r, g) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#0d141b"; ctx.fill();
  ctx.strokeStyle = "#8a97a3"; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,190,90,0.28)"; ctx.lineWidth = 1.6; ctx.stroke();
  const span = g.max - g.min;
  const steps = Math.round(span / g.major);
  ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let i = 0; i <= steps; i++) {
    const v = g.min + i * g.major;
    const a = g.compass ? (v - 90) * Math.PI / 180 : Math.PI * 0.75 + (i / steps) * Math.PI * 1.5;
    const x1 = cx + Math.cos(a) * (r - 12), y1 = cy + Math.sin(a) * (r - 12);
    const x2 = cx + Math.cos(a) * (r - 19), y2 = cy + Math.sin(a) * (r - 19);
    ctx.strokeStyle = "#f3e7cf"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    if (!g.compass || v % 90 === 0) {
      const label = g.compass ? ["N", "E", "S", "W"][(v / 90) % 4] : String(v);
      ctx.fillStyle = "#ffd98a";
      ctx.fillText(label, cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30));
    }
  }
  const frac = Math.max(0, Math.min(1, (g.value - g.min) / span));
  const needleA = g.compass ? (g.value - 90) * Math.PI / 180 : Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb03a"; ctx.lineWidth = 3.6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(needleA) * 9, cy - Math.sin(needleA) * 9);
  ctx.lineTo(cx + Math.cos(needleA) * (r - 14), cy + Math.sin(needleA) * (r - 14));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#e8e2d4"; ctx.fill();
  ctx.font = "700 10.5px system-ui, sans-serif";
  ctx.fillStyle = "#b9c8d2";
  ctx.fillText(g.label, cx, cy + r - 17);
  ctx.restore();
}

function drawBarGauge(ctx, x, y, w, label, valueText, frac, colour) {
  ctx.save();
  ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillStyle = "#b9c8d2";
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffd98a";
  ctx.fillText(valueText, x + w, y - 6);
  ctx.fillStyle = "#0d141b";
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = frac < 0.18 ? "#ff5a44" : colour;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, (w - 3) * Math.max(0.02, frac), 10, 5); ctx.fill(); }
  ctx.restore();
}
