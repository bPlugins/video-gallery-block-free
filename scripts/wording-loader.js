// The build swaps some bpl-tools upsell texts for this plugin's own wording.
// The refund texts follow https://bplugins.com/refund-policy/. The build stops if a string is not found, so a bpl-tools update cannot
// bring the old text back quietly.
const WORDING = {
  "AdvertiseCard": [
    ["'See what the Pro plan adds to the free version.'", "'More video blocks, layouts and live feeds.'"],
    ["'Get Pro Access'", "'See what Pro adds'"],
  ],
  "FeatureCompare": [
    ["'Upgrade to Pro for the features marked Pro and priority support, backed by a 14-day money-back guarantee.'", "'Pro adds more video blocks, layouts and live feeds, with priority support.'"],
  ],
  "Pricing": [
    ["'Same powerful features on every plan — just choose how many sites you need. Upgrade or downgrade any time.'", "'Same powerful features on every plan. Just choose how many sites you need. You can move to a bigger plan any time.'"],
    ["'14 days money back'", "'14-day refund policy'"],
    ["'Risk-free purchase'", "'For full-price purchases'"],
    ["'Yes - you can upgrade any time from your account. We prorate the difference automatically.'", "'Yes. You can upgrade any time from your account.'"],
    ["'Absolutely. Every plan is backed by a 14 days no-questions-asked money-back guarantee.'", "'Yes. You can request a refund within 14 days of a full-price purchase if the plugin does not work as described and our support team cannot fix it. Details: bplugins.com/refund-policy'"],
  ],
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
