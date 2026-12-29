import { cssSafe } from "./cssSafe";

// The attributes whose values become CSS. The rest are links, texts and numbers.
const STYLE_KEYS = [
  "background", "padding", "border", "shadow", "itemBorder", "itemShadow", "styles",
  "filterBar", "filterBtnTypo", "filterBtnColors", "filterBtnHoverColors", "playIconColors", "loadMoreStyle",
];

// A color saved as url(...) would load that address, for example in an administrator's
// editor. Plain links, such as a background picture, start with http or / and pass.
const LOADS = /(url|image|image-set|src)\s*\(|\\/i;
const LINK = /^(https?:|\/|data:image\/)/i;

const noLoads = (value) => {
  if ("string" === typeof value) return LOADS.test(value) && !LINK.test(value) ? "" : value;
  if (Array.isArray(value)) return value.map(noLoads);
  if (value && "object" === typeof value) {
    return Object.fromEntries(Object.entries(value).map(([key, val]) => [key, noLoads(val)]));
  }
  return value;
};

/** The attributes with their style values safe to print. The saved block stays as it is. */
export const safeStyles = (attributes) => ({
  ...attributes,
  ...Object.fromEntries(
    STYLE_KEYS.filter((key) => key in attributes).map((key) => [key, noLoads(cssSafe(attributes[key]))]),
  ),
});
export default safeStyles;
