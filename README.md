# SuperDoc: deleted paragraph marks paint as 2px markers, piling redline text at the margin

Minimal reproduction for a rendering bug in `superdoc@2.4.0` / `@superdoc/docx-engine@0.3.0`.

## Summary

When a paragraph's **mark** is deleted with track changes on — `<w:pPr><w:rPr><w:del/></w:rPr></w:pPr>`,
which is what Word writes when a whole paragraph is deleted — the engine paints the merged-in
segment as a `superdoc-paragraph-property-review-marker`:

```html
<span class="superdoc-text-run track-delete-dec highlighted superdoc-paragraph-property-review-marker"
      data-v2-merged-source-segment="…"
      style="position:absolute; left:-10px; top:2px; width:2px; height:14px;
             overflow:visible; white-space:pre">
  documents supplemental or ancillary to it;
</span>
```

That is a **2px × 14px** box, parked 10px left of the text column, holding a full paragraph of
text with `overflow: visible`. Every such marker anchors at the same `left:-10px`, so the glyphs
spill out of their slivers and stack on top of one another at the left margin.

The `.superdoc-line` boxes themselves are laid out correctly (measured tops 449.5 / 466.4 / 483.2
/ 500.1) — it is only the runs inside them that collapse. Healthy runs are `position: static` with
real widths.

![screenshot](screenshot.png)

In the screenshot, the four struck-through definitions piled up at the margin are `"Prior Lease"`
and `"Prior Lease Alterations"` (with their bodies). The definitions below them —
`"Rent Commencement Date"`, `"Rent Days"`, `"Rent Review Date"`, `"Rents"` — are ordinary tracked
changes with intact paragraph marks, and render correctly. That is the dividing line.

## Reproduce

```bash
npm install
npm run dev        # then open the printed URL
```

Or headless, with the measurement asserted:

```bash
npm install
npx playwright install chromium
npm run dev &
node check.mjs
```

On a cold Vite cache the engine sometimes fails its own startup once, with
`SuperDoc could not load the document editor … host-readiness=blocked`. That state is terminal for
the mount — reload the page and it comes up. `check.mjs` handles it by reloading.

`check.mjs` prints every `superdoc-paragraph-property-review-marker` that carries text in a box
narrower than 8px. On this document it reports:

```
markers=31  spilling=14
  w=2px pos=absolute left=-10px overflow=visible :: "a lease of the"
  w=2px pos=absolute left=-10px overflow=visible :: "documents supplemental or ancillary to it;"
  w=2px pos=absolute left=-10px overflow=visible :: "all works carried out to or for the"
  …
```

## Expected vs actual

**Expected** (Word's "All Markup" view): each deleted paragraph keeps its own line, struck
through, in document order.

**Actual**: the deleted paragraphs' body text is painted into 2px markers stacked at a single
origin, overlapping each other and the surrounding text, and is effectively unreadable.

## Scope

- Reproduces in **`documentMode: "viewing"`, `"editing"` and `"suggesting"`** alike.
- Independent of consumer CSS — reproduces with only `superdoc/style.layered.css` loaded.
- In the full 75-page lease this extract came from: **193 markers, 136 of them spilling.**

## Why this matters

In a legal redline the deleted text is not decoration — a reviewer has to read what was removed.
Clipping the marker (`overflow: hidden`) stops the visual mess but silently drops the content: the
definition *bodies* exist **only** in these markers, since the definition *terms* render as normal
runs. So there is no safe consumer-side workaround; both states lose the redline.

## The document

`deleted-paragraph-marks.docx` — 14 paragraphs, 40 KB. It is an extract from a draft commercial
lease built on the publicly published [Model Commercial Lease](https://www.modelcommerciallease.co.uk/)
template, with invented parties and premises. Tracked changes are authored by "Orbital". Package
metadata has been stripped.

Paragraph shape, in order:

| # | paragraph mark | style | content |
|---|---|---|---|
| 1–2 | intact | `SHDefinitioni` / `SHDefinitiona` | lead-in context |
| 3 | **deleted** | `SHNormal` | `[“Prior Lease”` |
| 4 | **deleted** | `SHParagraph1` | its definition body |
| 5 | **deleted** | `SHNormal` | `[“Prior Lease Alterations”` |
| 6 | **deleted** | `SHParagraph1` | its definition body |
| 7–14 | intact | alternating | `“Rent Commencement Date”` … `“Rents”` (controls) |

## Notes

- Deleted paragraph marks alone are not sufficient to trigger it: a synthetic four-paragraph file
  with deleted marks does **not** reproduce, nor does one that also alternates indentation, nor one
  that alternates named paragraph styles. The real paragraphs additionally carry footnote
  references and bookmarks; which of those is required has not been isolated.
- Verified against `superdoc@2.4.0` with `@superdoc/docx-engine@0.3.0`, in headless Chromium via
  Playwright. Not tested against newer builds.
