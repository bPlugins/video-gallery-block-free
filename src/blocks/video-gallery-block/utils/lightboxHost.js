/*
 * Front end only: the lightbox lives in a shadow root, so no theme or plugin
 * stylesheet can reach it and ours cannot leak out. The root gets copies of
 * this plugin's own styles, the per-gallery lightbox rules and the Plyr icons.
 * The editor keeps the lightbox in the document.
 */

const VIEW_CSS = 'link[rel="stylesheet"][href*="/build/blocks/video-gallery-block/view.css"]';
const VIEW_INLINE = "#vgb-video-gallery-style-inline-css";
const OWN_RULES = /peekbox|plyr|vidgalblk|vgbLightbox/i;
const IGNORE_ATTR = "data-peekbox-keyboard-ignore";
const KEYS_STAY_IN =
  "input, textarea, select, [contenteditable], .plyr, video, audio, [data-peekbox-keyboard-ignore]";
const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, iframe, [tabindex]:not([tabindex^="-"])';

let shadow = null;

const sprite = () => window.vidgalblkPlyrSprite || "";

/** The text of a same-origin stylesheet, or null when the browser hides it. */
const sheetText = (el) => {
  if (el.tagName === "STYLE") return el.textContent;
  try {
    return [...el.sheet.cssRules].map((rule) => rule.cssText).join("\n");
  } catch (e) {
    return null;
  }
};

/** Every lightbox or player rule on the page, for when an optimizer merged our file. */
const pageRules = () =>
  [...document.styleSheets]
    .flatMap((sheet) => {
      try {
        return [...sheet.cssRules].map((rule) => rule.cssText);
      } catch (e) {
        return [];
      }
    })
    .filter((css) => OWN_RULES.test(css))
    .join("\n");

const addCss = (root, el, fallbackHref) => {
  const text = el ? sheetText(el) : null;
  if (null !== text) {
    const style = document.createElement("style");
    style.textContent = text;
    root.append(style);
    return true;
  }
  const href = el?.href || fallbackHref;
  if (!href) return false;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  root.append(link);
  return true;
};

const create = () => {
  const host = document.createElement("div");
  host.className = "vgb-lightbox-host";
  // The page's rules for `div` must not reach the host either.
  host.style.cssText = "all:initial";
  const root = host.attachShadow({ mode: "open" });

  const view = document.querySelector(VIEW_CSS) || document.querySelector(VIEW_INLINE);
  if (!view || !addCss(root, view)) {
    const style = document.createElement("style");
    style.textContent = pageRules();
    root.append(style);
  }
  addCss(
    root,
    document.querySelector("link#plyr-css"),
    sprite().replace(/plyr\.svg$/, "css/plyr.css"),
  );

  const gallery = document.createElement("style");
  const mount = document.createElement("div");
  root.append(gallery, mount);

  // A Plyr icon (`<use href="#plyr-play">`) cannot see an id outside its root.
  if (sprite()) {
    fetch(sprite())
      .then((response) => (response.ok ? response.text() : ""))
      .then((svg) => {
        if (!svg) return;
        const holder = document.createElement("div");
        holder.hidden = true;
        holder.innerHTML = svg;
        root.prepend(holder);
      })
      .catch(() => {});
  }

  document.body.append(host);
  return { host, root, gallery, mount };
};

/** The element to open the lightbox in, with this gallery's lightbox rules. */
export const lightboxMount = (className) => {
  if (!shadow?.host.isConnected) shadow = create();
  shadow.gallery.textContent = [...document.querySelectorAll("style")]
    .map((el) => el.textContent || "")
    .filter((css) => className && css.includes(className))
    .join("\n");
  return shadow.mount;
};

/**
 * PeekBox reads keys, focus and full screen from `document`, where anything
 * inside the root shows up as the host. This puts the real element back.
 * Returns the function that undoes it, for when the lightbox closes.
 */
export const fitToShadow = (box) => {
  if (!shadow || !box.container) return () => {};
  const { host, root } = shadow;
  const container = box.container;

  // Keys pressed in the player or a text field are theirs, as outside a root.
  const onKey = (event) => {
    const target = event.composedPath()[0];
    if (!target?.closest || target.getRootNode() !== root) return;
    if (!target.closest(KEYS_STAY_IN)) return;
    host.setAttribute(IGNORE_ATTR, "");
    setTimeout(() => host.removeAttribute(IGNORE_ATTR));
  };

  // Tab stays inside the lightbox.
  const onTab = (event) => {
    if ("Tab" !== event.key) return;
    const list = [...container.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.getClientRects().length && !el.closest("[hidden]"),
    );
    const active = root.activeElement;
    const first = list[0];
    const last = list[list.length - 1];
    if (!first) {
      event.preventDefault();
      container.focus();
    } else if (event.shiftKey && (!active || active === first || active === container)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const fullscreen = box.plugins?.Fullscreen;
  if (fullscreen) fullscreen.isActive = () => root.fullscreenElement === container;

  window.addEventListener("keydown", onKey, true);
  root.addEventListener("keydown", onTab);
  return () => {
    window.removeEventListener("keydown", onKey, true);
    root.removeEventListener("keydown", onTab);
  };
};
