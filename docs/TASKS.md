# SONOVA — Development Roadmap

## Project Status

Current phase: Phase 7 — Polish & Optimization (in progress)

Overall status: In progress

Primary goal: Build a visually impressive, interactive music visualization experience.

---

## Phase 1 — Project Foundation

Status: Complete

- [x] Initialize React + TypeScript + Vite.
- [x] Configure project structure.
- [x] Install and configure Three.js and React Three Fiber.
- [x] Install Drei and other necessary dependencies.
- [x] Configure global styles and design tokens.
- [x] Create the initial application layout.
- [x] Verify development server and production build.

**Completion criteria:**
The application runs successfully with a clean foundation and a consistent initial visual identity.

## Phase 2 — Main Interface & Audio Player

Status: Complete

- [x] Create the main SONOVA interface.
- [x] Implement local audio file upload.
- [x] Support drag and drop and local track replacement.
- [x] Implement audio playback and pause.
- [x] Implement volume, mute and seeking.
- [x] Implement playback progress and duration.
- [x] Display track information.
- [x] Create responsive player controls.
- [x] Handle invalid files and playback errors.

**Completion criteria:**
Users can upload and play their own audio files directly in the browser.

## Phase 3 — Real-Time Audio Engine

Status: Complete

- [x] Implement the audio engine using Web Audio API.
- [x] Initialize and manage AudioContext.
- [x] Implement AnalyserNode.
- [x] Extract bass frequency energy.
- [x] Extract mid-range frequency energy.
- [x] Extract high-frequency energy.
- [x] Calculate overall audio energy.
- [x] Expose normalized audio data to visualization modules.
- [x] Smooth FFT measurements and reset levels on pause and playback completion.
- [x] Add opt-in development diagnostics and automated audio tests.

**Completion criteria:**
The application can analyze audio in real time and provide stable frequency data to the visual environments.

## Phase 4 — GALAXY Visualization

Status: Complete

- [x] Create the GALAXY 3D environment.
- [x] Implement the central energy core.
- [x] Implement orbital particle systems.
- [x] Add atmospheric lighting and depth.
- [x] Connect bass energy to core movement and expansion.
- [x] Connect mid-range energy to spiral deformation and particle turbulence.
- [x] Connect high frequencies to particle behavior.
- [x] Connect overall energy to environmental intensity.
- [x] Optimize rendering performance.
- [x] Add smooth camera orbit, drag, wheel and pinch controls.
- [x] Test procedural generation, audio response, camera limits and adaptive rendering.

**Completion criteria:**
A complete 3D GALAXY environment reacts visibly and smoothly to music.

## Phase 5 — Additional Universes

Status: Complete

### FLUID
- [x] Create the fluid environment.
- [x] Implement organic geometry and deformation.
- [x] Add reflective and iridescent materials.
- [x] Connect audio data to fluid movement.

### TUNNEL
- [x] Create the infinite tunnel environment.
- [x] Implement geometric structures and perspective.
- [x] Add dynamic lighting and movement.
- [x] Connect audio energy to speed and visual intensity.

### PULSE
- [x] Create a faceted core, interlocking crowns, filament fans and luminous rings.
- [x] Implement overlapping 3D energy waves triggered by bass attacks.
- [x] Connect bass, mid, high and overall energy to independent visual responses.
- [x] Add interactive orbit, zoom, reduced motion and adaptive rendering.
- [x] Test consecutive attacks, sustained bass, pause, response curves and camera limits.

**Completion criteria:**
All four universes work independently and react to the same audio engine.

## Phase 6 — Interactions & Customization

Status: Complete; transition refinements tracked in Phase 7.

- [x] Implement universe selection (Ambiente, Galaxy, Fluid, Tunnel and Pulse).
- [x] Add smooth transitions between Ambiente, Galaxy and Fluid.
- [x] Implement intensity control.
- [x] Implement audio sensitivity control.
- [x] Implement particle density control.
- [x] Implement animation speed control.
- [x] Add color palette selection.
- [x] Add a responsive customization panel with per-universe lighting, movement, automatic camera and scene-specific controls.
- [x] Persist validated, versioned settings locally and restore defaults for the selected universe.
- [x] Test profile isolation, normalization, persistence, reset, visual audio gains and camera speed.
- [x] Add 16 official presets with palette previews and one-click application across Galaxy, Fluid, Tunnel and Pulse.
- [x] Save, rename, explicitly update and delete custom presets with confirmation and per-universe limits.
- [x] Persist versioned snapshots and active selections locally, with a modified indicator and independent live edits.
- [x] Test preset isolation, official protection, validation, recovery and persistence.
- [x] Implement fullscreen mode.

**Completion criteria:**
Users can customize the experience and switch between universes smoothly.

## Phase 7 — Polish & Optimization

Status: In progress

### Ambiente — Completed

- [x] Replace the static scene with procedural 3D particle waves, violet, pink and blue gradients, depth, atmospheric light and idle motion.
- [x] Map real bass, mid, high and energy levels to the waves with independent envelopes and delayed bass propagation.
- [x] Integrate limited orbit, drag, pinch and wheel controls, reduced motion and adaptive particle and pixel budgets.
- [x] Add live customization, custom presets and Original, Ocean, Aurora and Dusk, bringing the total to 20 official presets across five experiences.
- [x] Retain the original artwork for graphics failures without mounting a fallback WebGL renderer.
- [x] Test procedural generation, audio response, camera interaction, legacy brightness settings and preset persistence.

### Musical response after 09B

- [x] Increase continuous motion around each band's recent average. Keep visual gain and presets separate from the original attack signals.
- [x] Emphasize Galaxy's spiral arms, stars and core, Fluid's folds, and the amplitude, flow and light of Ambiente's particles.
- [x] Vary Tunnel's speed, curvature and light between attacks. Give Pulse's crystal blades more reach and reduce the brightness of radial waves in both scenes.
- [x] Compare all five scenes in Chrome with *Friday, I’m In Luv* (Alok & Alan Fitzpatrick) and *Bad Cat* (Skullbeatz). Check quiet sections, transitions, stronger passages, seeking, pause and track replacement. Replay both tracks through the motion models with all 20 official presets.

With the Original presets, the 10th–90th percentile spread of the visual bass response grew by roughly 80–85% across the five scenes during seconds 80–95 of *Friday*. Median levels changed by about 0.01 or less. This measures the signal sent to the geometry. Visual review used headless WebGL captures from quiet, transitional and intense passages.

Production build, lint, TypeScript and all 65 tests passed. New tests cover visual contrast across frame rates, Galaxy and Fluid timing, and Tunnel speed without impacts.

### Visual refinement

- [x] Investigate jagged Fluid reflections. Align mesh rows with the folds, stabilize the pressure gradient and filter reflections at pixel scale. Enable multisampling for Fluid only.
- [x] Improve Pulse immersion with responsive crystal framing, layered dust, soft lateral light and gradual wave dissipation.
- [x] Give Ambiente stronger contrast between quiet and intense passages through traveling crests, particle currents and depth.
- [x] Preserve color in Galaxy highlights and refine Tunnel bevel lighting and distance haze.
- [x] Compare all five scenes in Chrome before and after the changes, at rest and with *Friday, I’m In Luv*. Check 960×540 at full scale and an emulated 360×680 viewport at the adaptive quality floor. Exercise all 20 official presets during playback.

Short 1920×1080 playback samples at full scale on AMD Radeon graphics stayed near 60 FPS across all five scenes. Median GPU time rose from 9.2 to 11.7 ms for Fluid and from 5.5 to 6.5 ms for Pulse. Physical mobile performance remains unverified. Build, lint, TypeScript and all 70 tests passed.

### Universe transitions and controls

- [x] Fade out the current scene, mount only the latest selection and reveal it after the first frame. Reserve the Ambiente artwork for graphics failures.
- [x] Delay the localized loading indicator for short waits and respect reduced motion.
- [x] Refine panel transitions, compact layout spacing and visual feedback for controls and preset selection.
- [x] Check all five scenes and rapid switches during playback of *Friday, I’m In Luv* in Chrome. Verify fallback and recovery after simulated WebGL context loss.
- [x] Verify desktop fullscreen entry and exit, dismissible fullscreen errors and panel layouts in all three languages across desktop and emulated mobile viewports.

### Release review

- [x] Review scene teardown, camera listeners, render targets, textures, geometry and material disposal. Monitor WebGL context loss, draw calls and memory across repeated scene changes.
- [x] Check pause, seek, MP3 → WAV → MP3 replacement, end of playback and recovery after simulated context loss in Chrome.
- [x] Remove the unused default depth buffer from the four composited scenes. Chrome reported 0 instead of 24 depth bits on the canvas. Fluid and the internal Tunnel and Pulse targets retained 24 bits.
- [x] Fix adaptive recovery after throttling Ambiente. The drawing buffer returned to 1280×720 instead of 1279×719.
- [x] Correct missed long bass sweeps in the shared Tunnel and Pulse detector. Keep the short attack checks and test sustained bass and closely spaced hits.
- [x] Verify the production build, lint, TypeScript and all 73 tests.

In headless Chrome on AMD Radeon graphics, short 1280×720 playback samples averaged about 60 FPS per scene. Median GPU times ranged from 2.8 to 8.5 ms. Compact tests used a 375×740 touch viewport with DPR 2 and two reported logical processors on the same GPU.

During 50 switches with all 20 official presets and slider edits, Chrome reported 51 contexts created and 50 lost, one canvas at most and no draw calls on detached canvases. After garbage collection on returns to Ambiente, JS heap usage grew from 6.5 to 7.9 MB and backing storage stayed at 4.1 MB. A separate check after 5, 15 and 30 switches found the same live WebGL object counts each time (9 buffers, 5 textures, 3 programs and 4 framebuffers).

Playback reached the end of the 146-second MP3 after the switch test. During three simulated WebGL failures, a lost context remained reachable in the static fallback. Counts returned to baseline on the next scene each time. Longer sessions and physical GPU memory usage remain unverified.

On the local *Friday, I’m In Luv* MP3 the detector went from 3 to 126 events at 48 kHz and from 5 to 127 at 44.1 kHz. Event times matched across 30, 60 and 120 FPS within each sample rate. Counts alone do not establish precision.

### Musical dynamics

- [x] Compare short energy and frequency envelopes with a six-second moving reference. Smooth the additional movement and let it subside on sustained passages.
- [x] Modulate Galaxy arms and rotation, Fluid deformation and flow, Tunnel speed and curvature, Pulse crystal reach and Ambiente wave height and particle flow. Keep beat detection and lighting unchanged.
- [x] Check startup, crescendos, sustained levels, sensitivity, reduced motion and all 20 official presets with automated tests. Build, lint, TypeScript and 76 tests passed.

In a 30 Hz replay of the analyzer levels from *Friday, I’m In Luv*, the average additional motion signal with Galaxy Original was below 1% at 73–77 s, 55% at 79–84 s and 4% at 90–96 s. These percentages describe the control signal. Each scene scales movement separately. Short Chrome playback samples at 960×540 measured 58–60 FPS before and about 60 FPS after. A separate calm recording was unavailable.

### Remaining polish

- [ ] Review typography and spacing across the rest of the interface.
- [ ] **High priority — Tunnel and Pulse attack precision.** Compare missed and false attacks against manually marked kicks on *Friday* and other genres.
- [ ] Review synchronization and visual fatigue over longer listening sessions across more genres and devices.
- [ ] Profile rendering and adaptive quality on physical mobile devices and lower-end GPUs.
- [ ] Test additional audio formats beyond MP3 and WAV.
- [ ] Test responsive layouts.
- [ ] Handle edge cases and errors.
- [ ] Resolve the `THREE.Clock` deprecation warning when supported by React Three Fiber. Version 9.8.2 creates the clock internally.
- [ ] Prepare deployment.

**Completion criteria:**
SONOVA feels like a complete, polished and reliable product.

## Internationalization — High priority, mandatory before public release

The interface is localized. Public documentation remains pending.

- [x] Default to English regardless of browser language and offer Brazilian Portuguese and Spanish.
- [x] Add a labeled language selector in Settings and persist the choice under `sonova.language`.
- [x] Centralize typed translations in `src/i18n` with English fallback for missing messages and invalid locales.
- [x] Translate player states, controls, errors, tooltips, accessibility text and preset management. Localize percentages and decimal values.
- [x] Preserve SONOVA, universe names, official presets and user-defined names.
- [x] Verify language changes during playback, document language, reload persistence and desktop and mobile layouts in Chrome with emulated viewports.
- [ ] Prepare the README and public documentation in English for launch.

## Phase 8 — Documentation & Release

Status: Not started

- [ ] Write the final README.
- [ ] Add screenshots and visual demonstrations.
- [ ] Document installation and usage.
- [ ] Document main technical decisions.
- [ ] Deploy the application.
- [ ] Prepare the public GitHub repository.

**Completion criteria:**
The project is publicly accessible, documented and ready for portfolio presentation.

---

## Development Rules

- Prioritize a functional and visually impressive MVP.
- Implement features in manageable stages.
- Do not implement all universes before validating the audio engine.
- Keep documentation updated as decisions change.
- Run the production build after major implementation stages.
- Avoid unnecessary dependencies and overengineering.
- Prioritize visual quality and performance.
- Mark tasks as complete only after implementation and testing.

## Current Milestone

Five audiovisual experiences and 20 official presets are available in a three-language interface. Visual and musical polish and public documentation remain open.
