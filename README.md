# DAWN POST — Seaplane Mail Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/YunobiAirdrop/makefun-flight-game-dec20/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/YunobiAirdrop/makefun-flight-game-dec20/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Mara Voss flies the Kestrel K-7 "Postbird" PK-DWN through 5 mail legs, 23 ring gates
and 5 buoy-lane water landings across the volcanic Kala Archipelago — 214 exam papers,
40 litres of lighthouse oil, 9 fishing nets, 1 live goat named Biscuit, and finally
1,042 letters — against rival Bram Kala's 1987 par times, with Ilyas, Sinta, Ayu,
Darto, Nina and Rudi on the radio.

A complete offline flight game in plain canvas JavaScript: chase and cockpit views,
speed/altitude/heading tapes, compass ribbon, minimap, throttle/fuel/hull management,
stalls, wind gusts, landing grades, WebAudio engine and radio. Keyboard and mouse.

## Run

Serve the game folder with any static server and open it in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand in / build the dossier (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- W/S or ↑/↓ — push/pull the yoke (pull climbs) · A/D or ←/→ — bank
- Shift/Ctrl, E/Q, mouse wheel — throttle · mouse drag — yoke
- B or Space — water brake · C — chase ⇄ cockpit · M — mute · P — pause · R — restart leg

Built for the make.fun bounty
[best-flight-game-20261220-1200](https://make.fun/bounty/best-flight-game-20261220-1200).
MIT licensed; all art, names and sounds are original and generated in code.
