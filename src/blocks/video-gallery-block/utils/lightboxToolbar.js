import { __ } from "@wordpress/i18n";
import Peekbox from "peekbox";

const { icons } = Peekbox;
const attr = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");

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
  panel.setAttribute("data-peekbox-keyboard-ignore", "");
  // PeekBox takes a click outside the slide for a backdrop click and closes.
  panel.addEventListener("click", (event) => event.stopPropagation());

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

/** Toolbar item: opens or closes the share box for the video on screen. */
export const shareItem = (items) => {
  const label = __("Share", "video-gallery-block");
  const watched = new WeakSet();
  return {
    tpl: `<button type="button" class="peekbox-btn" title="${attr(
      label,
    )}" aria-label="${attr(label)}" aria-expanded="false">${
      icons.share
    }</button>`,
    click: (instance, event) => {
      const button = event.target.closest("button");
      const container = instance.container;
      const open = container.querySelector(".vgbLightboxShare");
      const close = () => {
        container.querySelector(".vgbLightboxShare")?.remove();
        button.setAttribute("aria-expanded", "false");
      };

      if (open) return close();

      container.append(sharePanel(items[instance.getSlide()?.index] || {}));
      button.setAttribute("aria-expanded", "true");
      if (!watched.has(instance)) {
        watched.add(instance);
        instance.on("Carousel.change", close);
      }
    },
  };
};

/**
 * Toolbar item: the slideshow. `waitOn(instance, player)` is called for every
 * slide that comes on screen, with its Plyr player or null.
 */
export const slideshowItem = (items) => {
  let active = false;
  let timer = null;
  let instance = null;

  const button = () =>
    instance?.container?.querySelector('[data-peekbox-item="vgbSlideshow"]');

  const show = () => {
    const el = button();
    if (!el) return;
    el.classList.toggle("is-active", active);
    el.setAttribute("aria-pressed", active ? "true" : "false");
  };

  const next = () => {
    if (!active || !instance) return;
    if (instance.getSlide()?.index < items.length - 1) instance.next();
    else stop();
  };

  const stop = () => {
    active = false;
    clearTimeout(timer);
    show();
  };

  let currentPlayer = null;
  const run = () => {
    clearTimeout(timer);
    if (!active) return;
    if (currentPlayer) currentPlayer.play()?.catch?.(() => {});
    else timer = setTimeout(next, SLIDESHOW_WAIT);
  };

  const label = __("Slideshow", "video-gallery-block");

  return {
    item: {
      tpl:
        items.length > 1
          ? `<button type="button" class="peekbox-btn" title="${attr(
              label,
            )}" aria-label="${attr(
              label,
            )}" aria-pressed="false"><span class="peekbox-icon-off">${
              icons.play
            }</span><span class="peekbox-icon-on">${
              icons.pause
            }</span></button>`
          : "",
      click: (box) => {
        instance = box;
        active = !active;
        show();
        if (active) run();
        else clearTimeout(timer);
      },
    },
    waitOn: (box, player) => {
      instance = box;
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
