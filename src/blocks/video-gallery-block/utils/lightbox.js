import { __ } from "@wordpress/i18n";
import Peekbox from "peekbox";
import "peekbox/style.css";
import Plyr from "plyr";

import { plyrOptions } from "./functions";
import { fitToShadow, lightboxMount } from "./lightboxHost";
import { shareItem, slideshowItem } from "./lightboxToolbar";

/*
 * The gallery lightbox, built on PeekBox (MIT). YouTube, Vimeo and video files
 * play through the Plyr that ships with this plugin, created when a slide
 * comes on screen and removed when it leaves, so a video you browse away from
 * stops. Facebook videos open as an iframe, a poster with no video as a picture.
 */

// The plugin's own icon sprite, printed by index.php next to the Plyr script.
const spriteUrl = () =>
  typeof window !== "undefined" ? window.vidgalblkPlyrSprite || "" : "";

const escAttr = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");

let current = null;

/** Closes the open lightbox, if there is one. */
export const closeLightbox = () => {
  current?.close();
  current = null;
};

/** The PeekBox slide for one gallery item. */
const toSlide = (item) => {
  const { href, type, videoProvider, description, alt, thumb } = item;
  const common = {
    caption: description,
    thumbSrc: thumb || undefined,
    thumbAlt: alt,
  };

  if (videoProvider) {
    return {
      ...common,
      html: `<div class="vgbLightboxMedia"><div data-plyr-provider="${videoProvider}" data-plyr-embed-id="${escAttr(
        href,
      )}"></div></div>`,
    };
  }
  if (type === "external") return { ...common, src: href, type: "iframe" };
  if (type === "image") return { ...common, src: href, type: "image" };

  // A video file.
  return {
    ...common,
    html: `<div class="vgbLightboxMedia"><video src="${escAttr(
      href,
    )}" playsinline preload="metadata"${
      thumb ? ` poster="${escAttr(thumb)}"` : ""
    }></video></div>`,
  };
};

const labels = () => ({
  CLOSE: __("Close", "video-gallery-block"),
  NEXT: __("Next", "video-gallery-block"),
  PREV: __("Previous", "video-gallery-block"),
  DIALOG: __("Video viewer", "video-gallery-block"),
  MODAL: __("You can close this with the Esc key", "video-gallery-block"),
  LOADING: __("Loading", "video-gallery-block"),
  ERROR: __(
    "Something went wrong, please try again later",
    "video-gallery-block",
  ),
  IMAGE_ERROR: __("Image not found", "video-gallery-block"),
  IFRAME_ERROR: __("Error loading page", "video-gallery-block"),
  TOGGLE_ZOOM: __("Zoom", "video-gallery-block"),
  TOGGLE_THUMBS: __("Thumbnails", "video-gallery-block"),
  TOGGLE_FULLSCREEN: __("Full screen", "video-gallery-block"),
  /* translators: %d: slide number */
  GOTO: __("Go to video %d", "video-gallery-block"),
  /* translators: %d: slide number, %t: number of slides */
  SLIDE: __("Video %d of %t", "video-gallery-block"),
});

/**
 * Opens the lightbox.
 *
 * @param {Object[]} items    `{ href, type, videoProvider, description, alt, thumb,
 *                            videoUrl, caption }` per slide. `description` is
 *                            caption HTML that has already been sanitized.
 * @param {Object}   options  `startIndex`, `className` (added to the lightbox
 *                            for the per-gallery styles), `autoplay`,
 *                            `isolated` (front end: open in a shadow root),
 *                            `onOpen`, `onStart(item)` when a slide comes on
 *                            screen and `onPlayer(item, player)` when its
 *                            Plyr player is ready.
 */
export const openLightbox = (items, options = {}) => {
  const {
    startIndex = 0,
    className = "",
    autoplay = true,
    isolated = false,
    onOpen,
    onStart,
    onPlayer,
  } = options;

  closeLightbox();

  const sprite = spriteUrl();
  const plyrConfig = {
    ...plyrOptions,
    ratio: "16:9",
    fullscreen: { enabled: true, iosNative: true },
    youtube: { noCookie: true, rel: 0, showinfo: 0, iv_load_policy: 3 },
    vimeo: {
      byline: false,
      portrait: false,
      title: false,
      transparent: false,
      dnt: true,
    },
    ...(sprite ? { iconUrl: sprite } : { loadSprite: false }),
  };

  const started = new Set();
  let player = null;
  let playerIndex = -1;
  const slideshow = slideshowItem(items);

  const dropPlayer = () => {
    player?.destroy();
    player = null;
    playerIndex = -1;
  };

  // Gives the slide on screen its player, once its markup is in place.
  const visit = (box) => {
    const slide = box.getSlide();
    if (!slide) return;
    const { index } = slide;
    const item = items[index];

    if (!started.has(index)) {
      started.add(index);
      onStart?.(item);
    }

    if (playerIndex === index) return;
    dropPlayer();

    const media = slide.contentEl?.querySelector(
      ".vgbLightboxMedia > div, .vgbLightboxMedia > video",
    );
    if (!media) {
      slideshow.waitOn(box, null);
      return;
    }

    player = new Plyr(media, plyrConfig);
    playerIndex = index;
    const own = player;
    own.on("ready", () => {
      if (own === player && autoplay) own.play()?.catch?.(() => {});
    });
    onPlayer?.(item, own);
    slideshow.waitOn(box, own);
  };

  let unfit = () => {};

  const box = Peekbox.show(items.map(toSlide), {
    startIndex,
    // PeekBox's own focus trap reads `document`, which cannot see into the root.
    ...(isolated ? { parentEl: lightboxMount(className), trapFocus: false } : {}),
    mainClass: `vidgalblkLightbox ${className}`.trim(),
    mainStyle: {
      "--peekbox-btn-radius": "0",
      "--peekbox-thumb-radius": "0",
      "--peekbox-content-radius": "0",
      "--peekbox-backdrop-bg": "rgba(18, 18, 22, 0.98)",
    },
    l10n: labels(),
    Hash: false,
    Slideshow: false,
    contentClick: false,
    // The toolbar has the close button; no second one on the video.
    closeButton: false,
    wheel: "slide",
    Carousel: { infinite: false },
    Html: {
      frameHosts: ["www.facebook.com/plugins/video.php"],
    },
    Thumbs: { type: "classic", showOnStart: true, minCount: 2 },
    Toolbar: {
      display: {
        left: ["infobar"],
        middle: [],
        right: [
          "share",
          "toggleZoom",
          "vgbSlideshow",
          "fullscreen",
          "thumbs",
          "close",
        ],
      },
      items: {
        share: shareItem(items),
        vgbSlideshow: slideshow.item,
      },
    },
    on: {
      ready: () => onOpen?.(),
      done: (instance, slide) => {
        if (slide.index === instance.getSlide()?.index) visit(instance);
      },
      "Carousel.change": (instance) => visit(instance),
      close: () => {
        unfit();
        slideshow.stop();
        dropPlayer();
        if (current === box) current = null;
      },
    },
  });

  if (isolated) unfit = fitToShadow(box);
  current = box;
};
