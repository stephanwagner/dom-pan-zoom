// Types for the CommonJS build (dist/index.cjs), which sets module.exports to
// the class itself. The build copies this file next to the generated ESM
// declarations (dist/index.d.ts) and reuses them.

import type * as types from './index.js' with { 'resolution-mode': 'import' };

declare const Base: typeof import('./index.js', {
  with: { 'resolution-mode': 'import' }
}).default;

declare class domPanZoom extends Base {}

declare namespace domPanZoom {
  export type DomPanZoomZoom = types.DomPanZoomZoom;
  export type DomPanZoomOptions = types.DomPanZoomOptions;
  export type DomPanZoomPosition = types.DomPanZoomPosition;
  export type DomPanZoomPanBounds = types.DomPanZoomPanBounds;
  export type DomPanZoomPoint = types.DomPanZoomPoint;
  export type DomPanZoomResetOptions = types.DomPanZoomResetOptions;
  export type DomPanZoomEventCallback = types.DomPanZoomEventCallback;
}

export = domPanZoom;
