'use strict';
(() => {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function bounds(camera, viewport, world) {
    const halfX = viewport.width / camera.zoom / 2;
    const halfY = viewport.height / camera.zoom / 2;
    return { ...camera,
      x: halfX * 2 >= world.width ? world.width / 2 : clamp(camera.x, halfX, world.width - halfX),
      y: halfY * 2 >= world.height ? world.height / 2 : clamp(camera.y, halfY, world.height - halfY)
    };
  }
  function pan(camera, dx, dy, viewport, world) {
    return bounds({ ...camera, x: camera.x + dx / camera.zoom, y: camera.y + dy / camera.zoom }, viewport, world);
  }
  function zoom(camera, next, viewport, world) {
    return bounds({ ...camera, zoom: clamp(next, .45, 1.35) }, viewport, world);
  }
  function edgeSpeed(position, size) {
    if (!size) return 0;
    const normalized = (position / size - .5) * 2;
    const magnitude = Math.max(0, Math.abs(normalized) - .62) / .38;
    return Math.sign(normalized) * Math.min(1, magnitude) ** 2 * 340;
  }
  const api = { clamp, bounds, pan, zoom, edgeSpeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.SpatialMath = api;
})();
