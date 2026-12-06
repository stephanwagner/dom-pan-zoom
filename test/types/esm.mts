import domPanZoom from 'dom-pan-zoom';
import type {
  DomPanZoomOptions,
  DomPanZoomPanBounds,
  DomPanZoomPosition
} from 'dom-pan-zoom';

const options: DomPanZoomOptions = {
  wrapperElement: '#wrapper',
  panZoomElement: document.createElement('div'),
  bounds: 'cover',
  initialZoom: 'contain',
  mouseWheelRequiresKey: (ev) => ev.ctrlKey,
  onChange(position) {
    const zoom: number = this.getZoom();
    const pos: DomPanZoomPosition = position;
    void zoom;
    void pos;
  }
};

const instance = new domPanZoom(options);

// Chaining returns the instance
const chained: domPanZoom = instance
  .zoomIn()
  .zoomIn(20, true)
  .zoomOut(true)
  .zoomTo(2)
  .zoomTo('cover', true)
  .zoomToAt(2, { x: 50, y: 50, percent: true }, true)
  .panLeft()
  .panRight(30, true)
  .panUp(true)
  .panDown(10)
  .panTo(50, 50, true)
  .center(true)
  .reset()
  .reset(true)
  .reset({ zoom: 2, panX: 10, panY: 20, center: false, instant: true })
  .resize()
  .destroy()
  .init();

const zoom: number = instance.getZoom() + instance.getMinZoom() + instance.getMaxZoom();
const position: DomPanZoomPosition = instance.getPosition();
const pan: { x: number; y: number } = instance.getPan(true);
const panX: number = instance.getPanX();
const bounds: DomPanZoomPanBounds | null = instance.getPanBounds();
const xy: number = instance.x + instance.y + instance.zoom;
instance.options.minZoom = 0.5;

// @ts-expect-error options are required
new domPanZoom();

// @ts-expect-error wrapperElement and panZoomElement are required
const missing: DomPanZoomOptions = {};

// @ts-expect-error bounds only accepts 'contain', 'cover' or false
new domPanZoom({ wrapperElement: 'a', panZoomElement: 'b', bounds: 'fill' });

// @ts-expect-error zoom levels are numbers, 'cover' or 'contain'
instance.zoomTo('2');

// @ts-expect-error internal helpers are private
instance.setPosition(true);

// @ts-expect-error internal state is private
instance.evCache;

void [chained, zoom, position, pan, panX, bounds, xy, missing];
