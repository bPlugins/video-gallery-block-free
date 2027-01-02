import { __ } from "@wordpress/i18n";
import Peekbox from "peekbox";
import "peekbox/style.css";
import Plyr from "plyr";

import { plyrOptions } from "./functions";
import { lightboxMount } from "./lightboxHost";
import { shareButton, slideshowButton } from "./lightboxToolbar";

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

// Keys pressed here belong to the player or the share box, not the lightbox.
const OWN_KEYS = ".plyr, .vgbLightboxShare";

let current = null;

/** Closes the open lightbox, if there is one. */
export const closeLightbox = () => {
  current?.close();
  current = null;
};

/** The PeekBox item for one gallery item. */
const toItem = (item) => {
  const { href, type, videoProvider, embedHash, description, alt, thumb } = item;
  const common = { caption: description, thumb: thumb || undefined, alt };

  if (videoProvider) {
    return {
      ...common,
      html: `<div class="vgbLightboxMedia"><div data-plyr-provider="${videoProvider}" data-plyr-embed-id="${escAttr(
        href,
      )}"${embedHash ? ` data-plyr-embed-hash="${escAttr(embedHash)}"` : ""}></div></div>`,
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
  dialog: __("Video viewer", "video-gallery-block"),
  hint: __("You can close this with the Esc key", "video-gallery-block"),
  /* translators: {current}: video number, {total}: number of videos. Keep the braces. */
  position: __("Video {current} of {total}", "video-gallery-block"),
  close: __("Close", "video-gallery-block"),
  prev: __("Previous", "video-gallery-block"),
  next: __("Next", "video-gallery-block"),
  zoom: __("Zoom", "video-gallery-block"),
  fullscreen: __("Full screen", "video-gallery-block"),
  exitFullscreen: __("Exit full screen", "video-gallery-block"),
  thumbnails: __("Thumbnails", "video-gallery-block"),
  /* translators: {n}: video number. Keep the braces. */
  goTo: __("Go to video {n}", "video-gallery-block"),
  loading: __("Loading", "video-gallery-block"),
  video: __("Video", "video-gallery-block"),
  page: __("Video", "video-gallery-block"),
  imageError: __("Image not found", "video-gallery-block"),
  contentError: __("Something went wrong, please try again later", "video-gallery-block"),
  frameBlocked: __("Error loading page", "video-gallery-block"),
  openInTab: __("Open in a new tab", "video-gallery-block"),
  cannotPlay: __("This link cannot be played here.", "video-gallery-block"),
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
  const share = shareButton(items);
  const slideshow = slideshowButton(items);

  const dropPlayer = () => {
    player?.destroy();
    player = null;
    playerIndex = -1;
  };

  // A link the browser cannot play (a web page, a missing file): say so and offer the link.
  const cannotPlay = (slide, item) => {
    const box = slide.media?.querySelector(".vgbLightboxMedia");
    if (!box) return;
    dropPlayer();
    const note = document.createElement("div");
    note.className = "vgbLightboxFallback";
    const text = document.createElement("p");
    text.textContent = labels().cannotPlay;
    note.append(text);
    // Only a web address becomes a link, so a javascript: or data: value is never offered.
    let url = null;
    try {
      url = new URL(item.href, window.location.href);
    } catch (e) {
      url = null;
    }
    if (url && /^https?:$/.test(url.protocol)) {
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = labels().openInTab;
      note.append(link);
    }
    box.replaceChildren(note);
  };

  // Gives the slide on screen its player. HTML slides are ready at once.
  const visit = (viewer, slide) => {
    const { index } = slide;
    const item = items[index];

    if (!started.has(index)) {
      started.add(index);
      onStart?.(item);
    }

    if (playerIndex === index) return;
    dropPlayer();

    const media = slide.media?.querySelector(
      ".vgbLightboxMedia > div, .vgbLightboxMedia > video",
    );
    if (!media) {
      slideshow.waitOn(viewer, null);
      return;
    }

    // A YouTube link with t= or start= starts there.
    player = new Plyr(
      media,
      item.start ? { ...plyrConfig, youtube: { ...plyrConfig.youtube, start: item.start } } : plyrConfig,
    );
    playerIndex = index;
    const own = player;
    if ("VIDEO" === media.tagName) {
      media.addEventListener("error", () => own === player && cannotPlay(slide, item), { once: true });
    }
    own.on("ready", () => {
      if (own === player && autoplay) own.play()?.catch?.(() => {});
    });
    onPlayer?.(item, own);
    slideshow.waitOn(viewer, own);
  };

  const finish = (viewer) => {
    slideshow.stop();
    dropPlayer();
    if (current === viewer) current = null;
  };

  const box = Peekbox.open(items.map(toItem), {
    start: startIndex,
    ...(isolated ? { parent: lightboxMount(className) } : {}),
    className: `vidgalblkLightbox ${className}`.trim(),
    labels: labels(),
    loop: false,
    imageClick: false,
    wheel: "navigate",
    thumbnails: { style: "strip", open: true, minItems: 2 },
    toolbar: {
      start: ["counter"],
      center: [],
      end: ["vgbShare", "zoom", "vgbSlideshow", "fullscreen", "thumbnails", "close"],
    },
    buttons: {
      vgbShare: share.button,
      ...(items.length > 1 ? { vgbSlideshow: slideshow.button } : {}),
    },
    on: {
      open: (viewer) => {
        viewer.controls.get("vgbShare")?.setAttribute("aria-expanded", "false");
        viewer.controls.get("vgbSlideshow")?.setAttribute("aria-pressed", "false");
        viewer.root.addEventListener("keydown", (event) => {
          if ("Escape" !== event.key && event.target.closest?.(OWN_KEYS)) {
            event.stopPropagation();
          }
        });
        onOpen?.();
      },
      change: (viewer, slide) => {
        share.close(viewer);
        visit(viewer, slide);
      },
      // `close` starts the closing animation; `destroy` also covers a viewer removed without it.
      close: finish,
      destroy: finish,
    },
  });

  current = box;
};
