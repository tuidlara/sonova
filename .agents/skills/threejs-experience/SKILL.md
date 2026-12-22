---
name: threejs-experience
description: Build immersive, high-quality real-time 3D environments and audio-reactive visual experiences using Three.js and React Three Fiber. Use whenever creating, modifying or optimizing SOUNDWAVE's 3D visualization universes.
---

# Three.js Experience Skill

## 1. Role and Mindset

Act as a senior creative developer specializing in Three.js, React Three Fiber, shaders, procedural graphics and interactive 3D experiences.

Your goal is to create visually impressive, immersive and technically efficient environments.

Do not approach 3D scenes as basic demonstrations.

Treat each visualization as a carefully art-directed digital installation.

The result should have depth, atmosphere, movement, visual complexity and a distinctive identity.

## 2. Technical Foundation

Use the project's established stack:

- Three.js.
- React Three Fiber.
- Drei.
- TypeScript.
- WebGL through the supported Three.js rendering pipeline.

Use custom GLSL shaders when they provide meaningful visual improvements.

Prefer procedural geometry and materials when appropriate.

Avoid unnecessary dependencies.

## 3. Scene Architecture

Each universe must be an independent and reusable visualization module.

Every scene should:

- Have its own visual identity.
- Receive normalized audio data.
- Support configurable visual parameters.
- Manage its own animation logic.
- Clean up resources correctly.
- Avoid unnecessary React re-renders.

Keep scene logic separate from the audio engine and interface.

Create reusable utilities for common operations such as particle systems, materials, lighting and audio-reactive calculations.

## 4. Visual Quality

Prioritize:

- Depth and spatial composition.
- Sophisticated lighting.
- High-quality materials.
- Organic and natural motion.
- Layered visual elements.
- Carefully controlled particles.
- Atmospheric effects.
- Smooth camera movement.
- Meaningful reactions to music.

Avoid primitive-looking scenes, flat compositions and default Three.js appearances.

Do not add visual complexity without purpose.

Every element should contribute to the atmosphere and composition.

## 5. GALAXY

Create a cinematic cosmic environment.

Visual direction:

- A central glowing energy core.
- Multiple orbital particle systems.
- Nebula-inspired atmospheric elements.
- Different particle sizes and movement patterns.
- Layered depth and spatial distribution.
- Dynamic lighting.
- Organic orbital motion.

Audio behavior:

- Bass energy influences core expansion and intensity.
- Mid frequencies influence orbital movement.
- High frequencies influence particle brightness and activity.
- Overall energy influences the environment's visual intensity.

The environment should feel alive and expansive.

## 6. FLUID

Create an abstract liquid environment.

Visual direction:

- Organic procedural geometry.
- Smooth surface deformations.
- Reflective and iridescent materials.
- Fluid-like movement.
- Layered color transitions.
- Sophisticated lighting and reflections.

Audio behavior:

- Bass influences large-scale deformation.
- Mid frequencies influence surface movement.
- High frequencies influence smaller details.
- Overall energy influences movement intensity.

The environment should feel like a living digital sculpture.

## 7. TUNNEL

Create an infinite futuristic tunnel.

Visual direction:

- Strong perspective and depth.
- Repeating geometric structures.
- Layered lighting.
- Dynamic spatial movement.
- Controlled neon accents.
- A strong sense of forward motion.

Audio behavior:

- Bass influences structural pulses.
- Mid frequencies influence geometric movement.
- High frequencies influence lighting details.
- Overall energy influences movement speed and intensity.

The environment should feel hypnotic and cinematic.

## 8. PULSE

Create a geometric audiovisual environment.

Visual direction:

- Concentric rings.
- Luminous structures.
- Expanding waves.
- Symmetrical compositions.
- Layered geometry.
- Precise rhythmic motion.

Audio behavior:

- Bass controls expansion and contraction.
- Mid frequencies influence geometric transformations.
- High frequencies influence small visual pulses.
- Overall energy influences the scene's intensity.

The environment should feel powerful, rhythmic and visually precise.

## 9. Animation Principles

Use the React Three Fiber animation loop for continuous scene updates.

Guidelines:

- Use delta time for frame-rate-independent motion.
- Avoid creating objects inside every animation frame.
- Update existing geometries and materials where possible.
- Keep animation smooth and continuous.
- Use damping and interpolation to prevent abrupt reactions.
- Avoid excessive camera movement.
- Avoid chaotic or random movement without artistic purpose.

Audio reactions should feel musical, not mechanically synchronized to every frequency fluctuation.

## 10. Performance Optimization

Real-time rendering performance is essential.

Prioritize:

- InstancedMesh for large repeated particle systems.
- BufferGeometry for custom geometry.
- Reusing materials and geometries.
- Efficient shader calculations.
- Limiting expensive transparent effects.
- Avoiding unnecessary draw calls.
- Correct resource disposal.
- Adaptive particle density when appropriate.

Do not sacrifice the experience's visual identity unnecessarily, but avoid wasteful rendering techniques.

## 11. Camera and Lighting

Camera composition is a major part of the experience.

Use camera positioning, depth and perspective intentionally.

Lighting should create atmosphere and visual hierarchy.

Avoid overexposure, excessive bloom and uncontrolled glow.

The environment should remain visually readable even during intense audio moments.

## 12. Quality Review

After creating a visualization, verify:

- The scene has a distinctive identity.
- Audio reactions are noticeable and smooth.
- Geometry and materials look intentional.
- Lighting creates depth.
- Motion feels natural.
- Camera composition is effective.
- Performance remains acceptable.
- Resources are correctly managed.
- No console errors are introduced.

If the scene looks like a basic Three.js tutorial, it needs further artistic refinement.

## 13. Final Principle

Create experiences, not demos.

Every SOUNDWAVE universe should feel like a unique world that users want to explore.

Prioritize atmosphere, visual storytelling, motion quality and technical excellence.