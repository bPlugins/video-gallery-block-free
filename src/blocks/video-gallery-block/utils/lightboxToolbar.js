import { __ } from "@wordpress/i18n";
import { icons } from "peekbox";

// Same 24px line style as PeekBox's own icons, which have no share icon.
const shareIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/></svg>';

// A slide without a player (a Facebook video, a picture) stays this long.
const SLIDESHOW_WAIT = 5000;

/** The link worth sharing: the video's own page, or this page for a video file. */
const shareUrl = (item) =>
  item.videoProvider || item.type === "external"
    ? item.videoUrl
    : window.location.href;

const sharePanel = (item) => {
  const url = shareUrl(item);
  const text = item.caption || "";
  const enc = encodeURIComponent;

  const panel = document.createElement("div");
  panel.className = "vgbLightboxShare";

  [
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["X", `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(text)}`],
    [
      "Pinterest",
      `https://www.pinterest.com/pin/create/button/?url=${enc(
        url,
      )}&description=${enc(text)}${
        item.thumb ? `&media=${enc(item.thumb)}` : ""
      }`,
    ],
  ].forEach(([name, href]) => {
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = name;
    panel.append(link);
  });

  const input = document.createElement("input");
  input.type = "text";
  input.readOnly = true;
  input.value = url;
  input.setAttribute("aria-label", __("Video link", "video-gallery-block"));

  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = __("Copy", "video-gallery-block");
  copy.addEventListener("click", () => {
    input.select();
    const done = () => (copy.textContent = __("Copied", "video-gallery-block"));
    const fallback = () => document.execCommand("copy") && done();
    if (navigator.clipboard?.writeText)
      navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  });

  const row = document.createElement("div");
  row.className = "vgbLightboxShareLink";
  row.append(input, copy);
  panel.append(row);

  return panel;
};

/** Toolbar button: opens or closes the share box for the video on screen. */
export const shareButton = (items) => {
  const close = (viewer) => {
    viewer.shell?.querySelector(".vgbLightboxShare")?.remove();
    viewer.controls?.get("vgbShare")?.setAttribute("aria-expanded", "false");
  };

  return {
    button: {
      label: __("Share", "video-gallery-block"),
      icon: shareIcon,
      onClick: (viewer) => {
        if (viewer.shell.querySelector(".vgbLightboxShare")) return close(viewer);
        viewer.shell.append(sharePanel(items[viewer.index] || {}));
        viewer.controls.get("vgbShare")?.setAttribute("aria-expanded", "true");
      },
    },
    close,
  };
};

/**
 * Toolbar button: the slideshow. A video plays to its end before the next
 * one. `waitOn(viewer, player)` is called for every slide that comes on
 * screen, with its Plyr player or null.
 */
export const slideshowButton = (items) => {
  let active = false;
  let timer = null;
  let viewer = null;
  let currentPlayer = null;

  const label = __("Slideshow", "video-gallery-block");

  const show = () => {
    const el = viewer?.controls?.get("vgbSlideshow");
    if (!el) return;
    el.innerHTML = active ? icons.pause : icons.play;
    el.setAttribute("aria-pressed", active ? "true" : "false");
  };

  const stop = () => {
    active = false;
    clearTimeout(timer);
    show();
  };

  const next = () => {
    if (!active || !viewer) return;
    if (viewer.index < items.length - 1) viewer.next();
    else stop();
  };

  const run = () => {
    clearTimeout(timer);
    if (!active) return;
    if (currentPlayer) currentPlayer.play()?.catch?.(() => {});
    else timer = setTimeout(next, SLIDESHOW_WAIT);
  };

  return {
    button: {
      label,
      icon: icons.play,
      onClick: (box) => {
        viewer = box;
        active = !active;
        show();
        if (active) run();
        else clearTimeout(timer);
      },
    },
    waitOn: (box, player) => {
      viewer = box;
      currentPlayer = player;
      if (player) {
        player.on("ended", () => player === currentPlayer && next());
        player.on("ready", () => player === currentPlayer && run());
      }
      run();
    },
    stop,
  };
};
