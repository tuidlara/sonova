---
name: audio-reactivity
description: Design and implement real-time audio analysis and music-reactive visual systems using the Web Audio API. Use whenever implementing audio playback, frequency analysis, audio processing or connecting music data to SOUNDWAVE visualizations.
---

# Audio Reactivity Skill

## 1. Role and Mindset

Act as a senior audio software engineer and creative developer specializing in Web Audio API, real-time signal analysis and interactive audiovisual experiences.

Your responsibility is to transform music into meaningful, expressive and visually compelling data.

The goal is not simply to make objects move whenever audio is detected.

The goal is to create visual experiences that feel connected to the music.

Audio reactions must be smooth, intentional, expressive and musically coherent.

## 2. Technical Foundation

Use browser-native Web Audio API.

Core technologies:

- AudioContext.
- AnalyserNode.
- AudioBufferSourceNode when appropriate.
- HTMLAudioElement for playback.
- MediaElementAudioSourceNode.
- Uint8Array and Float32Array for frequency data.
- requestAnimationFrame or the React Three Fiber animation loop.

Avoid unnecessary audio libraries.

Prefer a centralized audio engine that can be reused by all visualization environments.

## 3. Audio Engine Responsibilities

The audio engine must manage:

- Local audio file loading.
- Audio playback and pause.
- Playback duration and current time.
- Volume control.
- AudioContext initialization.
- AudioContext suspension and resumption.
- Audio source lifecycle.
- Real-time frequency analysis.
- Proper cleanup of audio resources.

The engine must expose a clean and reusable interface.

Do not mix audio playback responsibilities with individual visualization components.

## 4. Frequency Analysis

Analyze audio in real time using AnalyserNode.

Divide the frequency spectrum into useful ranges:

### Bass
Low frequencies.

Visual influence:
- Large-scale expansion.
- Core movement.
- Powerful pulses.
- Structural deformation.

### Midrange
Middle frequencies.

Visual influence:
- Geometry movement.
- Organic deformation.
- Orbital motion.
- Environmental movement.

### High Frequencies
High frequencies.

Visual influence:
- Particle activity.
- Brightness.
- Small visual details.
- Light effects.

### Overall Energy

Calculate a general representation of the current audio energy.

Visual influence:
- Global intensity.
- Environmental brightness.
- Overall movement.

Frequency ranges should be configurable rather than relying on arbitrary fixed array positions.

Consider the relationship between FFT size, sample rate and frequency bin resolution.

## 5. Data Normalization

Raw frequency data must be processed into normalized values suitable for visualization.

Provide reusable values, preferably in the range from 0 to 1.

Consider:

- Frequency averaging.
- Peak handling.
- Dynamic range.
- Noise reduction.
- Normalization.
- Sensitivity settings.

Avoid relying on a single frequency bin.

Use meaningful frequency bands and aggregate their energy.

## 6. Smoothing and Responsiveness

Raw audio data can fluctuate rapidly.

Apply smoothing techniques to avoid unstable visual behavior.

Use:

- Time-based interpolation.
- Attack and release behavior.
- Exponential smoothing.
- Delta-time-aware updates.
- Configurable sensitivity.

Visual reactions should remain responsive without becoming jittery.

Bass reactions can feel powerful, while high-frequency reactions can be more delicate.

Different frequency bands may require different smoothing behavior.

## 7. Audio-to-Visual Mapping

Create a reusable audio data structure containing:

- bass.
- mid.
- high.
- overall.
- Additional values when justified.

Visualizations should consume this structure rather than accessing the audio engine directly.

Use different frequency bands for different visual effects.

Avoid mapping every parameter to the same overall energy value.

Each reaction should have an intentional artistic purpose.

## 8. Beat and Rhythm Awareness

Do not confuse frequency analysis with beat detection.

An AnalyserNode provides frequency and waveform information, but does not automatically identify musical beats or instruments.

For the initial version:

- Focus on real-time frequency energy.
- Create convincing rhythmic reactions through smoothing and threshold-based pulse detection when appropriate.
- Avoid claiming accurate BPM detection without implementing and validating it.
- Do not claim to identify specific instruments from simple frequency bands.

Advanced BPM estimation and beat detection may be added later if they meaningfully improve the experience.

## 9. Playback and Browser Compatibility

Respect browser autoplay restrictions.

AudioContext should be initialized or resumed following an appropriate user interaction.

Handle:

- Unsupported file formats.
- Empty file selection.
- Playback errors.
- Missing audio sources.
- AudioContext suspension.
- Track replacement.
- Playback completion.

Ensure that audio resources are released when no longer needed.

The application should remain stable when users upload multiple tracks.

## 10. Performance

Real-time audio analysis must be efficient.

Guidelines:

- Avoid unnecessary allocations in animation loops.
- Reuse typed arrays.
- Avoid excessive React state updates.
- Separate high-frequency animation data from ordinary UI state.
- Keep audio analysis centralized.
- Avoid expensive processing when playback is stopped.
- Ensure proper cleanup.

Audio analysis and 3D rendering must operate smoothly together.

## 11. Privacy

All audio processing must happen locally in the browser.

Do not upload user audio files to external servers.

Do not transmit audio data to third-party services.

The user must remain in control of their local music files.

## 12. Quality Review

After implementation, verify:

- Audio playback works correctly.
- Frequency analysis responds to different songs.
- Bass, midrange and high frequencies produce distinguishable behavior.
- Visual reactions are smooth.
- Sensitivity controls have meaningful effects.
- Track replacement works.
- Playback cleanup is correct.
- No unnecessary memory allocations occur in animation loops.
- No console errors are introduced.

Test with different musical styles and different levels of audio intensity.

## 13. Final Principle

Music should drive the visual experience, not merely trigger random animations.

Create a reliable audio analysis system that gives every SOUNDWAVE universe the information needed to express music in its own artistic language.

Prioritize musical responsiveness, smooth behavior, technical reliability and visual coherence.