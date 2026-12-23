# SONOVA — Development Roadmap

## Project Status

Current phase: Phase 6 — Interactions & Customization (complete)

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

Status: Not started

- [ ] Refine interface spacing and typography.
- [ ] Improve transitions and micro-interactions.
- [ ] Prevent Ambiente from briefly appearing while another universe loads during a switch.
- [ ] Investigate jagged edges in Fluid reflections.
- [ ] Replace the static Ambiente artwork with an animated, music-reactive procedural experience. Preserve the purple and blue particle waves, add ambient movement and depth, and integrate customization controls and presets.
- [ ] Investigate consecutive bass impacts in Tunnel: two rapid kicks sometimes emit only one wave. Evaluate cooldown, smoothing, thresholds, onset detection and audio analysis timing limits. Improve detection without retriggering on sustained bass and check the other universes for similar behavior.
- [ ] **High priority — Pulse attack precision.** The developer observed radial waves without a perceptible bass impact in real music. Investigate detector sensitivity, adaptive thresholds, local minima/maxima, rearming, natural signal fluctuations, temporal resolution, loudness and mastering. No cause has been established. Reduce false impacts while preserving consecutive kicks. Compare Tunnel and Pulse and evaluate shared onset detection only if justified.
- [ ] **Medium priority — Pulse immersion.** The approved crystalline composition has considerable negative space. Explore a moderately larger apparent structure, initial framing, particles at multiple depths including subtle foreground particles, longer-range waves with gradual dissipation and restrained procedural atmospheric light. Preserve geometric identity and performance; avoid clutter and excessive bloom.
- [ ] Optimize 3D rendering.
- [ ] Test different audio files and formats.
- [ ] Test responsive layouts.
- [ ] Handle edge cases and errors.
- [ ] Remove console errors and warnings.
- [ ] Verify production build.
- [ ] Prepare deployment.

**Completion criteria:**
SONOVA feels like a complete, polished and reliable product.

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

All four primary universes support live customization and local presets. Next: visual and musical refinement in Phase 7.
