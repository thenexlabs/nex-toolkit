/**
 * The NixGuard logo, as data: the glowing power ring. This is the one master. Every other copy,
 * in every repository and store, is made from it by build.mjs.
 *
 * Measured from the original 1039px PNG (2024). A white tube, a bright green edge, and a glow
 * that fades out. The glow is stacked strokes, not a filter or a gradient, so every renderer
 * (browsers, sharp, React Native, the social-image generator) draws it the same.
 */
export const BOX = 1040;
export const PATH =
  "M89.5 520.5a431 431 0 1 1 862 0a431 431 0 1 1-862 0z" +
  "M675.9 651.2A204.4 204.4 0 1 0 365.1 651.2M520.5 626V778.5";
export const GREEN = "#34FF02";
export const TUBE = "#FFFFFF";
export const TUBE_WIDTH = 54;
/** One-colour places only (a menu bar, an Android notification, a loading ring). */
export const SOLID = { onDark: "#3BE33B", onLight: "#157F1F", width: 72 };
export const BLACK = "#000000";

/** Distance from the middle of the tube, and how strong the green is there on the original. */
const GLOW = [[35, 0.97], [38, 0.9], [41, 0.76], [44, 0.64], [47, 0.54], [50, 0.44], [53, 0.355], [56, 0.28], [59, 0.21], [62, 0.155], [65, 0.115], [68, 0.08], [71, 0.055], [75, 0.035], [80, 0.012]];

/** The strokes from the outside in. Drawn over each other they add up to GLOW. */
export const STROKES = (() => {
  let under = 0;
  const glow = GLOW.toReversed().map(([distance, strength]) => {
    const opacity = 1 - (1 - strength) / (1 - under);
    under = strength;
    return { width: distance * 2, color: GREEN, opacity: Number(opacity.toFixed(3)) };
  });
  return [...glow, { width: TUBE_WIDTH, color: TUBE, opacity: 1 }];
})();

const strokes = STROKES.map(({ width, color, opacity }) => `<path d="${PATH}" stroke="${color}" stroke-width="${width}"${opacity < 1 ? ` stroke-opacity="${opacity}"` : ""}/>`).join("\n    ");

/** The logo inside any drawing: `size` is its width, at x, y. */
export const logoGroup = (x, y, size) => `<g fill="none" stroke-linecap="round" transform="translate(${x} ${y}) scale(${+(size / BOX).toFixed(6)})">\n    ${strokes}\n  </g>`;
export const solidGroup = (x, y, size, color) => `<g fill="none" stroke-linecap="round" stroke="${color}" stroke-width="${SOLID.width}" transform="translate(${x} ${y}) scale(${+(size / BOX).toFixed(6)})"><path d="${PATH}"/></g>`;
export const svg = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  ${body}\n</svg>\n`;

/** On a black square: `share` is how much of the width the logo takes, `radius` rounds the corners (0 to 0.5). */
export const tile = (size, share, radius = 0, margin = 0) => {
  const side = size - 2 * margin;
  const mark = side * share;
  return svg(size, size, `<rect x="${margin}" y="${margin}" width="${side}" height="${side}"${radius ? ` rx="${+(side * radius).toFixed(2)}"` : ""} fill="${BLACK}"/>\n  ${logoGroup((size - mark) / 2, (size - mark) / 2, mark)}`);
};
