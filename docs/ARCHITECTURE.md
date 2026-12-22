# SOUNDWAVE — Architecture

## 1. Architecture Overview

SOUNDWAVE will be built as a client-side web application using React and TypeScript.

The application will combine real-time audio analysis with GPU-powered 3D rendering to create immersive music visualization experiences.

The architecture should prioritize:

- Modularity and separation of responsibilities.
- Reusable components.
- Independent visualization environments.
- Efficient real-time rendering.
- Maintainable and readable code.
- Smooth user interactions.

Avoid unnecessary abstractions and overengineering.

## 2. Technology Stack

### Core
- React — UI development.
- TypeScript — static typing.
- Vite — development server and build tooling.

### 3D Rendering
- Three.js — 3D rendering engine.
- React Three Fiber — React integration for Three.js.
- Drei — useful helpers and abstractions for React Three Fiber.

### Audio
- Web Audio API — local audio playback and analysis.
- AnalyserNode — real-time frequency analysis.
- AudioContext — audio processing lifecycle.

### Animation
- GSAP — advanced transitions and animations when useful.
- React Three Fiber animation loop — continuous visual updates.

### Styling
- CSS Modules or organized global CSS.
- Use a consistent design system with reusable styles and variables.

## 3. Suggested Project Structure

```text
src/
├── app/
│   ├── App.tsx
│   └── providers/
│
├── components/
│   ├── layout/
│   ├── player/
│   ├── controls/
│   └── ui/
│
├── audio/
│   ├── AudioEngine.ts
│   ├── AudioAnalyzer.ts
│   └── audioTypes.ts
│
├── visualizers/
│   ├── galaxy/
│   ├── fluid/
│   ├── tunnel/
│   ├── pulse/
│   └── shared/
│
├── hooks/
├── stores/
├── styles/
├── utils/
└── main.tsx
```

This structure is a starting point and may evolve as the application grows.

## 4. Audio Architecture

The audio engine must handle:

- Loading local audio files.
- Playback and pause.
- Current playback time and duration.
- AudioContext initialization and lifecycle.
- Real-time frequency analysis.

The audio analyzer should expose normalized frequency data in reusable structures.

At minimum, provide:

- Bass energy.
- Mid-range energy.
- High-frequency energy.
- Overall audio energy.

Visualizers should consume this data without directly managing audio playback or audio file loading.

## 5. Visualization Architecture

Each universe must be an independent visualization module.

Every visualization should:

- Receive normalized audio data.
- Have its own 3D scene and visual logic.
- Support configurable visual intensity.
- Support color customization where applicable.
- Clean up resources when unmounted.
- Avoid unnecessary React state updates inside animation loops.

A shared visualization interface should make switching between universes straightforward.

## 6. State Management

Keep state management simple.

Separate:

- Audio playback state.
- Audio analysis data.
- Active visualization.
- Visualization settings.
- Interface state.

Use React state and context initially when sufficient.

Introduce an external state management library only if complexity justifies it.

## 7. Performance Guidelines

Performance is critical because the application performs real-time audio analysis and 3D rendering simultaneously.

Guidelines:

- Avoid unnecessary component re-renders.
- Reuse geometries and materials where possible.
- Dispose of Three.js resources correctly.
- Avoid excessive object allocation inside animation loops.
- Use instanced rendering for large particle systems when appropriate.
- Optimize particle counts and shader complexity.
- Respect device capabilities.
- Provide a graceful experience on less powerful hardware.

## 8. Audio Privacy

Audio files must be processed locally in the browser.

The initial version must not upload user audio files to an external server.

No backend or database is required for the initial release.

## 9. Development Principles

- Prefer simple, maintainable solutions.
- Keep components focused on a single responsibility.
- Avoid duplicating visualization logic.
- Use TypeScript types instead of unnecessary `any`.
- Avoid unnecessary dependencies.
- Keep the application buildable throughout development.
- Test important functionality after each major implementation stage.

## 10. Definition of Done

A feature is considered complete when:

- It works as expected.
- It integrates with the existing architecture.
- It does not introduce console errors.
- The production build succeeds.
- Its visual quality meets the project's design standards.
- Its implementation does not introduce avoidable performance problems.