# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite, vanilla JavaScript, Three.js, and GSAP. No other runtime dependencies. Confirmed by the build brief.

## Users

The author of the archive, assembling a private reel of AI-generated moving images on their own machine. A visitor — often the same person — stands in front of the finished bay, chooses a tape, and watches it with the prompt that made it.

## Product Purpose

A local, cinematic archive that binds each broadcast tape to one video and its timed prompt breakdown. Success means a tape can be inserted into the monitor, the picture comes up, and the prompt can be read, copied, and scrubbed by timecode — including before any real media files have been added.

## Positioning

The catalog is a physical rack, not a thumbnail grid. Choosing a work is the act of inserting a Betacam cassette into the monitor; the slate that opens is the prompt, locked to the picture.

## Operating Context

Desktop browser, local Vite dev server. The author drops `.mp4` files into `public/videos/` and optional Hi3D `.glb` files into `public/models/`. A quiet local-file control and drag-and-drop exist so a tape can be previewed before those files are in place. Demonstration prompt copy ships in the catalog so the bay is readable on a fresh checkout; it is not client footage.

## Capabilities and Constraints

- One archive record per tape: id, title, video URL, camera metadata, timed prompts.
- Formations of the rack: Skewed, Wave, Shelf, Arc.
- Insert, CRT power-on, play, eject, and Escape.
- Procedural monitor and cassette when `useGLB` is false. GLB swap is normalized and does not replace the independent screen.
- Tape materials stay on opacity and clearcoat. No transmission.
- Missing or failed video falls back to a moving procedural picture and a running timecode. The screen does not stay black.
- Sound defaults off.
- Bound visual constraints from the brief: void `#0B0B0C`, ivory `#EAE8E3`, cold gray `#6E6D6A`, hairline `rgba(234,232,227,0.14)`, tally `#D9381E`, Cormorant Garamond, JetBrains Mono, damped `power3.out` / `expo.out` motion.

## Brand Commitments

On-screen name: BROADCAST_ARCHIVE. Voice is restrained broadcast notation: timecode, reel numbers, slate labels. The picture is a black PVM-style monitor beside a smoked Betacam rack. No neon, no purple-blue gradient, no rounded content cards, no elastic motion.

## Evidence on Hand

No author videos or Hi3D models are in the repo yet. `public/videos/` and `public/models/` are empty on purpose. Catalog titles and prompts in `src/data/archiveData.js` are authored demonstration copy for the empty bay.

## Product Principles

- The tape is the control and the monitor is the proof.
- Media is a file drop, not a code change.
- A missing file still holds a picture and a timecode.
- Motion behaves like deck mechanics: damped, no bounce.
- The slate shows the prompt that belongs to the picture, at the time it belongs to.
