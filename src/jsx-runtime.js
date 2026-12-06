// Some packages (react-bootstrap) import react/jsx-runtime.
// webpack.config.js points that import here, so the bundle uses WordPress's
// React through wp.element instead of carrying its own copy of the runtime.
// The react-jsx-runtime script handle only exists from WordPress 6.6, and
// this plugin supports 6.5.
import { createElement, Fragment } from "@wordpress/element";

export function jsx(type, props, key) {
  return createElement(type, key === undefined ? props : { ...props, key });
}

export { jsx as jsxs, jsx as jsxDEV, Fragment };
