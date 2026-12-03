---
name: Broadcast Archive
description: A broadcast bay of tapes. Insert a cassette to play the picture and read the prompt.
colors:
  void: "#0b0b0c"
  ivory: "#eae8e3"
  ash: "#6e6d6a"
  hairline: "rgba(234, 232, 227, 0.14)"
  tally: "#d9381e"
typography:
  display:
    fontFamily: "Cormorant Garamond, Palatino Linotype, Palatino, serif"
    fontSize: "clamp(36px, 4vw, 52px)"
    fontWeight: 500
    lineHeight: 0.92
    letterSpacing: "-0.025em"
  body:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0.01em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    letterSpacing: "0.16em"
rounded:
  none: "0px"
  pill: "999px"
spacing:
  tight: "8px"
  stack: "12px"
  row: "16px"
  panel: "28px"
  edge: "32px"
  grid: "48px"
components:
  hud-control:
    backgroundColor: transparent
    textColor: "{colors.ash}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0"
  hud-control-hover:
    textColor: "{colors.ivory}"
  formation-capsule:
    backgroundColor: "rgba(14, 14, 15, 0.72)"
    textColor: "{colors.ash}"
    rounded: "{rounded.pill}"
    padding: "6px 8px"
  formation-tab:
    textColor: "{colors.ash}"
    rounded: "{rounded.pill}"
    padding: "8px 12px"
  formation-tab-selected:
    backgroundColor: "rgba(234, 232, 227, 0.06)"
    textColor: "{colors.ivory}"
    rounded: "{rounded.pill}"
    padding: "8px 12px"
  slate-action:
    backgroundColor: transparent
    textColor: "{colors.ivory}"
    rounded: "{rounded.none}"
    padding: "12px 10px"
  slate-action-hover:
    backgroundColor: "rgba(234, 232, 227, 0.06)"
    textColor: "{colors.ivory}"
  slate-action-copied:
    textColor: "{colors.tally}"
  index-panel:
    backgroundColor: "rgba(11, 11, 12, 0.94)"
    textColor: "{colors.ash}"
    rounded: "{rounded.none}"
    width: "min(420px, calc(100vw - 48px))"
  index-row:
    textColor: "{colors.ash}"
    rounded: "{rounded.none}"
    padding: "11px 16px"
  index-row-on:
    backgroundColor: "rgba(234, 232, 227, 0.04)"
    textColor: "{colors.ivory}"
  meta-script:
    backgroundColor: "rgba(11, 11, 12, 0.9)"
    textColor: "{colors.ivory}"
    rounded: "{rounded.none}"
    width: "min(440px, 38vw)"
  burn-in:
    backgroundColor: "#000000"
    textColor: "{colors.ivory}"
    rounded: "{rounded.none}"
    padding: "26px 28px"
  drop-veil:
    backgroundColor: "rgba(11, 11, 12, 0.28)"
    textColor: "{colors.ivory}"
    rounded: "{rounded.none}"
---

# Design System: Broadcast Archive

## Overview

**Creative North Star: "The Broadcast Bay"**

The archive is a broadcast bay: a black PVM in a void, and a rack of smoked Betacam cassettes receding into fog. The visitor scrolls the rack, seats a tape in the side bay, and the monitor answers with a picture and the prompt that belongs to it. Chrome is a set of stamps and one frosted capsule. The prompt is read on a 1px swiss grid, in the same mono that prints the timecode.

The room stays sparse. Ivory carries what must be read, ash carries what locates it, and tally burns only while a reel is live. Metal is anodized and the cassettes are smoked acrylic under thin studio bars. Motion is a deck: GSAP power3.out and expo.out, with no bounce. A missing file still holds a moving picture and a running timecode. The page itself does not scroll.

**Key Characteristics:**

- Void room, ivory type, ash notation, one tally lamp
- Self-hosted Cormorant Garamond for the slate title, JetBrains Mono for the machine
- Square hairline panels, and a single pill for the formation capsule
- Depth from fog, clearcoat, and frost, with flat DOM chrome
- GSAP power3.out and expo.out, collapsed under reduced motion

## Colors

Five root colors, declared on the page. Every other chrome tint is ivory or void at a lower alpha.

### Primary

- **Tally** (#d9381e): The live lamp. It lights the monitor pip, the timecode of the prompt that matches the picture, and the copy control after a successful copy. Text selection uses the same red at 35% alpha, `rgba(217, 56, 30, 0.35)`, on ivory.

### Neutral

- **Void** (#0b0b0c): The page, the WebGL clear color, and the fog. The slate is this black at 90%, `rgba(11, 11, 12, 0.9)`. The index is 94%, `rgba(11, 11, 12, 0.94)`. The drop veil is 28%, `rgba(11, 11, 12, 0.28)`.
- **Ivory** (#eae8e3): Titles, reel numbers, prompt copy, and the color of a control that is hovered, pressed, or expanded. A 6% wash, `rgba(234, 232, 227, 0.06)`, marks the selected formation tab and the hovered slate action. A 4% wash, `rgba(234, 232, 227, 0.04)`, marks the index row under the pointer and the focused reel. The slate grid and the quiet index rule are ivory at 8%, `rgba(234, 232, 227, 0.08)`.
- **Ash** (#6e6d6a): Locating notation. Stamp separators, resting controls, meta labels, prompt slugs, and the pipes in the capsule.
- **Hairline** (rgba(234, 232, 227, 0.14)): The 1px rule on panels, prompt blocks, the slate edge, and the capsule. Focus draws ivory at 85%, `rgba(234, 232, 227, 0.85)`, 1px, offset 3px. The drop frame uses ivory at 40%.

The picture well is `#000000`, kept darker than the room so the CRT reads as a hole in the chassis. The formation capsule is a frost a step off void, `rgba(14, 14, 15, 0.72)`.

### Named Rules

**The Tally Rule.** Tally is a lamp. It marks a live reel and a confirmed copy. It does not fill a panel, a button, or a background.

**The One Palette Rule.** UI chrome uses the five root colors. Lamp colors, chassis metal, and the washes inside a fallback picture stay materials of the bay.

## Typography

**Display Font:** Cormorant Garamond (with Palatino Linotype, Palatino)

**Body Font:** JetBrains Mono (with ui-monospace, monospace)

**Label/Mono Font:** JetBrains Mono (with ui-monospace, monospace)

**Character:** A broadcast serif says the title once. A self-hosted mono prints the machine: timecode, reel numbers, metadata, prompts, and bracketed controls. Faces are served from `/fonts`. The page root is mono, 12px, weight 400, tracking 0.14em, uppercase. Reel numerals on the cassette label and the PVM-20 badge are mono at weight 500.

### Hierarchy

- **Display** (500, clamp(36px, 4vw, 52px), line-height 0.92, tracking -0.025em): The slate title only. Natural case, balanced, max 16ch. The fallback picture repeats the title in the same face at 68px inside the 1280×960 picture buffer.
- **Body** (400, 12px, line-height 1.65, tracking 0.01em): Prompt copy. Natural case, max 62ch, selectable. This block is the one that sets uppercase aside and tightens the tracking.
- **Label** (400, 11px, tracking 0.16em, uppercase): Stamps, the slate bar, index chrome, and bracketed controls. The reel counter steps to 13px at the same tracking. Formation tabs use 11px at 0.14em. Meta pairs and slate actions use 11px at 0.12em. Numerals are tabular.

### Named Rules

**The Two Voices Rule.** Cormorant Garamond is the title. JetBrains Mono is the machine. A new surface does not add a third family.

**The Bracket Rule.** Controls are words in square brackets. The formation names sit in the capsule without brackets.

## Layout

The viewport is the bay. The canvas is fixed to the window and the page does not scroll. Stamps sit in a top bar and a bottom bar, inset 28px vertically and 32px horizontally. Pointer events belong to the controls. The bottom bar is three columns: the reel counter, the formation capsule, and the local-file cluster, with a 16px gap.

The slate is a right column, `min(440px, 38vw)`, full height. Its inset is 28px and its grid is 48px. The index floats at top 64px and right 32px, `min(420px, calc(100vw - 48px))`, up to `min(70vh, 640px)`.

At 860px and below, the bars inset 16px, the top actions stack on an 8px gap, and the bottom bar becomes two rows. The slate drops to a bottom sheet, `min(62vh, 560px)`, with the hairline on its top edge. The index docks 12px from the bottom edges, at most half the viewport tall.

The camera is a 28° lens when the aspect is at least 1.2, 32° from 0.85 up to 1.2, and 36° in portrait. Fog is void from 8.8 to 18 world units. The monitor is anchored on the left and the rack recedes on the right. Portrait squeezes the rack toward the monitor.

## Elevation & Depth

DOM chrome is flat. Panels separate by fill and a 1px hairline. The slate blurs 18px. The capsule blurs 14px. A 2.5% grain veil, `/grain.svg` at a 180px tile, overlay, steps every 0.9s. A vignette stays clear through 58% of the ellipse, then falls to black at 38%. Scrollbars are thin: the thumb is ivory at 22% in WebKit and 28% in Firefox.

Stacking from the room outward: the canvas, the screen plate, the vignette, the grain, the stamps, the slate, the index, the drop veil, then the boot line.

The bay carries the depth. Tone mapping is ACES Filmic at exposure 1.08. Warm-white rect bars and a cool rim pick out the chassis. Monitor metal uses clearcoat 0.22 and clearcoat roughness 0.42. Cassette shells are smoked acrylic: opacity 0.55–0.67, clearcoat 1, clearcoat roughness 0.08, transmission 0. Screen glass is a 10% warm coat with clearcoat 1 and transmission 0. The CRT adds a scanline raster at 18% opacity, a well vignette clear through 52% then black at 55%, a near-ivory power flash, and a scan bar. Burn-in type sits on the picture with a soft black glow.

### Shadow Vocabulary

- **Burn-in** (`text-shadow: 0 0 12px rgba(0, 0, 0, 0.45)`): The on-screen tally line and the timecode, so they stay readable on the picture.

### Named Rules

**The Flat Chrome Rule.** Panels, rows, and buttons cast no shadow. Depth belongs to the mesh, the fog, and the frost.

**The Deck Rule.** Motion eases with GSAP power3.out or expo.out only. expo.out carries the long travels: the cassette approach (0.62s), the return to the rack (0.72s), scroll-to (0.9s), the slate entrance (0.7s), and the CRT's horizontal scale (0.35s). power3.out covers the seat into the slot (0.34s), rotations, camera moves (1.05s in, 0.9s out), the formation blend (1.15s), and closing UI. prefers-reduced-motion shortens tweens to 0.01s and stops the grain.

## Shapes

Corners on the DOM are square (0px). The formation capsule and its tabs are pills (999px). Borders are 1px hairlines. The slate grid is a 48px square.

The hardware is lightly chamfered in the mesh. The monitor body uses a 0.028 radius, the cassette shell 0.016. The screen plane bows 0.026. Those radii stay on the models.

## Components

### Buttons

Bracketed words, square, with no fill until a slate action is hovered.

- **Shape:** Square (0px). Formation tabs are pills because they live inside the capsule.
- **HUD:** Ash, 11px, tracking 0.16em, no padding, no border. Hover, pressed, and expanded turn ivory.
- **Slate actions:** Ivory, 11px, tracking 0.12em, padding 12px 10px, 1px hairline. Hover fills ivory at 6%. A successful copy turns the label tally and reads `[ COPIED ]` for 1.6s.
- **Hover / Focus:** A color change or a 6% ivory wash. Focus-visible is a 1px ivory outline at 85% alpha, offset 3px.

### Cards / Containers

- **Index:** Square, void at 94%, 1px hairline. The head is padded 14px 16px. Rows are padded 11px 16px on a 42px plus title grid, natural case, tracking 0.08em on the row and 0.04em on the title. Hover and the focused reel fill ivory at 4% and turn the type ivory. The panel opens over 0.45s and closes over 0.3s, both power3.out, traveling about 10px vertically.
- **Slate:** Square, void at 90%, 18px blur, 1px hairline on the left edge. On a compact frame the hairline moves to the top. It opens over 0.7s with expo.out, from 40px to the right, or from 32px below when compact. It closes over 0.45s with power3.out.
- **Drop veil:** Inset 16px from the viewport, ivory rule at 40%, void at 28%, 12px type, tracking 0.2em. It shows while a file is dragged over the bay.

### Navigation

The top bar carries `BROADCAST_ARCHIVE // 01/24`, `[ SOUND: OFF ]`, and `[ INDEX ]`. The bottom bar carries the counter `01 / 24`. Sound defaults off. The index list is the way through the rack when the visitor does not scroll the cassettes.

### Formation capsule

The frosted control. Padding 6px 8px, gap 2px, blur 14px, 1px hairline, pill. Tabs read Skewed, Wave, Shelf, Arc, separated by an ash pipe at 70% opacity. The selected tab is ivory on a 6% ivory wash. While a tape is inserting, screening, or ejecting, the capsule falls to 32% opacity and ignores clicks. A formation change blends the rack over 1.15s with power3.out.

### META_SCRIPT

The prompt slate. The bar reads `META_SCRIPT` in ash and the reel id in ivory, at 11px and 0.16em. The title is the display face, with 18px under it before the meta list. The meta list is two columns, a 92px label and the value, row gap 9px, column gap 12px. Each prompt sits between hairlines, padded 16px 0 18px. The jump row holds the timecode and the slug; the prompt text follows at body size. The timecode of the block that matches the playhead turns tally, and that slug turns ivory. The footer is two equal actions, `[ COPY PROMPT ]` and `[ EJECT / BACK ]`, gap 8px.

### Monitor and tally

The procedural PVM is anodized metal: body `#141312`, bezel `#2a2724`, deck `#161514`, screws `#6a655c`, with a side slot in `#1c1b19`. The tally lamp is unlit `#3a1814` until the picture is live, then emissive `#d9381e` with a short point light, eased with power3.out over 0.35s. Power-on scales the screen up over 0.35s and runs a scan. Burn-in is ivory mono inside the 960×720 plate: a 14px pip and `[ REC • PLAY ]` along the top, timecode along the bottom, both 28px in plate space with 0.14em tracking. The pip is `#3a1814` until the plate is live, then tally.

Idle signal fills `#050505`. A missing file fills `#070708`, keeps the title in ivory, and the status line in ash, and the timecode keeps running. Screen glass stays on opacity and clearcoat. Transmission stays 0.

### Cassette

A smoked shell over a `#0c0c0b` body, black reels, and ivory metal hubs `#e4e0d8`. Shell tints cycle `#3a3834`, `#45423c`, `#322f2c`, `#4c4842`, and `#2e2c29`, with opacity 0.55, 0.58, 0.61, 0.64, and 0.67. Clearcoat is 1. Transmission is 0. The label plate is `#141311` with an ivory hairline, the reel id in ivory mono at weight 500, the title in ash, and the words BETACAM SP in ivory.

## Do's and Don'ts

### Do:

- **Do** paint the room, the clear color, and the fog with void.
- **Do** set titles, numerals, and prompt copy in ivory, and set locating notation in ash.
- **Do** draw panels, rows, and the capsule with a 1px hairline.
- **Do** spend tally on the live pip, the current prompt timecode, and a confirmed copy.
- **Do** keep Cormorant Garamond on the title and JetBrains Mono on the machine text, self-hosted, with the shipped fallbacks.
- **Do** ease motion with power3.out or expo.out, and honor reduced motion.
- **Do** keep cassette and screen-glass materials on opacity and clearcoat, with transmission at 0.
- **Do** keep the formation control as the single frosted capsule.

### Don't:

- **Don't** add a hue beyond void, ivory, ash, and tally for chrome. Picture washes stay inside the screen.
- **Don't** fill a panel or a button with tally.
- **Don't** round the slate, the index, or the action buttons.
- **Don't** put a box-shadow on chrome. The burn-in glow stays on the picture.
- **Don't** use elastic, bounce, or overshoot easing.
- **Don't** use neon or a purple-blue gradient.
- **Don't** replace bracketed words with glyph icons.
- **Don't** replace the rack with a thumbnail grid or a row of equal cards.
