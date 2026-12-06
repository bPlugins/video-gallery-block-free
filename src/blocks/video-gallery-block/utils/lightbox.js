import GLightbox from "glightbox";
import "glightbox/dist/css/glightbox.min.css";
import Plyr from "plyr";

import { plyrOptions } from "./functions";

/*
 * The gallery lightbox, built on GLightbox (MIT). It plays YouTube, Vimeo and
 * video files through Plyr and handles next/previous, close, keyboard and
 * swipe. GLightbox looks for `window.Plyr` and only downloads its own copy
 * when that is missing, so the Plyr that ships with this plugin is handed over
 * here and nothing is fetched from a remote server.
 */

// The plugin's own icon sprite, printed by index.php next to the Plyr script.
const spriteUrl = () =>
  typeof window !== "undefined" ? window.vidgalblkPlyrSprite || "" : "";

let current = null;

/** Closes the open lightbox, if there is one. */
export const closeLightbox = () => {
  current?.destroy();
  current = null;
};

/** The thumbnail strip under the slides, one button per video. */
const addThumbs = (box, items) => {
  if (items.length < 2 || !items.some((item) => item.thumb)) return;

  const strip = document.createElement("div");
  strip.className = "vgbLightboxThumbs";

  items.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", item.alt);
    if (item.thumb) {
      const img = document.createElement("img");
      img.src = item.thumb;
      img.alt = "";
      button.append(img);
    }
    button.addEventListener("click", () => box.goToSlide(index));
    strip.append(button);
  });

  const mark = (index) =>
    Array.from(strip.children).forEach((button, i) =>
      button.classList.toggle("is-active", i === index),
    );

  mark(box.index);
  box.on("slide_changed", ({ current: slide }) => {
    mark(slide.index);
    strip.children[slide.index]?.scrollIntoView({ block: "nearest", inline: "center" });
  });

  box.modal.classList.add("vgbHasThumbs");
  box.modal.append(strip);
};

/**
 * Opens the lightbox.
 *
 * @param {Object[]} items    `{ href, type, videoProvider, description, alt, thumb }`
 *                            per slide. `description` is caption HTML that has
 *                            already been sanitized.
 * @param {Object}   options  `startIndex`, `className` (added to the lightbox
 *                            for the per-gallery styles), `autoplay`,
 *                            `onOpen`, `onStart(item)` when a slide comes on
 *                            screen and `onPlayer(item, player)` when its
 *                            Plyr player is ready.
 */

export const openLightbox = (items, options = {}) => {
  const { startIndex = 0, className = "", autoplay = true, onOpen, onStart, onPlayer } = options;

  closeLightbox();
  if (!window.Plyr) window.Plyr = Plyr;

  const sprite = spriteUrl();
  const box = GLightbox({
    // Keys left undefined are dropped: an explicit `type: undefined` stops
    // GLightbox from detecting a video file from its URL.
    elements: items.map(({ href, type, videoProvider, description, alt }) =>
      Object.fromEntries(
        Object.entries({ href, type, videoProvider, description, alt }).filter(
          ([, value]) => value !== undefined,
        ),
      ),
    ),
    startAt: startIndex,
    loop: false,
    autoplayVideos: autoplay,
    openEffect: "fade",
    closeEffect: "fade",
    plyr: {
      // Never loaded: window.Plyr exists. Local paths so nothing can go remote.
      css: "plyr.css",
      js: "plyr.js",
      config: {
        ...plyrOptions,
        ratio: "16:9",
        fullscreen: { enabled: true, iosNative: true },
        youtube: { noCookie: true, rel: 0, showinfo: 0, iv_load_policy: 3 },
        vimeo: { byline: false, portrait: false, title: false, transparent: false },
        ...(sprite ? { iconUrl: sprite } : { loadSprite: false }),
      },
    },
  });
  current = box;

  const started = new Set();
  const tracked = new Set();
  const visit = (index) => {
    const item = items[index];
    if (!item) return;
    if (!started.has(index)) {
      started.add(index);
      onStart?.(item);
    }
    const player = box.getSlidePlayerInstance(index);
    if (player && !tracked.has(index)) {
      tracked.add(index);
      onPlayer?.(item, player);
    }
  };

  box.on("open", () => {
    box.modal.classList.add("vidgalblkLightbox", ...className.split(" ").filter(Boolean));
    addThumbs(box, items);
    onOpen?.();
  });
  box.on("slide_changed", ({ current: slide }) => visit(slide.index));
  box.on("slide_after_load", ({ index }) => {
    if (index === box.index) visit(index);
  });
  box.on("close", () => {
    if (current === box) current = null;
  });

  box.openAt(startIndex);
};
