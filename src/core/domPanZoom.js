import {
  clampAxisToBounds,
  computeFitZoom,
  getAxisBounds
} from './fitMath.js';

/**
 * Zoom level: a number (1 is the original size) or `'cover'` / `'contain'`
 * to fit the panZoom element to the wrapper.
 * @typedef {number | 'cover' | 'contain'} DomPanZoomZoom
 */

/**
 * Pixel range the translation is clamped to, see
 * {@link domPanZoom#getPanBounds}.
 * @typedef {object} DomPanZoomPanBounds
 * @property {number} minX
 * @property {number} maxX
 * @property {number} minY
 * @property {number} maxY
 */

/**
 * Current zoom and translation of the panZoom element.
 * @typedef {object} DomPanZoomPosition
 * @property {number} zoom Current zoom level.
 * @property {number} x Horizontal translation in pixels.
 * @property {number} y Vertical translation in pixels.
 */

/**
 * Event callback. Called with `this` set to the domPanZoom instance and the
 * position after the change.
 * @typedef {(this: domPanZoom, position: DomPanZoomPosition) => void} DomPanZoomEventCallback
 */

/**
 * Overrides for {@link domPanZoom#reset}.
 * @typedef {object} DomPanZoomResetOptions
 * @property {DomPanZoomZoom} [zoom] Zoom to reset to.
 * @property {number} [panX] Horizontal pan in percent. Turns off centering.
 * @property {number} [panY] Vertical pan in percent. Turns off centering.
 * @property {boolean} [center] Center the content. Takes precedence over
 *   `panX` and `panY`.
 * @property {boolean} [instant=false] Skip the transition.
 */

/**
 * Options for methods that animate a single change: `zoomTo()`,
 * `zoomToAt()`, `panTo()` and `center()`.
 * @typedef {object} DomPanZoomTransitionOptions
 * @property {boolean} [instant=false] Skip the transition.
 */

/**
 * Options for the step methods: `zoomIn()`, `zoomOut()`, `panLeft()`,
 * `panRight()`, `panUp()` and `panDown()`.
 * @typedef {object} DomPanZoomStepOptions
 * @property {number} [step] Step in percent. Defaults to the `zoomStep` or
 *   `panStep` option.
 * @property {boolean} [instant=false] Skip the transition.
 */

/**
 * Point in the unzoomed panZoom element, see {@link domPanZoom#zoomToAt}.
 * @typedef {object} DomPanZoomPoint
 * @property {number} x Horizontal coordinate, in pixels or percent.
 * @property {number} y Vertical coordinate, in pixels or percent.
 * @property {boolean} [percent=false] Read `x` and `y` as percent of the
 *   panZoom element's size.
 */

/**
 * Options for the domPanZoom constructor. Only `wrapperElement` and
 * `panZoomElement` are required.
 * @typedef {object} DomPanZoomOptions
 * @property {Element | string} wrapperElement The wrapper element, or a
 *   selector for it. The wrapper clips the panZoom element.
 * @property {Element | string} panZoomElement The element to pan and zoom,
 *   or a selector for it.
 * @property {boolean} [center=true] Start with a centered position. Overrides
 *   `initialPanX` and `initialPanY`.
 * @property {'contain' | 'cover' | false} [bounds='contain'] Limit the
 *   panZoom element to the wrapper, similar to CSS `background-size`. Can
 *   raise the effective minimum zoom, see {@link domPanZoom#getMinZoom}.
 *   `false` disables bounds.
 * @property {number} [minZoom=0.1] Minimum zoom.
 * @property {number} [maxZoom=10] Maximum zoom.
 * @property {boolean} [panEnabled=true] Allow panning by mouse drag or touch.
 * @property {boolean} [zoomEnabled=true] Allow zooming by wheel, pinch or
 *   double-click.
 * @property {number} [panStep=10] Default step in percent for `panLeft()`,
 *   `panRight()`, `panUp()` and `panDown()`.
 * @property {number} [zoomStep=50] Default step in percent for `zoomIn()`
 *   and `zoomOut()`.
 * @property {number} [zoomSpeedWheel=1] Mouse wheel zoom speed.
 * @property {boolean | ((ev: WheelEvent) => boolean)} [mouseWheelRequiresKey=false]
 *   When `true`, wheel zoom requires alt, ctrl, meta or shift. A function
 *   receives the wheel event and returns whether to zoom.
 * @property {boolean} [dblClickZoomEnabled=false] Zoom in at the cursor on
 *   double-click.
 * @property {number} [zoomSpeedPinch=4] Pinch zoom speed.
 * @property {DomPanZoomZoom} [initialZoom='contain'] Initial zoom level.
 * @property {number} [initialPanX=0] Initial horizontal pan in percent.
 *   Ignored while `center` is `true`.
 * @property {number} [initialPanY=0] Initial vertical pan in percent.
 *   Ignored while `center` is `true`.
 * @property {number} [transitionSpeed=400] Transition duration in
 *   milliseconds for non-instant pans and zooms.
 * @property {DomPanZoomEventCallback | null} [onInit=null] Called once after
 *   initialization.
 * @property {DomPanZoomEventCallback | null} [onChange=null] Called whenever
 *   the position is applied.
 * @property {DomPanZoomEventCallback | null} [onZoom=null] Called after zooming.
 * @property {DomPanZoomEventCallback | null} [onPan=null] Called after panning.
 */

/**
 * Pan and zoom any DOM element inside a wrapper element.
 *
 * The class name is lower camelCase (`domPanZoom`, not `DomPanZoom`) on
 * purpose: it matches the package's original public name, which is also the
 * UMD browser global (`window.domPanZoom`). Renaming it would break existing
 * consumers.
 */
export default class domPanZoom {
  /**
   * Create an instance and initialize it.
   * @param {DomPanZoomOptions} options
   * @throws {Error} When `wrapperElement` or `panZoomElement` is missing, is
   *   not an Element, or is a selector that matches nothing.
   */
  constructor(options) {
    const defaultOptions = {
      // The wrapper and container element
      // You can use an element object or a selector string
      wrapperElement: null,
      panZoomElement: null,

      // Start with a centered position
      // This option overrides options initalPanX and initialPanY
      center: true,

      // Setting the option bounds to 'contain' or 'cover' limits the boundries of the panZoomElement to the wrapperElement
      // This works similar to the CSS property 'background-size: contain / cover'
      // Disable bound by setting this option to 'false'
      // This option might effect the option minZoom
      bounds: 'contain',

      // Minimum and maximum zoom
      minZoom: 0.1,
      maxZoom: 10,

      // Enable or disable user panning and zooming
      panEnabled: true,
      zoomEnabled: true,

      // How many percent to pan by default with the panning methods panLeft, panRight, panUp and panDown
      panStep: 10,

      // How many percent to zoom by default with the methods zoomIn and zoomOut
      zoomStep: 50,

      // The speed in which to zoom when using mouse wheel
      zoomSpeedWheel: 1,

      // When true or a function, require a modifier key before wheel zoom
      mouseWheelRequiresKey: false,

      // Zoom in on double-click
      dblClickZoomEnabled: false,

      // The speed in which to zoom when pinching with touch gestures
      // TODO this seems to not work correctly
      zoomSpeedPinch: 4,

      // Initial zoom
      // Use any zoom value between the options minZoom and maxZoom
      // Use 'cover' or 'contain' to limit the panZoomElement bounds to the wrapperElement
      initialZoom: 'contain',

      // Initial pan in percent
      // The option 'center' has to be 'false' for initial panning to work
      initialPanX: 0,
      initialPanY: 0,

      // Transition speed for panning and zooming in milliseconds
      // Higher values are slower
      transitionSpeed: 400,

      // Events
      onInit: null,
      onChange: null,
      onZoom: null,
      onPan: null
    };

    /**
     * The options passed to the constructor, merged with the defaults. Can be
     * changed at runtime; see the README for which changes need `resize()`.
     * @type {DomPanZoomOptions}
     */
    this.options = Object.assign({}, defaultOptions, options);

    /**
     * Minimum zoom required by bounds, computed in adjustMinZoomForBounds()
     * @private
     */
    this.boundsMinZoom = 0;

    this.init();
  }

  /**
   * Initialize the instance. The constructor calls this. Has no effect on an
   * initialized instance, so listeners are never attached twice. After
   * {@link domPanZoom#destroy}, attaches the listeners again and reapplies
   * the initial zoom and pan.
   * @returns {this}
   */
  init() {
    if (this._initialized) {
      return this;
    }

    // Init containers
    const wrapper = this.getWrapper();
    const container = this.getContainer();

    // Add styles
    this.updateInteractionCursor();
    wrapper.style.overflow = 'hidden';

    // Cache
    /** @private */
    this.evCache = [];
    /** @private */
    this.pinchDiffCache = 0;
    /** @private */
    this.pinchMoveCache = null;
    /** @private */
    this.previousEvent = null;
    /** @private */
    this.blockPan = false;

    // Attach events
    this.attachEvents();
    /** @private */
    this._initialized = true;

    // Compute the minimum zoom required by bounds
    this.adjustMinZoomForBounds();

    /**
     * Current zoom level. Prefer {@link domPanZoom#getZoom} for reading and
     * the zoom methods for changing it.
     * @type {number}
     */
    this.zoom = this.sanitizeZoom(this.options.initialZoom);

    /**
     * Horizontal translation in pixels, as in the `transform` matrix.
     * @type {number}
     */
    this.x = this.options.initialPanX;

    /**
     * Vertical translation in pixels, as in the `transform` matrix.
     * @type {number}
     */
    this.y = this.options.initialPanY;

    // Set position
    if (this.options.center) {
      this.center(true);
    } else {
      this.panTo(this.options.initialPanX, this.options.initialPanY, true);
    }

    // Trigger event
    this.fireEvent('onInit', this.getPosition());

    return this;
  }

  /**
   * Update the wrapper cursor based on panEnabled
   * @private
   */
  updateInteractionCursor() {
    const wrapper = this.getWrapper();
    if (!wrapper) {
      return;
    }

    wrapper.style.cursor = this.options.panEnabled ? 'grab' : '';
  }

  /**
   * Check whether wheel zoom is allowed for the current event
   * @private
   */
  isMouseWheelZoomAllowed(ev) {
    const requirement = this.options.mouseWheelRequiresKey;
    if (!requirement) {
      return true;
    }
    if (typeof requirement === 'function') {
      return requirement(ev);
    }
    return ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey;
  }

  /**
   * Read `instant` from a boolean or a {@link DomPanZoomTransitionOptions}
   * object
   * @private
   * @param {boolean | DomPanZoomTransitionOptions} [arg]
   * @returns {boolean}
   */
  resolveInstant(arg) {
    if (arg && typeof arg === 'object') {
      return arg.instant === true;
    }
    return Boolean(arg);
  }

  /**
   * Normalize the step method arguments: `(step, instant)`, `(instant)` or
   * `({ step, instant })`
   * @private
   * @param {number} defaultStep The `zoomStep` or `panStep` option
   * @param {number | boolean | DomPanZoomStepOptions} [step]
   * @param {boolean} [instant]
   * @returns {{ step: number, instant: boolean }}
   */
  resolveStepArgs(defaultStep, step, instant) {
    if (typeof step === 'number') {
      return { step: step || defaultStep, instant: Boolean(instant) };
    }
    if (typeof step === 'boolean') {
      return { step: defaultStep, instant: step };
    }
    if (step) {
      return {
        step: step.step || defaultStep,
        instant: step.instant === true
      };
    }
    return { step: defaultStep, instant: Boolean(instant) };
  }

  /**
   * Fire an event from the options
   * @private
   */
  fireEvent(event, pass) {
    if (this.options[event]) {
      this.options[event].call(this, pass);
    }
  }

  /**
   * Recalculate the minimum zoom required by bounds, leaving this.options
   * untouched (getMinZoom combines both)
   * @private
   */
  adjustMinZoomForBounds() {
    this.boundsMinZoom = 0;

    if (!this.options.bounds) {
      return;
    }

    const wrapper = this.getWrapper();
    const container = this.getContainer();
    if (!wrapper || !container) {
      return;
    }

    const fitZoom = computeFitZoom(
      this.getWrapperSize(),
      this.getContainerSize(),
      this.options.bounds
    );

    // No bounds limit while the container is unmeasured (e.g. hidden)
    if (fitZoom !== null) {
      this.boundsMinZoom = fitZoom;
    }
  }

  /**
   * Unscaled wrapper size in pixels
   * @private
   */
  getWrapperSize() {
    const wrapper = this.getWrapper();
    return { width: wrapper.clientWidth, height: wrapper.clientHeight };
  }

  /**
   * Unscaled panZoom element size in pixels
   * @private
   */
  getContainerSize() {
    const container = this.getContainer();
    return { width: container.clientWidth, height: container.clientHeight };
  }

  /**
   * Recalculate bounds after the wrapper or panZoom element changes size, or
   * after changing `options.bounds`. Clamps the current zoom and position to
   * the new limits.
   * @returns {this}
   */
  resize() {
    const zoom = this.zoom;
    this.adjustMinZoomForBounds();
    this.zoom = this.sanitizeZoom(zoom);
    this.setPosition(true);
    return this;
  }

  /**
   * Attach events
   * @private
   */
  attachEvents() {
    // Aborting this signal in destroy() removes every listener below
    /** @private */
    this._abort = new AbortController();
    const { signal } = this._abort;

    // Event while mouse moving
    const setPositionEvent = (ev) => {
      if (this.blockPan === true || !this.options.panEnabled) {
        return;
      }

      let event = ev;
      if (ev.touches && ev.touches.length) {
        event = ev.touches[0];
      }

      let movementX = 0;
      let movementY = 0;

      if (this.previousEvent) {
        movementX = event.pageX - this.previousEvent.pageX;
        movementY = event.pageY - this.previousEvent.pageY;
      }

      this.x += movementX;
      this.y += movementY;
      this.setPosition(true);

      this.previousEvent = event;

      // Trigger event
      this.fireEvent('onPan', this.getPosition());
    };

    let mouseUpTouchEndEvent;

    const addDocumentPanListeners = () => {
      if (this._documentPanListening) {
        return;
      }

      /** @private */
      this._documentPanListening = true;
      document.addEventListener('mousemove', setPositionEvent, {
        passive: true,
        signal
      });
      document.addEventListener('touchmove', setPositionEvent, {
        passive: true,
        signal
      });
      document.addEventListener('mouseup', mouseUpTouchEndEvent, {
        passive: true,
        signal
      });
      document.addEventListener('touchend', mouseUpTouchEndEvent, {
        passive: true,
        signal
      });
      document.addEventListener('touchcancel', mouseUpTouchEndEvent, {
        passive: true,
        signal
      });
    };

    const removeDocumentPanListeners = () => {
      if (!this._documentPanListening) {
        return;
      }

      this._documentPanListening = false;
      document.removeEventListener('mousemove', setPositionEvent);
      document.removeEventListener('touchmove', setPositionEvent);
      document.removeEventListener('mouseup', mouseUpTouchEndEvent);
      document.removeEventListener('touchend', mouseUpTouchEndEvent);
      document.removeEventListener('touchcancel', mouseUpTouchEndEvent);
    };

    mouseUpTouchEndEvent = () => {
      this.previousEvent = null;
      document.body.style.cursor = null;
      this.updateInteractionCursor();
      removeDocumentPanListeners();
    };

    // Mouse down or touchstart event
    const mouseDownTouchStartEvent = (ev) => {
      if (!this.options.panEnabled) {
        return;
      }

      ev.preventDefault();
      document.body.style.cursor = 'grabbing';
      this.getWrapper().style.cursor = 'grabbing';
      addDocumentPanListeners();
    };

    this.getWrapper().addEventListener('mousedown', mouseDownTouchStartEvent, {
      passive: false,
      signal
    });

    this.getWrapper().addEventListener('touchstart', mouseDownTouchStartEvent, {
      passive: false,
      signal
    });

    // Mouse wheel events
    const mouseWheelEvent = (ev) => {
      if (!this.options.zoomEnabled) {
        return;
      }

      if (!this.isMouseWheelZoomAllowed(ev)) {
        return;
      }

      ev.preventDefault();

      // Delta
      let delta = ev.deltaY;
      if (ev.deltaMode > 0) {
        delta *= 100;
      }

      // Speed
      const speed = this.options.zoomSpeedWheel;

      // Adjust speed (https://github.com/anvaka/panzoom/blob/master/index.js#L884)
      const sign = Math.sign(delta);
      const deltaAdjustedSpeed = 1 - sign * Math.min(0.25, Math.abs((speed * delta) / 128));
      const nextZoom = this.sanitizeZoom(this.zoom * deltaAdjustedSpeed);

      // Get offset to center, then adjust
      const offsetToCenter = this.getEventOffsetToCenter(ev);
      this.adjustPositionByZoom(nextZoom, offsetToCenter.x, offsetToCenter.y);

      // Update position
      this.zoom = nextZoom;
      this.setPosition(true);

      // Trigger event
      this.fireEvent('onZoom', this.getPosition());
    };

    this.getWrapper().addEventListener('wheel', mouseWheelEvent, {
      passive: false,
      signal
    });

    const doubleClickEvent = (ev) => {
      if (!this.options.dblClickZoomEnabled || !this.options.zoomEnabled) {
        return;
      }

      ev.preventDefault();

      const zoomStep = (100 + this.options.zoomStep) / 100;
      const nextZoom = this.sanitizeZoom(this.zoom * zoomStep);
      const offsetToCenter = this.getEventOffsetToCenter(ev);
      this.adjustPositionByZoom(nextZoom, offsetToCenter.x, offsetToCenter.y);
      this.zoom = nextZoom;
      this.setPosition(true);
      this.fireEvent('onZoom', this.getPosition());
    };

    this.getWrapper().addEventListener('dblclick', doubleClickEvent, {
      passive: false,
      signal
    });

    // Pinch events
    const pointerDownEvent = (ev) => {
      this.evCache.push(ev);
      /** @private */
      this.zoomCache = this.zoom;
      /** @private */
      this.xCache = this.x;
      /** @private */
      this.yCache = this.y;

      if (this.evCache.length === 2) {
        this.blockPan = true;
        this.pinchDiffCache = this.getTouchEventsDistance(
          this.evCache[0],
          this.evCache[1]
        );
        /** @private */
        this.touchEventsCenterCache = this.getTouchEventsCenter(
          this.evCache[0],
          this.evCache[1]
        );
      }
    };

    this.getWrapper().addEventListener('pointerdown', pointerDownEvent, {
      passive: false,
      signal
    });

    const pointerMoveEvent = (ev) => {
      for (let i = 0; i < this.evCache.length; i++) {
        if (ev.pointerId === this.evCache[i].pointerId) {
          this.evCache[i] = ev;
          break;
        }
      }

      // Proceed if two touch gestures detected
      if (this.evCache.length === 2 && this.options.zoomEnabled) {
        // Calculate distance between fingers
        let pinchDiff = this.getTouchEventsDistance(
          this.evCache[0],
          this.evCache[1]
        );
        pinchDiff -= this.pinchDiffCache;

        let pinchDiffPercent = pinchDiff / this.getContainer().clientWidth;
        pinchDiffPercent *= this.options.zoomSpeedPinch;
        pinchDiffPercent += 1;

        const nextZoom = this.sanitizeZoom(this.zoomCache * pinchDiffPercent);

        // Get offset to center, then adjust
        const touchEventsCenter = this.getTouchEventsCenter(
          this.evCache[0],
          this.evCache[1]
        );
        const offsetToCenter = this.getEventOffsetToCenter({
          target: this.evCache[0].target,
          clientX: touchEventsCenter.clientX,
          clientY: touchEventsCenter.clientY
        });
        this.adjustPositionByZoom(nextZoom, offsetToCenter.x, offsetToCenter.y);

        // Adjust position when moving while pinching
        const touchEventsCenterDiff = {
          x: touchEventsCenter.clientX - this.touchEventsCenterCache.clientX,
          y: touchEventsCenter.clientY - this.touchEventsCenterCache.clientY
        };
        this.x = this.xCache + touchEventsCenterDiff.x;
        this.y = this.yCache + touchEventsCenterDiff.y;

        // Update position
        this.zoom = nextZoom;
        this.setPosition(true);

        // Trigger events
        this.fireEvent('onZoom', this.getPosition());
        this.fireEvent('onPan', this.getPosition());
      }
    };

    this.getWrapper().addEventListener('pointermove', pointerMoveEvent, {
      passive: false,
      signal
    });

    const pointerUpEvent = (ev) => {
      for (var i = 0; i < this.evCache.length; i++) {
        if (this.evCache[i].pointerId === ev.pointerId) {
          this.evCache.splice(i, 1);
          break;
        }
      }

      if (this.evCache.length < 2) {
        this.blockPan = false;
      }
    };

    ['pointerup', 'pointercancel', 'pointerout', 'pointerleave'].forEach(
      (event) => {
        this.getWrapper().addEventListener(event, pointerUpEvent, {
          passive: false,
          signal
        });
      }
    );
  }

  /**
   * Remove all event listeners and reset the cursors. Call before creating a
   * new instance on the same elements. {@link domPanZoom#init} re-initializes
   * a destroyed instance.
   * @returns {this}
   */
  destroy() {
    if (!this._initialized) {
      return this;
    }

    // Aborting removes the mouseup handler, so reset a mid-drag cursor here
    if (this._documentPanListening) {
      document.body.style.cursor = '';
    }
    this.getWrapper().style.cursor = '';

    this._abort.abort();
    this._abort = null;
    this._documentPanListening = false;
    this._initialized = false;
    return this;
  }

  /**
   * https://stackoverflow.com/questions/8389156/what-substitute-should-we-use-for-layerx-layery-since-they-are-deprecated-in-web
   * @private
   */
  getEventOffsetToParent(ev) {
    let el = ev.target;
    let x = 0;
    let y = 0;

    while (el && !isNaN(el.offsetLeft) && !isNaN(el.offsetTop)) {
      x += el.offsetLeft - el.scrollLeft;
      y += el.offsetTop - el.scrollTop;
      el = el.offsetParent;
    }

    x = ev.clientX - x;
    y = ev.clientY - y;

    return { x: x, y: y };
  }

  /**
   * Get the event offset to the center
   * @private
   */
  getEventOffsetToCenter(ev) {
    const wrapper = this.getWrapper();
    const container = this.getContainer();
    const diffX = wrapper.clientWidth - container.clientWidth;
    const diffY = wrapper.clientHeight - container.clientHeight;
    const centerX = diffX * 0.5;
    const centerY = diffY * 0.5;

    const offsetToCenter = {
      x: 0,
      y: 0
    };

    if (ev) {
      const offsetToParent = this.getEventOffsetToParent(ev);
      offsetToCenter.x =
        (wrapper.clientWidth / 2 - offsetToParent.x - window.scrollX) * -1;
      offsetToCenter.y =
        (wrapper.clientHeight / 2 - offsetToParent.y - window.scrollY) * -1;
    }

    const offsetX = this.x - centerX - offsetToCenter.x;
    const offsetY = this.y - centerY - offsetToCenter.y;

    return {
      x: offsetX,
      y: offsetY
    };
  }

  /**
   * Get the offset for zooming while keeping a content point fixed on screen
   * @private
   */
  getContentPointOffsetToCenter(contentX, contentY) {
    const wrapper = this.getWrapper();
    const container = this.getContainer();
    const diffX = wrapper.clientWidth - container.clientWidth;
    const diffY = wrapper.clientHeight - container.clientHeight;
    const centerX = diffX * 0.5;
    const centerY = diffY * 0.5;

    const layoutOffset = this.getContainerLayoutOffset();
    const pointInWrapperX = layoutOffset.x + contentX;
    const pointInWrapperY = layoutOffset.y + contentY;

    const offsetToCenter = {
      x: (wrapper.clientWidth / 2 - pointInWrapperX) * -1,
      y: (wrapper.clientHeight / 2 - pointInWrapperY) * -1
    };

    const offsetX = this.x - centerX - offsetToCenter.x;
    const offsetY = this.y - centerY - offsetToCenter.y;

    return {
      x: offsetX,
      y: offsetY
    };
  }

  /**
   * Untransformed position of the panZoom element in the wrapper, like
   * offsetLeft / offsetTop. SVG elements have no offsets, so they are
   * measured with the transform briefly removed.
   * @private
   * @returns {{ x: number, y: number }}
   */
  getContainerLayoutOffset() {
    const container = this.getContainer();
    if (container instanceof HTMLElement) {
      return { x: container.offsetLeft, y: container.offsetTop };
    }

    const wrapper = this.getWrapper();
    const { transform, transition } = container.style;

    // Without a transition, removing and restoring the transform is not
    // animated
    container.style.transition = 'none';
    container.style.transform = 'none';
    const containerRect = container.getBoundingClientRect();
    const wrapperRect = wrapper.getBoundingClientRect();
    container.style.transform = transform;

    // Apply the restored transform before the transition comes back, so it
    // does not animate from 'none'
    container.getBoundingClientRect();
    container.style.transition = transition;

    return {
      x:
        containerRect.left -
        wrapperRect.left -
        wrapper.clientLeft +
        wrapper.scrollLeft,
      y:
        containerRect.top -
        wrapperRect.top -
        wrapper.clientTop +
        wrapper.scrollTop
    };
  }

  /**
   * Get the distance between two touch events
   * @private
   */
  getTouchEventsDistance(ev1, ev2) {
    return Math.abs(Math.hypot(ev1.pageX - ev2.pageX, ev1.pageY - ev2.pageY));
  }

  /**
   * Get the center point between two touch events
   * @private
   */
  getTouchEventsCenter(ev1, ev2) {
    return {
      pageX: (ev1.pageX + ev2.pageX) / 2,
      pageY: (ev1.pageY + ev2.pageY) / 2,
      clientX: (ev1.clientX + ev2.clientX) / 2,
      clientY: (ev1.clientY + ev2.clientY) / 2
    };
  }

  /**
   * Get the current zoom and translation.
   * @returns {DomPanZoomPosition}
   */
  getPosition() {
    return {
      zoom: this.zoom,
      x: this.x,
      y: this.y
    };
  }

  /**
   * Clamp to bounds and apply the current zoom and translation
   * @private
   */
  setPosition(instant) {
    this.transition(!instant);

    // Fit to bounds
    if (this.options.bounds) {
      const wrapper = this.getWrapperSize();
      const container = this.getContainerSize();
      this.x = clampAxisToBounds(
        this.x,
        wrapper.width,
        container.width,
        this.zoom
      );
      this.y = clampAxisToBounds(
        this.y,
        wrapper.height,
        container.height,
        this.zoom
      );
    }

    // Set position
    this.getContainer().style.transform =
      'matrix(' +
      this.zoom +
      ', 0, 0, ' +
      this.zoom +
      ', ' +
      this.x +
      ', ' +
      this.y +
      ')';

    // Trigger event
    this.fireEvent('onChange', this.getPosition());

    // Return instance
    return this;
  }

  /**
   * Resolve 'cover' / 'contain' and clamp to the zoom limits
   * @private
   * @param {DomPanZoomZoom} zoom
   * @returns {number}
   */
  sanitizeZoom(zoom) {
    // Get values for 'cover' and 'contain'
    if (zoom === 'cover' || zoom === 'contain') {
      // TODO is first cebter OK?
      this.center(true, true);

      const fitZoom = computeFitZoom(
        this.getWrapperSize(),
        this.getContainerSize(),
        zoom
      );

      // Fall back to the original size while the container is unmeasured
      // (e.g. hidden); minZoom / maxZoom still apply below
      zoom = fitZoom === null ? 1 : fitZoom;
    }

    // Adjust for minZoom
    const minZoom = this.getMinZoom();
    if (zoom < minZoom) {
      zoom = minZoom;
    }

    // Adjust for maxZoom
    const maxZoom = this.getMaxZoom();
    if (zoom > maxZoom) {
      zoom = maxZoom;
    }

    return zoom;
  }

  /**
   * Get the current zoom level.
   * @returns {number}
   */
  getZoom() {
    return this.zoom;
  }

  /**
   * Get the effective minimum zoom. Bounds can raise it above
   * `options.minZoom` so the content still fits, but it never exceeds
   * {@link domPanZoom#getMaxZoom}, which wins when the two conflict.
   * @returns {number}
   */
  getMinZoom() {
    return Math.min(
      Math.max(this.options.minZoom, this.boundsMinZoom),
      this.getMaxZoom()
    );
  }

  /**
   * Get the maximum zoom (the current `maxZoom` option).
   * @returns {number}
   */
  getMaxZoom() {
    return this.options.maxZoom;
  }

  /**
   * Get the range the translation (`x` / `y`, in pixels, as in the
   * `transform` matrix) is clamped to at the current zoom, so the content
   * stays within `bounds`. `minX === maxX` means horizontal panning is
   * locked; same for `minY` / `maxY`.
   * @returns {DomPanZoomPanBounds | null} The allowed range, or `null` when
   *   `bounds` is `false` (unbounded).
   */
  getPanBounds() {
    if (!this.options.bounds) {
      return null;
    }

    const wrapper = this.getWrapperSize();
    const container = this.getContainerSize();
    const x = getAxisBounds(wrapper.width, container.width, this.zoom);
    const y = getAxisBounds(wrapper.height, container.height, this.zoom);
    return { minX: x.min, maxX: x.max, minY: y.min, maxY: y.max };
  }

  /**
   * Reset to the initial zoom and pan from the options.
   * @param {boolean | DomPanZoomResetOptions} [arg] `true` to reset
   *   instantly, or an object that overrides the initial values.
   * @returns {this}
   */
  reset(arg) {
    let instant = false;
    let zoom = this.options.initialZoom;
    let panX = this.options.initialPanX;
    let panY = this.options.initialPanY;
    let useCenter = this.options.center;

    if (typeof arg === 'boolean') {
      instant = arg;
    } else if (arg && typeof arg === 'object') {
      instant = arg.instant === true;
      if (arg.zoom !== undefined) {
        zoom = arg.zoom;
      }
      if (arg.panX !== undefined) {
        panX = arg.panX;
        useCenter = false;
      }
      if (arg.panY !== undefined) {
        panY = arg.panY;
        useCenter = false;
      }
      if (arg.center !== undefined) {
        useCenter = arg.center;
      }
    }

    this.zoom = this.sanitizeZoom(zoom);

    if (useCenter) {
      this.center(true, true);
    } else {
      this.panTo(panX, panY, true, true);
    }

    this.setPosition(instant);
    this.fireEvent('onZoom', this.getPosition());
    this.fireEvent('onPan', this.getPosition());
    return this;
  }

  /**
   * Zoom to a level, keeping the center of the wrapper fixed.
   * @param {DomPanZoomZoom} zoom Target zoom, clamped to the zoom limits.
   * @param {boolean | DomPanZoomTransitionOptions} [options] `true` or
   *   `{ instant: true }` to skip the transition.
   * @returns {this}
   */
  zoomTo(zoom, options) {
    const instant = this.resolveInstant(options);

    // Sanitize zoom
    const nextZoom = this.sanitizeZoom(zoom);

    // Get offset to center, then adjust
    const offsetToCenter = this.getEventOffsetToCenter();
    this.adjustPositionByZoom(nextZoom, offsetToCenter.x, offsetToCenter.y);

    // Set new zoom
    this.zoom = nextZoom;
    this.setPosition(instant);

    // Trigger event
    this.fireEvent('onZoom', this.getPosition());

    // Return instance
    return this;
  }

  /**
   * Zoom to a level while keeping a point of the content fixed on screen.
   * @param {DomPanZoomZoom} zoom Target zoom, clamped to the zoom limits.
   * @param {DomPanZoomPoint} point Point in the unzoomed panZoom element.
   * @param {boolean | DomPanZoomTransitionOptions} [options] `true` or
   *   `{ instant: true }` to skip the transition.
   * @returns {this}
   */
  zoomToAt(zoom, point, options) {
    const instant = this.resolveInstant(options);
    const nextZoom = this.sanitizeZoom(zoom);

    const container = this.getContainer();
    const contentX = point.percent
      ? (point.x / 100) * container.clientWidth
      : point.x;
    const contentY = point.percent
      ? (point.y / 100) * container.clientHeight
      : point.y;

    const offsetToCenter = this.getContentPointOffsetToCenter(
      contentX,
      contentY
    );
    this.adjustPositionByZoom(nextZoom, offsetToCenter.x, offsetToCenter.y);
    this.zoom = nextZoom;
    this.setPosition(instant);

    this.fireEvent('onZoom', this.getPosition());
    return this;
  }

  /**
   * Zoom in by a percentage of the current zoom.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.zoomStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  zoomIn(step, instant) {
    return this.zoomInOut(step, instant, 'in');
  }

  /**
   * Zoom out by a percentage of the current zoom.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.zoomStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  zoomOut(step, instant) {
    return this.zoomInOut(step, instant, 'out');
  }

  /**
   * Zoom in or out
   * @private
   */
  zoomInOut(stepArg, instantArg, direction) {
    const { step, instant } = this.resolveStepArgs(
      this.options.zoomStep,
      stepArg,
      instantArg
    );

    // Calculate nextZoom
    const currentZoom = this.zoom;
    let zoomStep = (100 + step) / 100;
    if (direction === 'out') {
      zoomStep = 1 / zoomStep;
    }
    const nextZoom = currentZoom * zoomStep;

    // Update zoom
    return this.zoomTo(nextZoom, instant);
  }

  /**
   * Adjust position when zooming
   * @private
   */
  adjustPositionByZoom(zoom, x, y) {
    const currentZoom = this.zoom;
    const zoomGrowth = (zoom - currentZoom) / currentZoom;

    const container = this.getContainer();
    const maxOffsetX = container.clientWidth * 0.5 * currentZoom;
    const maxOffsetY = container.clientHeight * 0.5 * currentZoom;

    if (x > maxOffsetX) {
      x = maxOffsetX;
    }
    if (x < -maxOffsetX) {
      x = -maxOffsetX;
    }

    if (y > maxOffsetY) {
      y = maxOffsetY;
    }
    if (y < -maxOffsetY) {
      y = -maxOffsetY;
    }

    this.x += x * zoomGrowth;
    this.y += y * zoomGrowth;
  }

  /**
   * Center the panZoom element within the wrapper.
   * @param {boolean | DomPanZoomTransitionOptions} [options] `true` or
   *   `{ instant: true }` to skip the transition.
   * @param {boolean} [ignorePosition=false] Internal: update `x` and `y`
   *   without applying the position.
   * @returns {this}
   */
  center(options, ignorePosition) {
    return this.panTo(50, 50, options, ignorePosition);
  }

  /**
   * Get the point of the content at the center of the wrapper.
   * @param {boolean} [pixelValues=false] Return pixels in the zoomed content
   *   instead of percent.
   * @returns {{ x: number, y: number }}
   */
  getPan(pixelValues) {
    return {
      x: this.getPanX(pixelValues),
      y: this.getPanY(pixelValues)
    };
  }

  /**
   * Get the horizontal component of {@link domPanZoom#getPan}.
   * @param {boolean} [pixelValues=false] Return pixels instead of percent.
   * @returns {number}
   */
  getPanX(pixelValues) {
    const wrapper = this.getWrapper();
    const container = this.getContainer();
    let panX = wrapper.clientWidth * 0.5 + this.x * -1;
    panX += (this.zoom - 1) * (container.clientWidth * 0.5);
    const percentX = (panX / (container.clientWidth * this.zoom)) * 100;
    return pixelValues ? panX : percentX;
  }

  /**
   * Get the vertical component of {@link domPanZoom#getPan}.
   * @param {boolean} [pixelValues=false] Return pixels instead of percent.
   * @returns {number}
   */
  getPanY(pixelValues) {
    const wrapper = this.getWrapper();
    const container = this.getContainer();
    let panY = wrapper.clientHeight * 0.5 + this.y * -1;
    panY += (this.zoom - 1) * (container.clientHeight * 0.5);
    const percentY = (panY / (container.clientHeight * this.zoom)) * 100;
    return pixelValues ? panY : percentY;
  }

  /**
   * Pan so the given point of the content is at the center of the wrapper.
   * @param {number} x Horizontal position in percent (50 is the center).
   * @param {number} y Vertical position in percent (50 is the center).
   * @param {boolean | DomPanZoomTransitionOptions} [options] `true` or
   *   `{ instant: true }` to skip the transition.
   * @param {boolean} [ignorePosition=false] Internal: update `x` and `y`
   *   without applying the position.
   * @returns {this}
   */
  panTo(x, y, options, ignorePosition) {
    const instant = this.resolveInstant(options);
    const wrapper = this.getWrapper();
    const container = this.getContainer();

    let panX = ((container.clientWidth * this.zoom * x) / 100) * -1;
    panX += (this.zoom - 1) * (container.clientWidth * 0.5);
    panX += wrapper.clientWidth * 0.5;

    let panY = ((container.clientHeight * this.zoom * y) / 100) * -1;
    panY += (this.zoom - 1) * (container.clientHeight * 0.5);
    panY += wrapper.clientHeight * 0.5;

    this.x = panX;
    this.y = panY;

    // Update position
    if (!ignorePosition) {
      this.setPosition(instant);
    }

    // Trigger event
    this.fireEvent('onPan', this.getPosition());

    // Return instance
    return this;
  }

  /**
   * Pan left by a percentage of the panZoom element's width.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.panStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  panLeft(step, instant) {
    return this.pan(step, instant, 'left');
  }

  /**
   * Pan right by a percentage of the panZoom element's width.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.panStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  panRight(step, instant) {
    return this.pan(step, instant, 'right');
  }

  /**
   * Pan up by a percentage of the panZoom element's height.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.panStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  panUp(step, instant) {
    return this.pan(step, instant, 'up');
  }

  /**
   * Pan down by a percentage of the panZoom element's height.
   * @param {number | boolean | DomPanZoomStepOptions} [step=options.panStep]
   *   Step in percent, or `{ step, instant }`. Pass a boolean here instead to
   *   use the default step and set `instant`.
   * @param {boolean} [instant=false] Skip the transition.
   * @returns {this}
   */
  panDown(step, instant) {
    return this.pan(step, instant, 'down');
  }

  /**
   * Pan in a direction, used by panLeft / panRight / panUp / panDown
   * @private
   */
  pan(stepArg, instantArg, direction) {
    const { step, instant } = this.resolveStepArgs(
      this.options.panStep,
      stepArg,
      instantArg
    );

    const container = this.getContainer();
    const panWidth = ((container.clientWidth * step) / 100) * this.zoom;
    const panHeight = ((container.clientHeight * step) / 100) * this.zoom;

    if (direction === 'left') {
      this.x -= panWidth;
    } else if (direction === 'right') {
      this.x += panWidth;
    } else if (direction === 'up') {
      this.y -= panHeight;
    } else if (direction === 'down') {
      this.y += panHeight;
    }

    // Update position
    this.setPosition(instant);

    // Trigger event
    this.fireEvent('onPan', this.getPosition());

    // Return instance
    return this;
  }

  /**
   * Get the wrapper element
   * @private
   * @returns {HTMLElement | SVGElement}
   */
  getWrapper() {
    // Return element if it is cached
    if (this.wrapperElement) {
      return this.wrapperElement;
    }

    // Abort if option is empty
    if (!this.options.wrapperElement) {
      throw new Error('The option wrapperElement is required.');
    }

    // Find the element if selector provided
    if (typeof this.options.wrapperElement === 'string') {
      this.options.wrapperElement = document.querySelector(
        this.options.wrapperElement
      );
    }

    // Cache element if valid
    if (
      this.options.wrapperElement &&
      this.options.wrapperElement instanceof Element
    ) {
      // The library only uses APIs that HTML and SVG elements share (style,
      // clientWidth / clientHeight), see getContainerLayoutOffset()
      /**
       * @private
       * @type {HTMLElement | SVGElement}
       */
      this.wrapperElement = /** @type {HTMLElement | SVGElement} */ (
        this.options.wrapperElement
      );
      return this.wrapperElement;
    }

    throw new Error(
      'The option wrapperElement needs to be a valid selector string or an instance of Element.'
    );
  }

  /**
   * Get the container element
   * @private
   * @returns {HTMLElement | SVGElement}
   */
  getContainer() {
    // Return element if it is cached
    if (this.containerElement) {
      return this.containerElement;
    }

    // Abort if option is empty
    if (!this.options.panZoomElement) {
      throw new Error('The option panZoomElement is required.');
    }

    // Find the element if selector provided
    if (typeof this.options.panZoomElement === 'string') {
      this.options.panZoomElement = document.querySelector(
        this.options.panZoomElement
      );
    }

    // Cache element if valid
    if (
      this.options.panZoomElement &&
      this.options.panZoomElement instanceof Element
    ) {
      // The library only uses APIs that HTML and SVG elements share (style,
      // clientWidth / clientHeight), see getContainerLayoutOffset()
      /**
       * @private
       * @type {HTMLElement | SVGElement}
       */
      this.containerElement = /** @type {HTMLElement | SVGElement} */ (
        this.options.panZoomElement
      );
      return this.containerElement;
    }

    throw new Error(
      'The option panZoomElement needs to be a valid selector string or an instance of Element.'
    );
  }

  /**
   * Enable or disable transitions
   * @private
   */
  transition(enabled) {
    this.getContainer().style.transition = enabled
      ? 'transform ' + this.options.transitionSpeed + 'ms'
      : null;
  }
}
