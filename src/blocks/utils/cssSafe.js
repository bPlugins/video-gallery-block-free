// Block style values are written into a <style> tag. A text value that could end
// its rule, open a new one or load another file (for example `red;}body{display:none}`)
// is emptied, so the browser skips that declaration and the stylesheet default shows.
// Colors, gradients, units, presets and image URLs never contain these characters.
const UNSAFE = /[{};<>]|@import|expression\s*\(|javascript:/i;

export const cssSafe = (value) => {
  if ("string" === typeof value) return UNSAFE.test(value) ? "" : value;
  if (Array.isArray(value)) return value.map(cssSafe);
  if (value && "object" === typeof value) {
    return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, cssSafe(val)]));
  }
  return value;
};
export default cssSafe;
