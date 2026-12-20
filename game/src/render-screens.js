// render-screens.js — title, briefing, leg debrief, crash and campaign-end screens.
// They paint over the live scene (dimmed), so the archipelago is always behind the paperwork.

import { MISSIONS, PEOPLE } from "./world-data.js";
import { CONTROL_LINES } from "./input-controls.js";
import { formatClock, wrapText } from "./render-hud.js";

export const BUTTONS = {
  start: { x: 490, y: 548, w: 300, h: 62, label: "▶  START THE DAWN POST" },
  next: { x: 490, y: 566, w: 300, h: 58, label: "NEXT LEG  ▶" },
  retry: { x: 490, y: 566, w: 300, h: 58, label: "FLY IT AGAIN  (R)" },
  resume: { x: 490, y: 470, w: 300, h: 56, label: "RESUME  (P)" },
};

export function pointInButton(p, b) {
  return p && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

function dimScene(ctx, alpha = 0.52) {
  ctx.fillStyle = `rgba(6,18,30,${alpha})`;
  ctx.fillRect(0, 0, 1280, 720);
}

function card(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "rgba(10,30,44,0.94)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,201,60,0.55)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

export function drawButton(ctx, b, hover) {
  ctx.save();
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  grad.addColorStop(0, hover ? "#ffd35c" : "#ffc93c");
  grad.addColorStop(1, hover ? "#ff9a3c" : "#f08a2e");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(90,50,10,0.6)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "900 21px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#3a2404";
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.restore();
}

export function drawTitleScreen(ctx, game, mousePos) {
  dimScene(ctx, 0.34);
  ctx.save();
  ctx.textAlign = "center";
  // Sun roundel above the title.
  ctx.beginPath(); ctx.arc(640, 92, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#ffb03a"; ctx.fill();
  ctx.beginPath(); ctx.arc(640, 92, 23, 0, Math.PI * 2);
  ctx.fillStyle = "#ff8a3c"; ctx.fill();
  ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(640 + Math.cos(a) * 40, 92 + Math.sin(a) * 40);
    ctx.lineTo(640 + Math.cos(a) * 52, 92 + Math.sin(a) * 52);
    ctx.stroke();
  }
  ctx.font = "900 84px system-ui, sans-serif";
  ctx.fillStyle = "rgba(6,18,30,0.55)";
  ctx.fillText("DAWN POST", 643, 199);
  ctx.fillStyle = "#fff6e0";
  ctx.fillText("DAWN POST", 640, 195);
  ctx.font = "800 25px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
  ctx.fillText("S E A P L A N E   M A I L   R U N", 640, 234);
  ctx.font = "600 18px system-ui, sans-serif"; ctx.fillStyle = "#eaf4f8";
  ctx.fillText("Mara Voss flies PK-DWN through 5 legs, 23 rings and 1,042 letters", 640, 268);
  ctx.fillText("across the volcanic Kala Archipelago — against Bram Kala's 1987 par times.", 640, 294);
  ctx.restore();

  // The five legs as a harbour departure board.
  card(ctx, 300, 322, 680, 204);
  ctx.save();
  ctx.textAlign = "left";
  MISSIONS.forEach((m, i) => {
    const y = 356 + i * 36;
    ctx.font = "800 16px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
    ctx.fillText(`${i + 1}`, 332, y);
    ctx.font = "700 16.5px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
    ctx.fillText(`${m.from} → ${m.to}`, 362, y);
    ctx.font = "600 14.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(220,238,246,0.85)";
    ctx.fillText(`${m.rings.length} rings`, 640, y);
    ctx.textAlign = "right";
    ctx.fillText(`Bram par ${formatClock(m.parSeconds)}`, 948, y);
    ctx.textAlign = "left";
    if (i < MISSIONS.length - 1) {
      ctx.strokeStyle = "rgba(160,220,235,0.18)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(332, y + 13); ctx.lineTo(948, y + 13); ctx.stroke();
    }
  });
  ctx.restore();

  drawButton(ctx, BUTTONS.start, pointInButton(mousePos, BUTTONS.start));
  ctx.save();
  ctx.font = "600 15px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(234,244,248,0.92)";
  ctx.fillText("W/S yoke · A/D bank · Shift/Ctrl throttle · mouse-drag yoke · wheel throttle · C cockpit · B brake", 640, 648);
  ctx.fillText("Thread every gold ring, then land on the buoy lane. Slow flight stalls; steep water bites.", 640, 674);
  ctx.restore();
}

export function drawBriefingScreen(ctx, game, mousePos) {
  dimScene(ctx, 0.46);
  card(ctx, 290, 92, 700, 470);
  const m = game.mission;
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "900 34px system-ui, sans-serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText(m.title, 338, 152);
  ctx.font = "700 18px system-ui, sans-serif"; ctx.fillStyle = "#5fe3c8";
  ctx.fillText(`${m.from} → ${m.to} · ${m.rings.length} rings · Bram par ${formatClock(m.parSeconds)} · wind ${String(m.windFromDeg).padStart(3, "0")}°/${m.windKnots} kt, gusts ${m.gustKnots} kt`, 338, 186);
  ctx.font = "600 18px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
  wrapText(ctx, m.brief, 338, 228, 604, 27, 4);
  ctx.font = "800 15px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
  ctx.fillText("IN THE MAIL SACKS", 338, 348);
  ctx.font = "600 17px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
  wrapText(ctx, m.cargo, 338, 376, 604, 25, 2);
  ctx.font = "800 15px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
  ctx.fillText("ON THE RADIO", 338, 438);
  m.radio.forEach((line, i) => {
    const y = 468 + i * 30;
    ctx.font = "700 15.5px system-ui, sans-serif"; ctx.fillStyle = "#5fe3c8";
    ctx.fillText(PEOPLE[line.who].name + ":", 338, y);
    ctx.font = "500 15.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(234,244,248,0.94)";
    const whoW = ctx.measureText(PEOPLE[line.who].name + ": ").width + 78;
    ctx.fillText(line.text.length > 58 ? line.text.slice(0, 58) + "…" : line.text, 338 + whoW - 78, y);
  });
  ctx.restore();
  ctx.save();
  ctx.font = "600 14px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(220,238,246,0.85)";
  ctx.fillText("Pull (S) climbs · bank (A/D) turns · Shift adds power · below 54 kt she stalls", 640, 552);
  ctx.restore();
  const b = { ...BUTTONS.next, label: "TAKE OFF  ▶  (Enter)" };
  drawButton(ctx, b, pointInButton(mousePos, b));
}

export function drawLegCompleteScreen(ctx, game, mousePos) {
  dimScene(ctx, 0.42);
  card(ctx, 340, 110, 600, 430);
  const r = game.lastResult;
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 40px system-ui, sans-serif"; ctx.fillStyle = "#38e07a";
  ctx.fillText("MAIL DELIVERED", 640, 176);
  ctx.font = "800 21px system-ui, sans-serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText(`${game.mission.title} — touchdown: ${r.landing.word}`, 640, 212);
  const rows = [
    ["Rings threaded", `${game.mission.rings.length} / ${game.mission.rings.length}`, `+${r.ringPoints.toLocaleString("en-US")}`],
    ["Landing score", `${r.landing.sinkFpm} ft/min sink · ${r.landing.headingError}° off · ${r.landing.acrossMetres} m off centre`, `+${r.landing.score.toLocaleString("en-US")}`],
    ["Time vs Bram", `${formatClock(r.legTime)} vs par ${formatClock(game.mission.parSeconds)}`, r.timeBonus >= 0 ? `+${r.timeBonus.toLocaleString("en-US")}` : `${r.timeBonus.toLocaleString("en-US")}`],
    ["Fuel remaining", `${Math.round(game.plane.fuelLitres)} of 118 litres`, `+${r.fuelBonus.toLocaleString("en-US")}`],
    ["Hull", `${Math.round(game.plane.hull)}% — ${game.plane.hull > 92 ? "Ilyas nods once. High praise." : "Ilyas is already reaching for rivets."}`, ""],
  ];
  rows.forEach((row, i) => {
    const y = 262 + i * 44;
    ctx.textAlign = "left";
    ctx.font = "700 16.5px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
    ctx.fillText(row[0], 392, y);
    ctx.font = "600 15px system-ui, sans-serif"; ctx.fillStyle = "rgba(234,244,248,0.92)";
    ctx.fillText(row[1], 392, y + 20);
    ctx.textAlign = "right";
    ctx.font = "800 19px system-ui, sans-serif"; ctx.fillStyle = "#5fe3c8";
    ctx.fillText(row[2], 888, y + 6);
  });
  ctx.textAlign = "center";
  ctx.font = "900 27px system-ui, sans-serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText(`TOTAL  ${game.score.toLocaleString("en-US")} pts`, 640, 508);
  ctx.restore();
  const b = game.missionIndex >= MISSIONS.length - 1
    ? { ...BUTTONS.next, label: "SEE THE HARBOUR  ▶" } : BUTTONS.next;
  drawButton(ctx, b, pointInButton(mousePos, b));
}

export function drawCrashScreen(ctx, game, mousePos) {
  dimScene(ctx, 0.5);
  card(ctx, 330, 150, 620, 390);
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 44px system-ui, sans-serif"; ctx.fillStyle = "#ff7a5c";
  ctx.fillText("PK-DWN IS DOWN", 640, 224);
  ctx.font = "600 18.5px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
  wrapText(ctx, game.plane.crashReason, 400, 268, 480, 27, 3);
  ctx.font = "600 16.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(234,244,248,0.9)";
  const lines = [
    `Rings threaded: ${game.ringIndex} of ${game.mission.rings.length}`,
    `Time aloft: ${formatClock(game.legTime)} · distance ${Math.round(game.plane.odometerMetres / 1852 * 10) / 10} nm`,
    "Bram, on the radio, says nothing at all. That is worse.",
    "Ilyas is already launching the harbour boat with a tow rope.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 356 + i * 32));
  ctx.restore();
  drawButton(ctx, BUTTONS.retry, pointInButton(mousePos, BUTTONS.retry));
}

export function drawCampaignCompleteScreen(ctx, game, mousePos) {
  dimScene(ctx, 0.4);
  card(ctx, 300, 84, 680, 478);
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 42px system-ui, sans-serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText("THE LAST POST IS HOME", 640, 154);
  ctx.font = "600 18px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
  const lines = [
    "1,042 letters delivered. The payroll is on the pier,",
    "the exam papers are marked, Ayu's lamp is lit,",
    "Biscuit the goat has forgiven everyone, and Bram Kala",
    "pinned his own medal on — then saluted Mara Voss",
    "with the hand that held it for 41 years.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 198 + i * 29));
  ctx.font = "900 34px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
  ctx.fillText(`${game.score.toLocaleString("en-US")} pts`, 640, 386);
  ctx.font = "700 17px system-ui, sans-serif"; ctx.fillStyle = "#5fe3c8";
  const verdict = game.score >= 26000 ? "Rank: DAWN LEGEND — Bram buys the coffee."
    : game.score >= 20000 ? "Rank: ARCHIPELAGO ACE — Ilyas nods twice."
    : game.score >= 14000 ? "Rank: MAIL PILOT — the harbour approves."
    : "Rank: POSTBIRD — every letter still arrived.";
  ctx.fillText(verdict, 640, 424);
  ctx.font = "600 15.5px system-ui, sans-serif"; ctx.fillStyle = "rgba(234,244,248,0.9)";
  ctx.fillText(`23 rings · 5 landings · ${Math.round(game.totalOdometer / 1852 * 10) / 10} nautical miles · hull ${Math.round(game.plane.hull)}%`, 640, 458);
  ctx.fillText("Tomorrow the post flies again at 05:42. It always does.", 640, 486);
  ctx.restore();
  const b = { ...BUTTONS.retry, label: "FLY THE DAWN AGAIN  (R)" };
  drawButton(ctx, b, pointInButton(mousePos, b));
}

export function drawPauseScreen(ctx, mousePos) {
  dimScene(ctx, 0.55);
  card(ctx, 390, 130, 500, 430);
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 38px system-ui, sans-serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText("PAUSED", 640, 192);
  ctx.textAlign = "left";
  CONTROL_LINES.forEach(([key, what], i) => {
    const y = 238 + i * 27;
    ctx.font = "800 14.5px system-ui, sans-serif"; ctx.fillStyle = "#ffc93c";
    ctx.fillText(key, 452, y);
    ctx.font = "600 14.5px system-ui, sans-serif"; ctx.fillStyle = "#f4f8fa";
    ctx.fillText(what, 660, y);
  });
  ctx.restore();
  drawButton(ctx, BUTTONS.resume, pointInButton(mousePos, BUTTONS.resume));
}
