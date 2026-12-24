<h1 align="center">
  <img src="src/assets/symbol.svg" width="42" alt="" />
  SONOVA
</h1>

<p align="center">
  <em>Don't just listen to music. Enter it.</em>
</p>

<p align="center">
  <a href="https://sonova-six.vercel.app/"><strong>Open SONOVA ↗</strong></a>
</p>

SONOVA is a real-time 3D music visualizer for the browser. Drop in a track, press play, and switch between five universes while the music keeps playing.

[![Galaxy — violet and blue spiral arms around a luminous core](docs/screenshots/galaxy.webp)](docs/screenshots/galaxy.webp)

## Five universes

In **Galaxy**, spiral arms of stars and dust stretch around a pulsing core. Drag to orbit above the disk or dip below it.

| [![Ambiente — waves of glowing particles](docs/screenshots/ambiente.webp)](docs/screenshots/ambiente.webp) | [![Fluid — iridescent folds of liquid metal](docs/screenshots/fluid.webp)](docs/screenshots/fluid.webp) |
| :--- | :--- |
| **Ambiente** · Waves of particles rise with the bass. | **Fluid** · Ripples bend ribbons of reflected light. |
| [![Tunnel — illuminated arches converging in the distance](docs/screenshots/tunnel.webp)](docs/screenshots/tunnel.webp) | [![Pulse — crystalline blades surrounding a bright core](docs/screenshots/pulse.webp)](docs/screenshots/pulse.webp) |
| **Tunnel** · Arches rush past as the music builds. | **Pulse** · Crystalline blades unfold and contract in rhythm. |

## Controls

- Drag to move the camera. Scroll or pinch to zoom.
- Start from one of 20 presets, adjust colors, motion and frequency sensitivity, then save your own.
- Hide the player or go full screen. Switch the interface between English, Brazilian Portuguese and Spanish.

## Audio and privacy

Playback and audio analysis happen on your device. SONOVA never uploads your track. Your browser saves visual settings, custom presets and language preferences in local storage. Reloading the page clears the current track.

## Run locally

Built with React, TypeScript and Vite. Three.js and React Three Fiber render the scenes with custom GLSL shaders. The Web Audio API provides real-time frequency and energy data.

You'll need Git, Node.js 22.12+ with npm, and a browser with WebGL 2 support.

```sh
git clone https://github.com/tuidlara/sonova.git
cd sonova
npm ci
npm run dev
```

Open the local URL printed by Vite.

## License

[MIT](LICENSE) · Copyright © 2026 Arthur de Lara
