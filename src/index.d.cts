// Types for the CommonJS build (dist/index.cjs), which sets module.exports to
// the class itself. scripts/build-cjs-types.js copies this file to dist/,
// next to dist/core/domPanZoom.d.cts, a CommonJS copy of the generated class
// declarations.

import * as core from './core/domPanZoom.cjs';

declare const Base: typeof core.default;

/**
 * Pan and zoom any DOM element inside a wrapper element.
 *
 * The class name is lower camelCase (`domPanZoom`, not `DomPanZoom`) on
 * purpose: it matches the package's original public name, which is also the
 * UMD browser global (`window.domPanZoom`). Renaming it would break existing
 * consumers.
 */
declare class domPanZoom extends Base {}

declare namespace domPanZoom {
  export type DomPanZoomZoom = core.DomPanZoomZoom;
  export type DomPanZoomOptions = core.DomPanZoomOptions;
  export type DomPanZoomPosition = core.DomPanZoomPosition;
  export type DomPanZoomPanBounds = core.DomPanZoomPanBounds;
  export type DomPanZoomPoint = core.DomPanZoomPoint;
  export type DomPanZoomResetOptions = core.DomPanZoomResetOptions;
  export type DomPanZoomTransitionOptions = core.DomPanZoomTransitionOptions;
  export type DomPanZoomStepOptions = core.DomPanZoomStepOptions;
  export type DomPanZoomEventCallback = core.DomPanZoomEventCallback;
}

export = domPanZoom;
