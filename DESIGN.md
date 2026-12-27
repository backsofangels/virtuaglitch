---
name: virtuaglitch
description: Strumento da palco per tipografia cinetica dal vivo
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

Banco di comando a sinistra, palco a destra. Il palco è nero puro; il banco è grafite fredda, piatta.
I token vivono in `src/ui/style.css` (`:root`).

## Colors

`signal` (ambra) indica solo azione primaria, battito, selezione, focus e protezione attiva.
`fault` indica solo errore o protezione spenta. Tutto il resto è neutro. I colori del testo animato
li decide il codice, non l'interfaccia.

## Typography

Una famiglia, Inter variabile, la stessa del palco. Monospazio solo per codice ed errori.
Numeri tabellari per BPM e contatore di riga.

## Layout

Due colonne (banco minimo 464px). Il banco è diviso da linee di 1px: trasporto, editor, errore,
schede, stato. Sotto 800px il palco va in alto e il banco sotto; il nome e l'elenco dei tasti spariscono.
Con puntatore touch i controlli sono alti 44px.

## Elevation & Depth

Nessuna ombra. La profondità è data da tre toni: `desk`, `well`, `raised`.

## Shapes

Raggio 6px per i controlli, 4px per i tasti (`kbd`). Icone SVG 16px, tratto 1.5.

## Components

- **Pulsante primario:** uno solo, Applica. Un punto scuro indica codice non ancora applicato.
- **Battito:** quattro segmenti, uno per battito del ciclo; spenti a clock fermo.
- **Errore:** sotto l'editor, dice che resta in onda la versione precedente.
- **Schede:** la parte bassa del banco (Brano, Pattern, Effetti, Media, Reference, Export, Impostazioni), così il codice resta in vista. Testo piatto, la scelta è ambra; un clic sulla scheda aperta la richiude. Elenchi a righe piene, senza card. I messaggi compaiono sotto le schede, mai sul palco.
- **Guida:** sul palco solo prima del primo avvio; mai a schermo intero né dopo lo Stop.

## Do's and Don'ts

- Non mettere testo dell'interfaccia sul palco durante l'esibizione.
- Non usare `signal` come decorazione.
- Animare solo cambi di stato, 150ms.
