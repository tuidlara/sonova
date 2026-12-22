# SONOVA — Development Roadmap

## Project Status

Current phase: Phase 1 — Project Foundation (complete)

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

Status: Not started

- [ ] Create the main SONOVA interface.
- [ ] Implement local audio file upload.
- [ ] Implement audio playback and pause.
- [ ] Implement playback progress and duration.
- [ ] Display track information.
- [ ] Create responsive player controls.
- [ ] Handle invalid files and playback errors.

**Completion criteria:**
Users can upload and play their own audio files directly in the browser.

## Phase 3 — Real-Time Audio Engine

Status: Not started

- [ ] Implement the audio engine using Web Audio API.
- [ ] Initialize and manage AudioContext.
- [ ] Implement AnalyserNode.
- [ ] Extract bass frequency energy.
- [ ] Extract mid-range frequency energy.
- [ ] Extract high-frequency energy.
- [ ] Calculate overall audio energy.
- [ ] Expose normalized audio data to visualization modules.

**Completion criteria:**
The application can analyze audio in real time and provide stable frequency data to the visual environments.

## Phase 4 — GALAXY Visualization

Status: Not started

- [ ] Create the GALAXY 3D environment.
- [ ] Implement the central energy core.
- [ ] Implement orbital particle systems.
- [ ] Add atmospheric lighting and depth.
- [ ] Connect bass energy to core movement and expansion.
- [ ] Connect high frequencies to particle behavior.
- [ ] Connect overall energy to environmental intensity.
- [ ] Optimize rendering performance.

**Completion criteria:**
A complete 3D GALAXY environment reacts visibly and smoothly to music.

## Phase 5 — Additional Universes

Status: Not started

### FLUID
- [ ] Create the fluid environment.
- [ ] Implement organic geometry and deformation.
- [ ] Add reflective and iridescent materials.
- [ ] Connect audio data to fluid movement.

### TUNNEL
- [ ] Create the infinite tunnel environment.
- [ ] Implement geometric structures and perspective.
- [ ] Add dynamic lighting and movement.
- [ ] Connect audio energy to speed and visual intensity.

### PULSE
- [ ] Create concentric rings and geometric structures.
- [ ] Implement expanding energy waves.
- [ ] Add rhythmic visual reactions.
- [ ] Connect audio data to geometric movement.

**Completion criteria:**
All four universes work independently and react to the same audio engine.

## Phase 6 — Interactions & Customization

Status: Partially complete

- [ ] Implement universe selection.
- [ ] Add smooth transitions between universes.
- [ ] Implement intensity control.
- [ ] Implement audio sensitivity control.
- [ ] Implement particle density control.
- [ ] Implement animation speed control.
- [ ] Add color palette selection.
- [x] Implement fullscreen mode.

**Completion criteria:**
Users can customize the experience and switch between universes smoothly.

## Phase 7 — Polish & Optimization

Status: Not started

- [ ] Refine interface spacing and typography.
- [ ] Improve transitions and micro-interactions.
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

Build the initial application, upload a local audio file, play it and visualize its frequencies in the GALAXY environment.

Target: First functional audiovisual experience.