// DAWN POST — Seaplane Mail Run: entry program (Node 22, standard library only).
// Mara Voss flies the Kestrel K-7 'Postbird' PK-DWN through 5 mail legs, 23 ring gates
// and 5 buoy-lane landings across the volcanic Kala Archipelago, against Bram Kala's
// 1987 par times. The game itself is plain static files under game/ (canvas, keyboard +
// mouse, WebAudio, no network). This program hands it in: it copies game/ and
// screenshots/ beside this file to /output (MAKEFUN_OUTPUT_DIR outside the grader) and
// writes /output/dossier.json with the vendored make.fun library, byte for byte as the
// gate rebuilds it. Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's own caps, so a local run refuses exactly what the scorer would refuse:
// at most 4 screenshots of 256 KiB, game/ within 993 entries / 48 MiB / 1000-byte paths,
// dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInDawnPost(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "game"), join(out, "game"), { recursive: true });
  mkdirSync(join(out, "screenshots"), { recursive: true });
  if (existsSync(join(here, "screenshots"))) {
    cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
  }
  try {
    writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
    console.log("DAWN POST handed in: game/, screenshots/ and dossier.json written to " + out);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error("DAWN POST refused by the dossier caps: " + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

// Deterministic by construction: the same game/ and screenshots/ always write the
// same dossier bytes, so the grader's two runs agree exactly.
handInDawnPost();
