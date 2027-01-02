import { cssSafe } from "./cssSafe";

// The attributes whose values become CSS. The rest are links, texts and numbers.
const STYLE_KEYS = [
  "background", "padding", "border", "shadow", "itemBorder", "itemShadow", "styles",
  "filterBar", "filterBtnTypo", "filterBtnColors", "filterBtnHoverColors", "playIconColors", "loadMoreStyle", "itemHeight", "aspectRatio",
  // Layout values are printed in the same style tag.
  "columns", "columnGap", "rowGap", "columnGapResponsive", "rowGapResponsive", "playIconSize", "playIconHoverScale",
];

// A color saved as url(...) would load that address, for example in an administrator's
// editor. Only a background picture's own address (its `url`) may be a link.
// A comment mark, opening or closing, would move the rules after it to another selector.
const LOADS = /(url|image|image-set|src)\s*\(|\\|\/\*|\*\//i;
const LINK = /^(https?:|\/|data:image\/)/i;

// An open bracket or quote would swallow the rules printed after the value.
const isBalanced = (value) => {
  const open = [];
  let quote = "";
  for (const char of value) {
    if (quote) {
      if (char === quote) quote = "";
    } else if ('"' === char || "'" === char) {
      quote = char;
    } else if ("(" === char || "[" === char) {
      open.push("(" === char ? ")" : "]");
    } else if ((")" === char || "]" === char) && open.pop() !== char) {
      return false;
    }
  }
  return !quote && !open.length;
};

const noLoads = (value, key) => {
  // The typography functions of bpl-tools expect texts here; another type would stop the gallery.
  if ("fontFamily" === key && "string" !== typeof value) return undefined;
  if ("fontVariant" === key && "string" !== typeof value) return "number" === typeof value ? String(value) : undefined;

  if ("string" === typeof value) {
    // Only a unit ("em"), saved when the unit is changed before a number is typed.
    if ("letterSpace" === key && !/\d/.test(value)) return "";
    if ("url" === key && LINK.test(value)) return value;
    // A font name is quoted when it is printed, so it may hold an apostrophe.
    return LOADS.test(value) || ("fontFamily" !== key && !isBalanced(value)) ? "" : value;
  }
  if (Array.isArray(value)) return value.map((val) => noLoads(val));
  if (value && "object" === typeof value) {
    return Object.fromEntries(Object.entries(value).map(([name, val]) => [name, noLoads(val, name)]));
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
