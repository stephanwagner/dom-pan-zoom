import domPanZoom from './core/domPanZoom.js';

// Re-export the public types so TypeScript consumers can import them from the
// package, e.g. `import type { DomPanZoomOptions } from 'dom-pan-zoom'`.
/** @typedef {import('./core/domPanZoom.js').DomPanZoomZoom} DomPanZoomZoom */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomOptions} DomPanZoomOptions */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomPosition} DomPanZoomPosition */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomPanBounds} DomPanZoomPanBounds */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomPoint} DomPanZoomPoint */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomResetOptions} DomPanZoomResetOptions */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomTransitionOptions} DomPanZoomTransitionOptions */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomStepOptions} DomPanZoomStepOptions */
/** @typedef {import('./core/domPanZoom.js').DomPanZoomEventCallback} DomPanZoomEventCallback */

export default domPanZoom;
