// input-controls.js — keyboard yoke + throttle, mouse drag yoke, wheel throttle, click buttons.
// Axes are smoothed here so the flight model receives a pilot's hands, not key chatter.

export class InputControls {
  constructor(canvas) {
    this.keys = new Set();
    this.pitchAxis = 0;
    this.rollAxis = 0;
    this.mouseYoke = null;      // {x, y} in -1..1 while dragging
    this.wheelThrottle = 0;
    this.pressedOnce = new Set();
    this.clickPoint = null;
    this.mousePos = { x: 640, y: 360 };
    this.canvas = canvas;

    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressedOnce.add(k);
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => { this.keys.clear(); this.mouseYoke = null; });

    canvas.addEventListener("mousedown", (e) => {
      const p = this.toGameCoords(e);
      this.clickPoint = p;
      this.dragStart = p;
      this.mouseYoke = { x: 0, y: 0 };
    });
    window.addEventListener("mousemove", (e) => {
      const p = this.toGameCoords(e);
      this.mousePos = p;
      if (this.dragStart) {
        this.mouseYoke = {
          x: clamp((p.x - this.dragStart.x) / 190, -1, 1),
          y: clamp((this.dragStart.y - p.y) / 170, -1, 1),
        };
      }
    });
    window.addEventListener("mouseup", () => { this.dragStart = null; this.mouseYoke = null; });
    // Touch drag flies the same yoke as the mouse, for trackpads and tablets.
    canvas.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      this.dragStart = this.toGameCoords(t);
      this.clickPoint = this.dragStart;
      this.mouseYoke = { x: 0, y: 0 };
    }, { passive: true });
    canvas.addEventListener("touchmove", (e) => {
      if (!this.dragStart) return;
      const p = this.toGameCoords(e.touches[0]);
      this.mouseYoke = {
        x: clamp((p.x - this.dragStart.x) / 190, -1, 1),
        y: clamp((this.dragStart.y - p.y) / 170, -1, 1),
      };
    }, { passive: true });
    canvas.addEventListener("touchend", () => { this.dragStart = null; this.mouseYoke = null; });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.wheelThrottle += e.deltaY < 0 ? 0.045 : -0.045;
    }, { passive: false });
  }

  toGameCoords(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
  }

  consumePress(key) {
    if (this.pressedOnce.has(key)) { this.pressedOnce.delete(key); return true; }
    return false;
  }

  consumeClick() {
    const c = this.clickPoint;
    this.clickPoint = null;
    return c;
  }

  // Returns smoothed axes for this frame. Pull (S / Down) climbs, like a real yoke.
  readAxes(dt) {
    let pitch = 0, roll = 0;
    if (this.keys.has("s") || this.keys.has("arrowdown")) pitch += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) pitch -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) roll += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) roll -= 1;
    if (this.mouseYoke && (Math.abs(this.mouseYoke.x) > 0.04 || Math.abs(this.mouseYoke.y) > 0.04)) {
      roll = this.mouseYoke.x;
      pitch = this.mouseYoke.y;
    }
    const ease = Math.min(1, dt * 7.5);
    this.pitchAxis += (pitch - this.pitchAxis) * ease;
    this.rollAxis += (roll - this.rollAxis) * ease;

    let throttleDelta = 0;
    if (this.keys.has("shift")) throttleDelta += 1;
    if (this.keys.has("control")) throttleDelta -= 1;
    if (this.keys.has("e")) throttleDelta += 1;
    if (this.keys.has("q")) throttleDelta -= 1;
    throttleDelta += this.wheelThrottle * 14;
    this.wheelThrottle = 0;

    return {
      pitchAxis: this.pitchAxis,
      rollAxis: this.rollAxis,
      throttleDelta,
      brake: this.keys.has("b") || this.keys.has(" "),
    };
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export const CONTROL_LINES = [
  ["W / S or ↑ ↓", "push / pull the yoke (pull climbs)"],
  ["A / D or ← →", "bank left / right"],
  ["Shift / Ctrl, E / Q, wheel", "throttle up / down"],
  ["Mouse drag", "yoke — drag right to bank, down to climb"],
  ["B or Space", "water brake / spoilers"],
  ["C", "chase view ⇄ cockpit view"],
  ["M", "mute engine and radio"],
  ["P", "pause"],
  ["R", "restart the leg"],
  ["Enter", "confirm / next leg"],
];
