---
name: virtuaglitch
description: Stage tool for live kinetic typography
colors:
  stage: "#000000"
  desk: "oklch(0.17 0.008 260)"
  well: "oklch(0.205 0.01 260)"
  raised: "oklch(0.27 0.012 260)"
  line: "oklch(0.31 0.012 260)"
  ink: "oklch(0.93 0.005 260)"
  muted: "oklch(0.72 0.012 260)"
  signal: "oklch(0.82 0.16 75)"
  signal-ink: "oklch(0.2 0.04 75)"
  fault: "oklch(0.74 0.17 25)"
typography:
  body:
    fontFamily: "Inter VF, system-ui, sans-serif"
    fontSize: "13px"
    lineHeight: 1.45
  code:
    fontFamily: "ui-monospace, Cascadia Code, Consolas, Menlo, monospace"
    fontSize: "14px"
    lineHeight: 1.6
  lead:
    fontFamily: "Inter VF, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 750
    letterSpacing: "-0.02em"
rounded:
  sm: "4px"
  md: "6px"
spacing:
  sm: "8px"
  md: "12px"
components:
  button:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-ink}"
  input:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
---

## Overview

Control desk on the left, stage on the right. The stage is pure black; the desk is cold graphite, flat.
Tokens live in `src/ui/style.css` (`:root`).

## Colors

`signal` (amber) marks only the primary action, beat, selection, focus and active protection.
`fault` marks only an error or protection off. Everything else is neutral. The colours of the animated text
are decided by the code, not by the interface.

## Typography

One family, Inter variable, the same as the stage. Monospace only for code and errors.
Tabular figures for BPM and line counter.

## Layout

Two columns (desk at least 464px). The desk is split by 1px lines: transport, editor, error, tabs, status.
Below 800px the stage goes on top and the desk below; the name and the key list disappear.
With a touch pointer the controls are 44px high.

## Elevation & Depth

No shadows. Depth comes from three tones: `desk`, `well`, `raised`.

## Shapes

6px radius for controls, 4px for keys (`kbd`). SVG icons 16px, 1.5 stroke.

## Components

- **Primary button:** only one, Apply. A dark dot means code not yet applied.
- **Beat:** four segments, one per beat of the cycle; off when the clock is stopped.
- **Error:** under the editor, says that the previous version stays on air.
- **Tabs:** the lower part of the desk (Song, Patterns, Effects, Media, Reference, Export, Settings), so the code stays in view. Flat text, the selected one is amber; clicking the open tab folds it. Full-width lists, no cards. Messages appear under the tabs, never on stage.
- **Guide:** on stage only before the first run; never in full screen nor after Stop.

## Do's and Don'ts

- Do not put interface text on the stage during a performance.
- Do not use `signal` as decoration.
- Animate only state changes, 150ms.
