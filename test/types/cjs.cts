import domPanZoom = require('dom-pan-zoom');

const options: domPanZoom.DomPanZoomOptions = {
  wrapperElement: '#wrapper',
  panZoomElement: '#content',
  onZoom(position: domPanZoom.DomPanZoomPosition) {
    this.center(true);
    void position;
  }
};

const instance = new domPanZoom(options);
const chained: domPanZoom = instance.zoomIn(true).panTo(50, 50);
const bounds: domPanZoom.DomPanZoomPanBounds | null = instance.getPanBounds();

// @ts-expect-error internal helpers are private
instance.sanitizeZoom(2);

void [chained, bounds];
