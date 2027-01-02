import { __ } from "@wordpress/i18n";
import { blankVideo } from "./blankVideo";

export const controlsHandler = (controls) => {
  const newControls = [];
  Object.keys(controls).map((item) => {
    if (controls[item]) {
      newControls.push(item);
    }
  });
  return newControls;
};

// Plyr writes a few labels into its menus as HTML: those must be plain text.
const asText = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The Plyr options used for every lightbox video, in the editor and on the
 * front end. Kept in one place so the two call sites cannot drift apart.
 */
export const plyrOptions = {
  controls: controlsHandler({
    "play-large": true,
    restart: false,
    rewind: true,
    play: true,
    "fast-forward": true,
    progress: true,
    "current-time": true,
    duration: false,
    mute: true,
    volume: true,
    pip: false,
    airplay: false,
    settings: true,
    download: false,
    fullscreen: true,
  }),
  clickToPlay: false,
  loop: { active: false },
  muted: false,
  autoplay: false,
  resetOnEnd: false,
  hideControls: true,
  blankVideo,
  // Plyr asks noembed.com for each YouTube video's title. Point that lookup at
  // an empty local value so it never leaves the site. The player then uses
  // the ratio from its config.
  urls: { youtube: { api: "data:," } },
  // Names of the player buttons and menus, read by screen readers too.
  i18n: {
    play: __("Play", "video-gallery-block"),
    pause: __("Pause", "video-gallery-block"),
    /* translators: keep the words in braces as they are. */
    rewind: __("Rewind {seektime}s", "video-gallery-block"),
    /* translators: keep the words in braces as they are. */
    fastForward: __("Forward {seektime}s", "video-gallery-block"),
    seek: __("Seek", "video-gallery-block"),
    /* translators: keep the words in braces as they are. */
    seekLabel: __("{currentTime} of {duration}", "video-gallery-block"),
    played: __("Played", "video-gallery-block"),
    buffered: __("Buffered", "video-gallery-block"),
    currentTime: __("Current time", "video-gallery-block"),
    duration: __("Duration", "video-gallery-block"),
    volume: __("Volume", "video-gallery-block"),
    mute: __("Mute", "video-gallery-block"),
    unmute: __("Unmute", "video-gallery-block"),
    enableCaptions: __("Enable captions", "video-gallery-block"),
    disableCaptions: __("Disable captions", "video-gallery-block"),
    enterFullscreen: __("Enter fullscreen", "video-gallery-block"),
    exitFullscreen: __("Exit fullscreen", "video-gallery-block"),
    /* translators: keep the words in braces as they are. */
    frameTitle: __("Player for {title}", "video-gallery-block"),
    captions: __("Captions", "video-gallery-block"),
    settings: __("Settings", "video-gallery-block"),
    menuBack: __("Go back to previous menu", "video-gallery-block"),
    speed: __("Speed", "video-gallery-block"),
    normal: asText(__("Normal", "video-gallery-block")),
    quality: __("Quality", "video-gallery-block"),
    reset: __("Reset", "video-gallery-block"),
    disabled: asText(__("Disabled", "video-gallery-block")),
    enabled: asText(__("Enabled", "video-gallery-block")),
  },
};

/**
 * Pull the 11-character video id out of any shape of YouTube URL.
 *
 * The list matters: `shorts/` and `live/` are how a lot of YouTube links look
 * now, and the old single-regex version matched neither, so those videos came
 * through with no thumbnail at all.
 */
export const getYoutubeId = (url) => {
  if (!url || typeof url !== "string") return false;

  const patterns = [
    /youtu\.be(?::\d+)?\/([\w-]{11})/i,
    /youtube(?:-nocookie)?\.com(?::\d+)?\/watch\?(?:.*&)?v=([\w-]{11})/i,
    /youtube(?:-nocookie)?\.com(?::\d+)?\/(?:embed|v|shorts|live)\/(?!videoseries)([\w-]{11})/i,
    /youtube\.com(?::\d+)?\/u\/\w+\/([\w-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }

  return false;
};

/**
 * Whether a URL is a YouTube Shorts link. Kept in step with
 * `vidgalblk_is_youtube_short()` in the PHP.
 */
export const isYoutubeShort = (url) =>
  typeof url === "string" && /youtube\.com(?::\d+)?\/shorts\//i.test(url);

/**
 * Thumbnails YouTube can be asked for, best first.
 *
 * `maxresdefault.jpg` does not exist for every video -- anything uploaded at a
 * lower resolution 404s -- and a 404 here is a visibly broken image in the
 * grid. So it is the first guess, not the only one, and the <img> steps down
 * this list on error.
 */
export const getYoutubeThumbnails = (url) => {
  const id = getYoutubeId(url);
  if (!id) return [];

  return [
    `https://img.youtube.com/vi/${id}/maxresdefault.jpg`,
    `https://img.youtube.com/vi/${id}/sddefault.jpg`,
    `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
  ];
};

export const getYoutubeThumbnail = (url) => getYoutubeThumbnails(url)[0] || false;

export const getVimeoId = (url) => {
  if (!url || typeof url !== "string") return false;
  const match = url.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{6,})/i);
  return match ? match[1] : false;
};

/** The key of an unlisted Vimeo video, from /<id>/<key> or ?h=<key>. Without it the video does not play. */
export const getVimeoHash = (url) => {
  if (!getVimeoId(url)) return "";
  return url.match(/\/\d{6,}\/([0-9a-f]{6,})/i)?.[1] || url.match(/[?&]h=([0-9a-f]+)/i)?.[1] || "";
};

/** Where a YouTube link asks to start, in seconds: t=42, t=42s, t=1h2m3s or start=42. */
export const getYoutubeStart = (url) => {
  const [, h, m, s] = String(url).match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?=[&#]|$)/) || [];
  return (+h || 0) * 3600 + (+m || 0) * 60 + (+s || 0);
};

/**
 * Whether a URL is a Facebook video link. Kept in step with
 * `vidgalblk_is_facebook_video()` in the PHP.
 */
export const isFacebookVideo = (url) =>
  typeof url === "string" &&
  /(?:facebook\.com\/.+\/videos\/|facebook\.com\/watch\/?\?|facebook\.com\/reel\/|facebook\.com\/share\/[rv]\/|fb\.watch\/)/i.test(url);

/*
 * Which third-party player a link loads, "YouTube", "Vimeo", "Facebook" or "".
 * Judged by host, because the ID patterns above miss nocookie, playlist,
 * showcase, ondemand, other Facebook links and upper-case hosts. The consent
 * gate uses this, so every link to these hosts waits for the visitor.
 */
const PROVIDER_HOSTS = [
  ["YouTube", /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/],
  ["Vimeo", /(^|\.)vimeo\.com$/],
  ["Facebook", /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/],
];
export const providerOf = (url) => {
  if (!url || typeof url !== "string") return "";
  try {
    const host = new URL(url.trim(), "https://site.invalid/").hostname.replace(/\.$/, "").toLowerCase();
    const known = PROVIDER_HOSTS.find(([, pattern]) => pattern.test(host));
    if (known) return known[0];
  } catch (error) {
    // Not a readable link: the patterns below decide.
  }
  // A link typed without https:// has no host here, but still plays.
  if (getYoutubeId(url)) return "YouTube";
  if (getVimeoId(url)) return "Vimeo";
  return isFacebookVideo(url) ? "Facebook" : "";
};

/**
 * Facebook's public video-embed iframe URL for a Facebook video link.
 *
 * Kept in step with `vidgalblk_facebook_embed_url()` in the PHP -- see the
 * comment there for why this is the one part of Facebook video support that
 * needs no API key, unlike fetching a Facebook video's title or thumbnail.
 */
export const facebookEmbedUrl = (url) =>
  `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;

/**
 * Stable, machine-readable provider id for a video URL: "youtube", "vimeo",
 * "facebook", or "other". Used for the GA4 `video_provider` event param --
 * unlike a user-facing provider name, this must stay in English and unchanged
 * across locales, or the same provider would fragment into different values
 * in Analytics depending on site language.
 */
export const videoProviderId = (url) => {
  if (getYoutubeId(url)) return "youtube";
  if (getVimeoId(url)) return "vimeo";
  if (isFacebookVideo(url)) return "facebook";
  return "other";
};

/**
 * A CSS-safe class for an album.
 *
 * Derived from the album's position in the `albums` array rather than from its
 * name. The name cannot be used: slugifying it dropped every non-Latin
 * character, so a Bengali, Cyrillic or CJK album name produced an empty class
 * and a `.` selector, and a name starting with a digit produced an invalid one.
 * Both broke filtering outright. Two albums whose names slugified the same
 * ("Music Videos" and "music-videos") also collided.
 *
 * @param {Array}  albums The block's album list.
 * @param {string} album  The album to get a class for.
 * @return {string} Class name, or '' if the album is not in the list.
 */
export const albumClass = (albums, album) => {
  const index = Array.isArray(albums) ? albums.indexOf(album) : -1;
  return index < 0 ? "" : `vgbAlb${index}`;
};

/** Album names that get a button or a checkbox: no empty or repeated names. */
export const albumNames = (albums) =>
  [...new Set((Array.isArray(albums) ? albums : []).map(albumText))].filter(
    (album) => album.trim(),
  );

// One saved album name as text. A number counts as its text, anything else as "".
export const albumText = (album) =>
  "string" === typeof album ? album : "number" === typeof album ? String(album) : "";

// The "All" button label as text, "" when it is missing or damaged.
export const filterLabel = (filter) => albumText(filter?.commonLabel);

/** Classes for every album a video belongs to. */
export const albumClasses = (albums, albs) =>
  (Array.isArray(albs) ? albs : [])
    .map((alb) => albumClass(albums, alb))
    .filter(Boolean)
    .join(" ");

/**
 * Plain text for an `alt` attribute, from a caption that may contain markup.
 */
export const captionText = (caption) => {
  if (!caption || typeof caption !== "string") return "";
  return caption
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
};

const IMAGE_LINK = /\.(avif|bmp|gif|ico|jpe?g|png|svg|webp)(?:[?#]|$)/i;

/**
 * A link made safe to hand to the lightbox.
 *
 * The lightbox decides a slide is a picture from how the link ends, and writes
 * the link into an <img> or <video> tag as text. So a YouTube or Vimeo link
 * with ".jpg" tacked on is reduced to the plain video link, and quotes and
 * angle brackets are percent-encoded so a link can never close the attribute
 * it is written into.
 *
 * @param {string} url The video or poster link.
 * @return {string} The link, safe for the lightbox.
 */
export const safeLightboxSrc = (url) => {
  if (!url || typeof url !== "string") return "";
  let src = url.trim();

  // Only web, mail, phone and same-site links: a script or data link would
  // run in the lightbox frame or from a tile click. The browser's own parser
  // reads the scheme, so a hidden byte before "javascript:" cannot hide it.
  try {
    const { protocol } = new URL(src, "https://site.invalid/");
    if (!["http:", "https:", "mailto:", "tel:"].includes(protocol)) return "";
  } catch (error) {
    return "";
  }

  if (IMAGE_LINK.test(src)) {
    const youtube = getYoutubeId(src);
    const vimeo = getVimeoId(src);

    if (youtube) src = "https://www.youtube.com/watch?v=" + youtube;
    else if (vimeo) src = "https://vimeo.com/" + vimeo;
  }

  return src.replace(/["'<>`\s]/g, (char) =>
    "%" + char.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"),
  );
};

export const camelCase = (str) => {
  if (typeof str !== "string") return "";
  return str
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\s+(.)/g, (match, group) => group.toUpperCase());
};
