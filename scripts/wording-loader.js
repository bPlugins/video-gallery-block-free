// Some bpl-tools upsell text says "unlock", which reads as if the free plugin
// were locked. It is not, so the build swaps in plain wording for this plugin
// only. The build stops if a string is not found, so a bpl-tools update cannot
// bring the old text back quietly.
const WORDING = {
  "AdvertiseCard": [
    ["'Remove barriers and unlock premium features.'", "'More video blocks, layouts and live feeds.'"],
    ["'Get Pro Access'", "'See what Pro adds'"],
  ],
  "FeatureCompare": [
    ["'Ready to unlock everything?'", "'Want the Pro blocks too?'"],
    ["'See exactly what unlocks when you upgrade.'", "'Everything marked Free is in this plugin. Pro adds the rest.'"],
    ["'Upgrade to Pro and get every feature, future updates, and priority support — backed by a 14 days money-back guarantee.'", "'Pro adds more video blocks, layouts and live feeds, with priority support and a 14-day money-back guarantee.'"],
  ],
  "ProAds": [["'Go %s Pro & Unlock Everything!'", "'What %s Pro adds'"]],
  // No crown beside the upgrade link; a crown reads as a locked feature.
  "Overview": [["{crownIcon}", ""]],
};

module.exports = function wordingLoader(source) {
  const key = Object.keys(WORDING).find((k) => this.resourcePath.includes(k));
  return WORDING[key].reduce((out, [from, to]) => {
    if (!out.includes(from)) {
      throw new Error(`wording-loader: ${from} not found in ${this.resourcePath}`);
    }
    return out.split(from).join(to);
  }, source);
};

// make-pot.js applies the same swaps to the bpl-tools strings in the .pot.
module.exports.WORDING = WORDING;
