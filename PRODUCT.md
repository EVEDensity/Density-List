# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite, vanilla JavaScript, Three.js, and GSAP. No other runtime dependencies. Confirmed by the build brief.

## Users

Visitors choose a tape to watch the work, read its original prompt, and explore its interactive scene. Contributors can challenge the featured version of a tape by submitting their own one-shot HTML scene for review.

## Product Purpose

A public archive of AI-generated works. Each tape brings together the video, original prompt, timeline notes, and author credit. Visitors can copy the prompt, jump to a specific shot, and follow the challenge rules to submit a new version.

## Positioning

The catalog is a physical rack, not a thumbnail grid. Choosing a work is the act of inserting a Betacam cassette into the monitor; the slate that opens is the prompt, locked to the picture.

## Operating Context

GitHub Pages hosts the archive. Maintainers can run the same site locally with Vite. Each reel has a numbered directory in `reels/` with its catalog record, video, and original prompt. A standalone `experience.html` in the same directory can be opened from the screening panel. Optional Hi3D `.glb` files live in `public/models/`. Drag-and-drop supports previewing a video before adding it to the catalog.

## Capabilities and Constraints

- One archive record per tape: id, title, video URL, camera metadata, timed prompts.
- The rack is a wheel with a rotatable cassette at its focus.
- Insert, CRT power-on, play, eject, and Escape.
- Procedural monitor and cassette when `useGLB` is false. GLB swap is normalized and does not replace the independent screen.
- Tape materials stay on opacity and clearcoat. No transmission.
- Slow video shows a loading indicator until playback can start. Missing or failed video falls back to a moving procedural picture and a running timecode.
- Sound defaults off.
- Bound visual constraints from the brief: void `#0B0B0C`, ivory `#EAE8E3`, cold gray `#6E6D6A`, hairline `rgba(234,232,227,0.14)`, tally `#D9381E`, Cormorant Garamond, JetBrains Mono, damped `power3.out` / `expo.out` motion.

## Brand Commitments

On-screen name: BROADCAST_ARCHIVE. Voice is restrained broadcast notation: timecode, reel numbers, slate labels. The picture is a black PVM-style monitor beside a smoked Betacam rack. No neon, no purple-blue gradient, no rounded content cards, no elastic motion.

## Evidence on Hand

The 30-slot archive has two published works, [01 · Infinite Poolrooms](reels/01/) and [02 · Blackglass Sound](reels/02/). Each includes the original video, prompt, timeline notes, author credit, and a standalone interactive scene. The 28 reserved slots display `??`. The previous demonstration catalog is kept in `examples/demo-reels.json`.

## Product Principles

- The tape is the control and the monitor is the proof.
- Media is a file drop, not a code change.
- A missing file still holds a picture and a timecode.
- Motion behaves like deck mechanics: damped, no bounce.
- The slate shows the prompt that belongs to the picture, at the time it belongs to.
