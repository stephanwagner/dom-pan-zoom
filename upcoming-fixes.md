# Upcoming fixes & improvements

Notes from a JavaScript best-practices review of dom-pan-zoom (post Phase 1 / svgMap compatibility work). Ordered by priority.

---

## High priority — bugs & lifecycle

### 1. Fix math typos in touch/pan helpers — DONE

| Location | Was | Fixed to |
|----------|-----|----------|
| `getTouchEventsDistance` | `ev1.pageX - ev1.pageX` | `ev1.pageX - ev2.pageX` |
| `getTouchEventsCenter` | `ev1.pageY + ev2.pageX` | `ev1.pageY + ev2.pageY` |
| `pan()` vertical step | `container.clientWidth` for height | `container.clientHeight` |

### 2. Fail fast in the constructor — DONE

`getWrapper()` / `getContainer()` now throw a clear `Error` when the option is missing, invalid, or a selector that matches nothing, before `init()` applies styles or attaches listeners.

### 3. Scope document-level listeners to active interaction — DONE

Document `mousemove` / `touchmove` / `mouseup` / `touchend` / `touchcancel` are attached on pan start and removed on release (and in `destroy()` if a drag is still active).

### 4. Separate user config from computed state — DONE

`adjustMinZoomForBounds()` now only stores the bounds-derived fit in `boundsMinZoom` instead of mutating `this.options`, so `options.minZoom` / `maxZoom` always hold what the user passed. `getMinZoom()` / `getMaxZoom()` combine options and bounds on read, and `sanitizeZoom()` clamps against them, so changing `minZoom` / `maxZoom` at runtime takes effect without `resize()`. Changing `bounds` at runtime still needs `resize()` to recompute `boundsMinZoom`. The redundant `baseMinZoom` / `baseMaxZoom` copies were removed.

---

## Medium priority — API & consistency

### 5. Use `AbortController` in `destroy()` — DONE

`attachEvents()` creates `this._abort` and passes its signal to every wrapper and document listener. `destroy()` calls `this._abort.abort()`, so the stored `_handlers` map and the manual `removeEventListener` calls are gone.

### 6. Guard against double `init()` — DONE

`init()` returns early while `this._initialized` is set, so calling it twice no longer stacks listeners. `destroy()` clears the flag (replacing `_destroyed`), so `init()` after `destroy()` re-initializes the same instance. Constructing a second instance on the same elements without `destroy()` is still not detected; the README documents calling `destroy()` first.

### 7. Standardize overloaded method signatures — DONE (additive)

Every setter that takes `instant` now also accepts an options object, like `reset()` already did: `zoomIn()` / `zoomOut()` and `panLeft()` / `panRight()` / `panUp()` / `panDown()` take `{ step, instant }` (`DomPanZoomStepOptions`), and `zoomTo()`, `zoomToAt()`, `panTo()` and `center()` take `{ instant }` (`DomPanZoomTransitionOptions`) in place of the boolean. Both types are exported for ESM and CommonJS consumers. Two private helpers, `resolveStepArgs()` and `resolveInstant()`, normalize the arguments, so `zoomInOut()` and `pan()` no longer reassign their parameters.

```javascript
zoomIn({ step: 50, instant: true })
panTo(20, 80, { instant: true })
```

The positional forms (`zoomIn(true)`, `panLeft(50, true)`, `zoomTo(2, true)`) still work, because dropping them would be the "options object only" break listed under out of scope. A step of `0` still falls back to the default step, as before.

### 8. Use strict equality — DONE

All loose `==` comparisons now use `===`: the `bounds` and `zoom` string checks (`'cover'`, `'contain'`), `blockPan`, `evCache.length`, and the `pointerId` lookups. None of them relied on type coercion.

### 9. Replace side-effect expressions with `if` blocks — DONE

The `cond && (x = …)` expressions in `setPosition()`, `pan()`, `adjustPositionByZoom()` and `fireEvent()` are now plain `if` statements. `pan()` uses an `if` / `else if` chain because the directions are mutually exclusive.

### 10. Extract shared bounds / fit math — DONE

`src/core/fitMath.js` holds two pure helpers with their own unit tests (`test/fitMath.test.js`): `computeFitZoom(wrapper, container, mode)` for the cover/contain zoom used by `adjustMinZoomForBounds()` and `sanitizeZoom()`, and `clampAxisToBounds(position, wrapperSize, containerSize, zoom)` for the per-axis clamping in `setPosition()`. The two clamping branches turned out to be the same clamp between `upperOffset` and `lowerOffset`, so they collapse into one. Behavior is unchanged by the extraction itself.

**Extra: unmeasured panZoom element — DONE.** While the panZoom element had zero width or height (e.g. inside a `display: none` parent), `sanitizeZoom('cover' | 'contain')` divided by zero: `Infinity` was clamped to `maxZoom`, and `NaN` (wrapper also zero-size) slipped past the min/max clamps. `computeFitZoom()` now returns `null` in that case. `sanitizeZoom()` falls back to zoom `1` (still clamped to `minZoom` / `maxZoom`), and `adjustMinZoomForBounds()` keeps `boundsMinZoom` at `0` as before. Once the element becomes visible, call `resize()` and `reset()` (or `zoomTo()`) to fit it again; `resize()` alone only re-clamps the current zoom.

**Extra: `getPanBounds()` — DONE.** Consumers that wanted to know how far the content can still be panned had to copy the `setPosition()` clamp math, since the build only exposes the class. `fitMath.js` now has `getAxisBounds(wrapperSize, containerSize, zoom)` (which `clampAxisToBounds()` uses), and the public `getPanBounds()` returns `{ minX, maxX, minY, maxY }` (or `null` with `bounds: false`) from the same helper, so consumers can read the clamp range instead of re-deriving it.

### 11. Remove or implement `preferPageScroll` — DONE (removed)

`preferPageScroll` and `preferPageScrollText` were in the defaults but nothing read them, and the README never documented them. Both are removed from the defaults. `mouseWheelRequiresKey` already covers the "let the page scroll" case for the wheel. Touch scroll vs. pan could come back later as a real feature.

---

## Lower priority — polish & DX

### 12. JSDoc or TypeScript definitions — DONE

The options, the position object, the event callbacks and every public method documented in the README have JSDoc in `src/core/domPanZoom.js`. `npm run build` now also generates `dist/index.d.ts` from that JSDoc (`tsc -p .`, TypeScript 5.9). `scripts/build-cjs-types.js` adds the CommonJS entry: the hand-written `src/index.d.cts` (`export =`, because `dist/index.cjs` sets `module.exports` to the class) plus a `.d.cts` copy of the class declarations, so the CommonJS types never import the ESM ones (that would need a `resolution-mode` attribute, TypeScript 5.3+). `package.json` points the `types` conditions and the top-level `types` field (node10) at the matching files. Checked with `@arethetypeswrong/cli` and with TypeScript 4.7, 5.0, 5.2 and 5.9. Internal helpers and state are marked `@private`, so they show up as `private` members without types. `npm run test:types` type-checks an ESM and a CommonJS consumer (`test/types/`) against the built declarations, and `prepublishOnly` runs it.

`tsconfig.json` also enables `checkJs`, so `npm run build` (and CI, see `.github/workflows/ci.yml`) fails when the source does not type-check. Turning it on found a real bug: `zoomToAt()` read `offsetLeft` / `offsetTop`, which SVG panZoom elements lack, so svgMap's `<svg>` got `NaN` positions. `strict` is still off: it reports about 120 more errors, mostly missing JSDoc parameter types and possibly-undefined fields.

TypeScript 7 was tried first and dropped: its JS declaration emit produced an invalid type for the `@this` callback and left `@private` fields as untyped public members.

### 13. Class naming — DONE (documented)

The class stays `domPanZoom` because it is the package's public name and the UMD global. The class JSDoc and the README usage section now say so. The rename itself is still out of scope (see below).

### 14. Transform string building — DONE

`setPosition()` and `transition()` now build their strings with template literals instead of `+` concatenation. The transform stays `matrix(zoom, 0, 0, zoom, x, y)` rather than `translate() scale()`: both render the same, and consumers (and `test/helpers.js`) may parse the matrix form. `will-change: transform` was not added, since no jank has been reported; it can be revisited if large content stutters.

### 15. Cache event callback bindings — DONE

`fireEvent` now calls `this.options[event].call(this, pass)`, so it no longer creates a bound function on every event. Binding once in the constructor would have frozen the callbacks, but options can be reassigned at runtime, so `call()` keeps that working. Tests cover `this` and a callback assigned after init.

---

## Already addressed in Phase 1 (keep)

| Change | Why it matters |
|--------|----------------|
| `destroy()` (listeners now removed via `AbortController`, see #5) | Required lifecycle for re-init on same DOM (tester, SPAs) |
| Test for re-init / `zoomEnabled` | Regression coverage for stacked listeners |
| `let` in `zoomInOut` | Fixed `zoomOut()` crash |
| `mouseWheelRequiresKey` as `boolean \| function` | Extensible without forking (svgMap key UI) |
| Vitest + happy-dom | Catches API regressions before publish |

---

## Suggested order of work

1. Fix math typos (#1) — DONE
2. Constructor validation (#2) — DONE
3. Document listener scoping (#3) — DONE
4. Split computed vs user zoom limits (#4) — DONE
5. JSDoc on public API (#12) — DONE
6. `AbortController` refactor (#5) — DONE
7. Guard against double `init()` (#6) — DONE
8. `preferPageScroll` removal (#11), class naming note (#13), callback `call()` (#15) — DONE
9. Shipped `.d.ts` (#12) — DONE
10. Options-object signatures (#7) — DONE
11. Transform string (#14) — DONE

---

## Out of scope (for now)

- Full TypeScript rewrite
- Rewriting event model (pointer vs mouse/touch split)
- Breaking API rename (`DomPanZoom`, options object only)
- Playwright / browser E2E (Vitest covers programmatic API sufficiently for now)
