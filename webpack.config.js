const path = require("path");
const defaultConfig = require("@wordpress/scripts/config/webpack.config");
const ESLintPlugin = require("eslint-webpack-plugin");
const TerserPlugin = require("terser-webpack-plugin");

const plugins = defaultConfig.plugins.filter((p) => {
  if (
    Object.values(p).length === 2 &&
    Object.values(p)?.[1]["filename"] &&
    Object.values(p)?.[1]["filename"] === "[name]-rtl.css"
  ) {
    return false;
  }
  return true;
});

// bpl-tools' admin stylesheet @imports Roboto and Lato from Google Fonts. The
// plugin ships both fonts (public/css/admin-fonts.css), so the import is dropped.
const dropGoogleFontImports = {
  postcssPlugin: "drop-google-font-imports",
  AtRule: {
    import: (atRule) => {
      if (atRule.params.includes("fonts.googleapis.com")) {
        atRule.remove();
      }
    },
  },
};

// PeekBox's own rules start at `.peekbox`, for the whole page. Here they only reach this plugin's lightbox.
const scopePeekbox = {
  postcssPlugin: "scope-peekbox",
  Once(root) {
    if (!/[\\/]peekbox[\\/]/.test(root.source?.input?.file || "")) return;
    root.walkAtRules("keyframes", (rule) => {
      rule.params = rule.params.replace(/^peekbox-/, "vidgalblk-peekbox-");
    });
    root.walkDecls(/^animation/, (decl) => {
      decl.value = decl.value.replace(/\bpeekbox-(spin|progress)\b/g, "vidgalblk-peekbox-$1");
    });
    root.walkRules((rule) => {
      if ("atrule" === rule.parent.type && /keyframes$/.test(rule.parent.name)) return;
      rule.selectors = rule.selectors.map((sel) => {
        if (/^\.peekbox(?!-[a-z]|_)/.test(sel)) return ".vidgalblkLightbox" + sel;
        return /^\.peekbox/.test(sel) ? ".vidgalblkLightbox " + sel : sel;
      });
    });
  },
};

// bpl-tools styles for parts this plugin does not use: spacing helpers no
// markup names, the date picker, help panel, rate box, popovers and the
// dashboard container. A selector that names one of these classes is
// dropped, and a rule with none left goes. Before using one of them, take it
// off this list.
const UNUSED_BPL_CLASSES = [
  "bPlGap0", "bPlGap3", "bPlGap5", "bPlGap10", "bPlGap15", "bPlGap20", "bPlGap35",
  "bPlMT0", "bPlMT3", "bPlMT30", "bPlMT35", "bPlMB0", "bPlMB3", "bPlMB10", "bPlMB20", "bPlMB30", "bPlMB35",
  ...["bPlML", "bPlMR"].flatMap((p) => [0, 3, 5, 10, 15, 20, 30, 35].map((n) => p + n)),
  "flex1", "flex2", "flex3", "flex4", "flex5", "flex6",
  "bPlInspectorInfo", "bPlAutoTab", "helpTooltip", "helpItem", "rateUs",
  "bPlCustomPopoverWrapper", "bPlCustomPopoverChildren", "bPlColorPopover", "bplMediaAreaErrorMessage",
  "bPlMediaPlaceholder", "bPlUrlInput", "bPlMediaArea",
  "components-datetime", "CalendarDay", "DayPickerNavigation_button__horizontalDefault",
  "bPlDashboardContainer",
];
const unusedBplClass = new RegExp("\\.(" + UNUSED_BPL_CLASSES.join("|") + ")(?![\\w-])");

const dropUnusedBplStyles = {
  postcssPlugin: "drop-unused-bpl-styles",
  Once(root) {
    root.walkRules((rule) => {
      if ("atrule" === rule.parent.type && /keyframes$/.test(rule.parent.name)) return;
      const left = rule.selectors.filter((sel) => !unusedBplClass.test(sel));
      if (!left.length) rule.remove();
      else if (left.length < rule.selectors.length) rule.selectors = left;
    });
    root.walkAtRules((at) => {
      if (at.nodes && !at.nodes.length) at.remove();
    });
  },
};

const withFontImportsDropped = (loader) => {
  if (typeof loader !== "object" || !loader.loader?.includes("postcss-loader")) {
    return loader;
  }
  const postcssOptions = loader.options?.postcssOptions || {};
  return {
    ...loader,
    options: {
      ...loader.options,
      postcssOptions: {
        ...postcssOptions,
        plugins: [...(postcssOptions.plugins || []), dropGoogleFontImports, scopePeekbox, dropUnusedBplStyles],
      },
    },
  };
};

const rules = [
  ...defaultConfig.module.rules.map((rule) =>
    Array.isArray(rule.use) ? { ...rule, use: rule.use.map(withFontImportsDropped) } : rule,
  ),
  {
    test: /bpl-tools[\\/](Components[\\/]AdvertiseCard|Admin[\\/](FeatureCompare|Pricing))[\\/]index\.js$/,
    enforce: "pre",
    use: path.resolve(__dirname, "scripts/wording-loader.js"),
  },
  {
    test: /node_modules[\\/]plyr[\\/]dist[\\/]plyr\.mjs$/,
    enforce: "pre",
    use: path.resolve(__dirname, "scripts/plyr-text-loader.js"),
  },
  {
    test: /bpl-tools[\\/]utils[\\/]common\.js$/,
    enforce: "pre",
    use: path.resolve(__dirname, "scripts/unused-code-loader.js"),
  },
];

// wp.org wants every PHP file to stop direct access, the generated *.asset.php
// files too, so each one gets the ABSPATH check in front of its return.
class AssetPhpGuard {
  apply(compiler) {
    const { Compilation, sources } = compiler.webpack;
    compiler.hooks.thisCompilation.tap("AssetPhpGuard", (compilation) => {
      compilation.hooks.processAssets.tap(
        { name: "AssetPhpGuard", stage: Compilation.PROCESS_ASSETS_STAGE_REPORT },
        (assets) => {
          Object.keys(assets)
            .filter((name) => name.endsWith(".asset.php"))
            .forEach((name) => {
              const source = assets[name].source().toString();
              if (source.startsWith("<?php return")) {
                compilation.updateAsset(
                  name,
                  new sources.RawSource(source.replace("<?php ", "<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ")),
                );
              }
            });
        },
      );
    });
  }
}

module.exports = {
  ...defaultConfig,
  module: { ...defaultConfig.module, rules },
  resolve: {
    ...defaultConfig.resolve,
    alias: {
      ...defaultConfig.resolve?.alias,
      // One copy for the plugin and bpl-tools.
      immer: path.resolve(__dirname, "node_modules/immer"),
      "react/jsx-runtime$": path.resolve(__dirname, "src/jsx-runtime.js"),
      "react/jsx-dev-runtime$": path.resolve(__dirname, "src/jsx-runtime.js"),
    },
  },
  entry: {
    ...defaultConfig.entry(),
    "admin/dashboard": "./src/admin/dashboard.js",
    "admin/post": "./src/admin/post.js"
  },
  plugins: [...plugins, new ESLintPlugin(), new AssetPhpGuard()],
  optimization: {
    // License comments stay in the scripts, so the build makes no *.LICENSE.txt files.
    minimizer: [
      new TerserPlugin({
        extractComments: false,
        terserOptions: { compress: { passes: 2 } },
      }),
    ],
  },
};
