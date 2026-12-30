/*
 * Where a cell of the rover's map stands in the picture of the Moon (art/moon.webp). The picture is
 * taken from straight ahead without perspective, so a cell and a height give one place, and the
 * routes drawn over the picture lie on its ground. Units are cells.
 */
export const ROWS = 16, COLS = 26;
export const TILT = 0.92; // radians above the horizon
export const LIFT = 0.34; // how many cells one unit of PhyCode's height is drawn
export const VIEW = { x: -2.2, y: -2.6, w: 30.4, h: 18.4 };
export const place = (r, c, z = 0) => [c + 0.5, (r + 0.5) * Math.sin(TILT) - z * LIFT * Math.cos(TILT)];
