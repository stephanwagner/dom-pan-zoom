import { afterEach, describe, expect, it, vi } from 'vitest';
import domPanZoom from '../src/index.js';
import { createFixture, getTransform, setLayoutSize } from './helpers.js';

describe('domPanZoom API', () => {
  /** @type {ReturnType<typeof createFixture>[]} */
  const fixtures = [];

  afterEach(() => {
    while (fixtures.length) {
      fixtures.pop().destroy();
    }
  });

  function setup(options) {
    const fixture = createFixture(options);
    fixtures.push(fixture);
    return fixture;
  }

  it('initializes with the configured zoom and centered pan', () => {
    const { instance } = setup({ initialZoom: 1.5 });

    expect(instance.getZoom()).toBe(1.5);
    expect(instance.getPan().x).toBeCloseTo(50, 1);
    expect(instance.getPan().y).toBeCloseTo(50, 1);
  });

  it('reset restores the initial zoom and pan', () => {
    const { instance } = setup({ initialZoom: 1.5 });

    instance.zoomTo(3, true);
    instance.panTo(20, 80, true);

    instance.reset(true);

    expect(instance.getZoom()).toBe(1.5);
    expect(instance.getPan().x).toBeCloseTo(50, 1);
    expect(instance.getPan().y).toBeCloseTo(50, 1);
  });

  it('cover / contain fall back to zoom 1 while content is unmeasured', () => {
    const { content, instance } = setup({ bounds: 'contain', minZoom: 0.1 });

    // e.g. the element is inside a hidden (display: none) parent
    setLayoutSize(content, 0, 0);
    instance.resize();

    for (const zoom of ['contain', 'cover']) {
      instance.reset({ zoom, instant: true });

      expect(instance.getZoom()).toBe(1);
      expect(instance.getMinZoom()).toBe(0.1);
      expect(Number.isFinite(instance.x)).toBe(true);
      expect(Number.isFinite(instance.y)).toBe(true);
    }
  });

  it('getPanBounds returns null without bounds', () => {
    const { instance } = setup({ bounds: false });

    expect(instance.getPanBounds()).toBe(null);
  });

  it('getPanBounds matches where panning gets clamped', () => {
    // Wrapper and content are both 800x400
    const { instance } = setup({ bounds: 'contain', initialZoom: 2 });

    expect(instance.getPanBounds()).toEqual({
      minX: -400,
      maxX: 400,
      minY: -200,
      maxY: 200
    });

    for (let i = 0; i < 20; i++) instance.panLeft(true);
    for (let i = 0; i < 20; i++) instance.panUp(true);
    expect([instance.x, instance.y]).toEqual([-400, -200]);

    for (let i = 0; i < 20; i++) instance.panRight(true);
    for (let i = 0; i < 20; i++) instance.panDown(true);
    expect([instance.x, instance.y]).toEqual([400, 200]);
  });

  it('getPanBounds locks both axes when the content exactly fits', () => {
    const { instance } = setup({ bounds: 'contain', initialZoom: 1 });

    expect(instance.getPanBounds()).toEqual({
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0
    });
  });

  it('reset accepts option overrides', () => {
    const { instance } = setup({ initialZoom: 1, center: false, initialPanX: 10, initialPanY: 20 });

    instance.reset({ zoom: 2, panX: 30, panY: 40, instant: true });

    expect(instance.getZoom()).toBe(2);
    expect(instance.getPan().x).toBeCloseTo(30, 1);
    expect(instance.getPan().y).toBeCloseTo(40, 1);
  });

  it('resize reclamps zoom when bounds minZoom increases', () => {
    const { wrapper, content, instance } = setup({
      bounds: 'contain',
      minZoom: 0.1,
      initialZoom: 1
    });

    setLayoutSize(wrapper, 400, 200);
    setLayoutSize(content, 800, 400);

    instance.resize();
    const zoomAfterShrink = instance.getZoom();

    expect(zoomAfterShrink).toBeGreaterThanOrEqual(0.5);
    expect(getTransform(content)).not.toBeNull();
  });

  it('bounds raise the effective minZoom without mutating options', () => {
    const { content, instance } = setup({
      bounds: 'contain',
      minZoom: 0.1,
      maxZoom: 5,
      initialZoom: 1
    });

    expect(instance.getMinZoom()).toBe(1);
    expect(instance.getMaxZoom()).toBe(5);
    expect(instance.options.minZoom).toBe(0.1);
    expect(instance.options.maxZoom).toBe(5);

    setLayoutSize(content, 1600, 800);
    instance.resize();

    expect(instance.getMinZoom()).toBe(0.5);
    expect(instance.options.minZoom).toBe(0.1);
  });

  it('effective zoom limits match options when bounds are disabled', () => {
    const { instance } = setup({ bounds: false, minZoom: 0.2, maxZoom: 4 });

    expect(instance.getMinZoom()).toBe(0.2);
    expect(instance.getMaxZoom()).toBe(4);
  });

  it('cover bounds raise the effective minZoom to fill the wrapper', () => {
    const { content, instance } = setup({ bounds: 'cover', minZoom: 0.1 });

    setLayoutSize(content, 1600, 400);
    instance.resize();

    expect(instance.getMinZoom()).toBe(1);
    expect(instance.options.minZoom).toBe(0.1);
  });

  it('effective minZoom never exceeds maxZoom when bounds need more', () => {
    const { content, instance } = setup({ bounds: 'cover', maxZoom: 1 });

    setLayoutSize(content, 400, 400);
    instance.resize();

    expect(instance.getMinZoom()).toBe(1);
    expect(instance.getMaxZoom()).toBe(1);
    expect(instance.getZoom()).toBe(instance.getMinZoom());
  });

  it('getMinZoom returns the minZoom option before bounds are computed', () => {
    let minZoomDuringInit;
    class Probe extends domPanZoom {
      // attachEvents() runs in init() before adjustMinZoomForBounds()
      attachEvents() {
        minZoomDuringInit = this.getMinZoom();
        super.attachEvents();
      }
    }

    const { wrapper, content } = setup();
    const probe = new Probe({ wrapperElement: wrapper, panZoomElement: content, minZoom: 0.3 });
    probe.destroy();

    expect(minZoomDuringInit).toBe(0.3);
  });

  it('zoom option changes apply without calling resize', () => {
    const { instance } = setup({ bounds: false, minZoom: 0.1, maxZoom: 10 });

    instance.options.maxZoom = 2;
    instance.zoomTo(5, true);
    expect(instance.getZoom()).toBe(2);

    instance.options.minZoom = 0.5;
    instance.zoomTo(0.2, true);
    expect(instance.getZoom()).toBe(0.5);
  });

  // Where a content point is drawn, relative to the panZoom element's layout
  // position, with the default transform-origin (the element's center)
  function screenPoint(instance, element, point) {
    const width = element.clientWidth;
    const height = element.clientHeight;
    return {
      x: width / 2 + (point.x - width / 2) * instance.zoom + instance.x,
      y: height / 2 + (point.y - height / 2) * instance.zoom + instance.y
    };
  }

  it('zoomToAt keeps the content point fixed on screen', () => {
    // Content is 800x400
    const { content, instance } = setup({ initialZoom: 1, bounds: false });
    const cases = [
      { from: 1, panTo: null, zoom: 2, point: { x: 100, y: 50 } },
      { from: 1.5, panTo: null, zoom: 4, point: { x: 200, y: 150 } },
      { from: 1.5, panTo: [40, 60], zoom: 4, point: { x: 200, y: 150 } },
      { from: 3, panTo: [70, 20], zoom: 1.2, point: { x: 650, y: 380 } },
      { from: 2, panTo: [30, 30], zoom: 2.5, point: { x: 400, y: 200 } }
    ];

    for (const { from, panTo, zoom, point } of cases) {
      instance.zoomTo(from, true);
      if (panTo) {
        instance.panTo(panTo[0], panTo[1], true);
      }
      const before = screenPoint(instance, content, point);

      instance.zoomToAt(zoom, point, true);

      expect(instance.getZoom()).toBe(zoom);
      const after = screenPoint(instance, content, point);
      expect(after.x).toBeCloseTo(before.x, 6);
      expect(after.y).toBeCloseTo(before.y, 6);
    }
  });

  it('zoomToAt with percent coordinates keeps the same point fixed', () => {
    const { content, instance } = setup({ initialZoom: 1.5, bounds: false });
    instance.panTo(40, 60, true);
    const point = { x: 200, y: 150 };
    const before = screenPoint(instance, content, point);

    // 200 / 800 = 25%, 150 / 400 = 37.5%
    instance.zoomToAt(3, { x: 25, y: 37.5, percent: true }, true);

    const after = screenPoint(instance, content, point);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it('zoomToAt does not depend on the panZoom element position', () => {
    const atOrigin = setup({ initialZoom: 1.5 });
    const offset = setup({ initialZoom: 1.5 });
    Object.defineProperty(offset.content, 'offsetLeft', { value: 30 });
    Object.defineProperty(offset.content, 'offsetTop', { value: 20 });

    atOrigin.instance.zoomToAt(2, { x: 100, y: 50 }, true);
    offset.instance.zoomToAt(2, { x: 100, y: 50 }, true);

    expect(offset.instance.getPosition()).toEqual(
      atOrigin.instance.getPosition()
    );
  });

  it('zoomToAt works with an SVG panZoom element, which has no offsetLeft', () => {
    const html = setup({ initialZoom: 1 });
    html.instance.zoomToAt(2, { x: 100, y: 50 }, true);

    const wrapper = document.createElement('div');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    setLayoutSize(wrapper, 800, 400);
    setLayoutSize(svg, 800, 400);
    wrapper.appendChild(svg);
    document.body.appendChild(wrapper);

    const instance = new domPanZoom({
      wrapperElement: wrapper,
      panZoomElement: svg,
      bounds: false,
      initialZoom: 1,
      transitionSpeed: 0
    });
    fixtures.push({
      destroy() {
        instance.destroy();
        wrapper.remove();
      }
    });

    instance.zoomToAt(2, { x: 100, y: 50 }, true);

    expect(instance.getPosition()).toEqual(html.instance.getPosition());
    expect(Number.isFinite(instance.x)).toBe(true);
    expect(getTransform(svg)).toEqual(getTransform(html.content));
  });

  it('zoomToAt accepts percent coordinates', () => {
    const { instance } = setup({ initialZoom: 1 });

    instance.zoomToAt(2, { x: 25, y: 50, percent: true }, true);

    expect(instance.getZoom()).toBe(2);
  });

  it('zoomIn and zoomOut change zoom relative to zoomStep', () => {
    const { instance } = setup({ initialZoom: 1, zoomStep: 50 });

    instance.zoomIn(true);
    expect(instance.getZoom()).toBe(1.5);

    instance.zoomOut(true);
    expect(instance.getZoom()).toBe(1);
  });

  describe('options-object signatures', () => {
    const isAnimated = (element) =>
      element.style.transition.startsWith('transform');

    it('zoomIn and zoomOut accept { step, instant }', () => {
      const { content, instance } = setup({ initialZoom: 1, zoomStep: 50 });

      instance.zoomIn({ step: 100, instant: true });
      expect(instance.getZoom()).toBe(2);
      expect(isAnimated(content)).toBe(false);

      instance.zoomOut({ step: 100 });
      expect(instance.getZoom()).toBe(1);
      expect(isAnimated(content)).toBe(true);

      // Without step, the zoomStep option applies
      instance.zoomIn({ instant: true });
      expect(instance.getZoom()).toBe(1.5);
      expect(isAnimated(content)).toBe(false);
    });

    it('pan methods accept { step, instant }', () => {
      // Wrapper and content are both 800x400
      const { content, instance } = setup({
        bounds: false,
        initialZoom: 1,
        panStep: 10
      });
      const { x, y } = instance;

      instance.panLeft({ step: 25, instant: true });
      expect(instance.x).toBe(x - 200);
      expect(isAnimated(content)).toBe(false);

      instance.panRight({ step: 25 });
      expect(instance.x).toBe(x);
      expect(isAnimated(content)).toBe(true);

      instance.panUp({ instant: true });
      expect(instance.y).toBe(y - 40);
      instance.panDown({ step: 10, instant: true });
      expect(instance.y).toBe(y);
    });

    it('an object without instant uses the second argument', () => {
      const { content, instance } = setup({ initialZoom: 1, zoomStep: 50 });

      instance.zoomIn({ step: 100 }, true);
      expect(instance.getZoom()).toBe(2);
      expect(isAnimated(content)).toBe(false);

      instance.zoomOut({ step: 100, instant: false }, true);
      expect(isAnimated(content)).toBe(true);
    });

    it('pan methods still accept a numeric string step', () => {
      // Untyped callers may pass a value read from an input
      const { content, instance } = setup({ bounds: false, initialZoom: 1 });
      const { x } = instance;

      instance.panLeft(/** @type {any} */ ('25'), true);

      expect(instance.x).toBe(x - 200);
      expect(isAnimated(content)).toBe(false);
    });

    it('positional and object forms give the same result', () => {
      const a = setup({ initialZoom: 1, bounds: false }).instance;
      const b = setup({ initialZoom: 1, bounds: false }).instance;

      a.zoomIn(20, true).panLeft(15, true).panDown(true);
      b.zoomIn({ step: 20, instant: true })
        .panLeft({ step: 15, instant: true })
        .panDown({ instant: true });

      expect(b.getPosition()).toEqual(a.getPosition());
    });

    it('zoomTo, zoomToAt, panTo and center accept { instant }', () => {
      const { content, instance } = setup({ initialZoom: 1 });
      const calls = [
        (options) => instance.zoomTo(2, options),
        (options) => instance.zoomToAt(3, { x: 10, y: 10 }, options),
        (options) => instance.panTo(20, 30, options),
        (options) => instance.center(options)
      ];

      for (const call of calls) {
        call({ instant: true });
        expect(isAnimated(content)).toBe(false);
        call({ instant: false });
        expect(isAnimated(content)).toBe(true);
        call({});
        expect(isAnimated(content)).toBe(true);
      }
    });
  });

  describe('constructor validation', () => {
    it('throws when called without options', () => {
      expect(() => new domPanZoom()).toThrow(
        'The option wrapperElement is required.'
      );
    });

    it('throws when wrapperElement is missing', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(
        () =>
          new domPanZoom({
            panZoomElement: document.createElement('div')
          })
      ).toThrow('The option wrapperElement is required.');

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('throws when panZoomElement is missing', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(
        () =>
          new domPanZoom({
            wrapperElement: document.createElement('div')
          })
      ).toThrow('The option panZoomElement is required.');

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('throws when a selector matches no element', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(
        () =>
          new domPanZoom({
            wrapperElement: '#missing-wrapper',
            panZoomElement: document.createElement('div')
          })
      ).toThrow(
        'The option wrapperElement needs to be a valid selector string or an instance of Element.'
      );

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('throws when an option is not a selector string or Element', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(
        () =>
          new domPanZoom({
            wrapperElement: document.createElement('div'),
            panZoomElement: 42
          })
      ).toThrow(
        'The option panZoomElement needs to be a valid selector string or an instance of Element.'
      );

      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });
});
