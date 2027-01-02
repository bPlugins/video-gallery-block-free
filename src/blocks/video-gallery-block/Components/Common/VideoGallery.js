import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { __, sprintf } from "@wordpress/i18n";
import Style from "./Style";
import VideoGalleryFilter from "./VideoGalleryFilter";
import InlinePlayer, { inlineSource } from "./InlinePlayer";
import {
  albumClasses,
  captionText,
  facebookEmbedUrl,
  getVimeoHash,
  getVimeoId,
  getYoutubeId,
  getYoutubeStart,
  getYoutubeThumbnails,
  isFacebookVideo,
  isYoutubeShort,
  albumNames,
  filterLabel,
  videoProviderId,
  providerOf,
  safeLightboxSrc,
} from "../../utils/functions";
import { prefix } from "../../utils/data";
import { animationClasses, animationOf } from "../../utils/animation";
import { watchPlay, watchPlayer } from "../../utils/playTracking";
import { itemDetails } from "../../utils/details";
import { openLightbox, closeLightbox } from "../../utils/lightbox";
import { sanitizeHTML } from "../../../../../../bpl-tools/utils/common";

/**
 * Pushes a GA4-shaped `video_start` event to `window.dataLayer` for the video
 * that just came on screen in the lightbox.
 *
 * Sent when a slide is shown, not only when a gallery item is first clicked,
 * so browsing to the next video with the lightbox's own Next/Prev controls --
 * not just the initial open -- counts as a play too. `dataLayer.push` is a
 * no-op when nothing is reading it (no GTM/GA4 on the site), so this is safe
 * to call unconditionally once the option is on.
 */
const pushVideoEvent = (slide, eventName = "video_start", extra = {}) => {
  if (typeof window === "undefined") return;

  // `videoUrl` is the real video link: a Facebook slide opens its embed URL
  // instead, which would be unreadable as `video_url` in Analytics.
  const url = slide?.videoUrl || "";

  const params = {
    video_title: slide?.caption || "",
    video_provider: videoProviderId(url),
    video_url: url,
    ...extra,
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...params });

  /*
   * A site with plain gtag.js (Site Kit, a pasted GA4 snippet) has no GTM
   * trigger listening for the dataLayer event above, so send the same event
   * straight to GA4 as well. `gtag` only exists when that snippet is loaded.
   */
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
};

/** The GA4 events for one video, as `watchPlay()` and `watchPlayer()` take them. */
const playHandlers = (slide) => ({
  onPlay: () => pushVideoEvent(slide, "video_play"),
  onProgress: (mark) =>
    pushVideoEvent(slide, "video_watch_progress", { video_percent: mark }),
  onComplete: () =>
    pushVideoEvent(slide, "video_watch_complete", { video_percent: 100 }),
});

/**
 * The picture a tile shows. Pictures saved on this site come as a srcset with
 * no src, so `src` alone is empty for them.
 */
const tilePicture = (root, index) => {
  const img = root?.querySelector(`[data-item-key="${index}"] img`);
  return (
    img?.currentSrc ||
    img?.getAttribute("src") ||
    img?.getAttribute("srcset")?.trim().split(/\s+/)[0] ||
    ""
  );
};

/**
 * YouTube's small picture for the lightbox strip, used when a tile has none.
 * `mqdefault` (320x180) exists for every video, unlike maxres.
 */
const stripThumb = (item) => {
  const youtubeId = getYoutubeId(item?.video);
  return youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg` : "";
};

/**
 * What the lightbox needs to know about one video. YouTube and Vimeo are named
 * outright so the player never has to guess from the link; a Facebook video
 * opens its embed page; a poster with no video is a picture; anything else is
 * left for the lightbox to read from the link (a video file, or a web page).
 */
const lightboxItem = (item, thumb) => {
  const rawSrc = item.video || item.poster;
  const alt = captionText(item.caption) || __("Video", "video-gallery-block");
  const base = {
    description: sanitizeHTML(item.caption || ""),
    alt,
    thumb,
    videoUrl: rawSrc,
    caption: captionText(item.caption),
  };

  if (isFacebookVideo(rawSrc)) {
    return { ...base, href: safeLightboxSrc(facebookEmbedUrl(rawSrc)), type: "external" };
  }

  const href = safeLightboxSrc(rawSrc);

  // Plyr reads the id only from some link shapes (the patterns below are its own). A Shorts,
  // live, channel or group link gets the plain video link, or Plyr sends the whole address as the id.
  const youtubeId = getYoutubeId(rawSrc);
  if (youtubeId) {
    const plyrReads = /(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)[\w-]{11}/.test(rawSrc);
    return { ...base, href: plyrReads ? href : `https://www.youtube.com/watch?v=${youtubeId}`, type: "video", videoProvider: "youtube", start: getYoutubeStart(rawSrc) };
  }

  const vimeoId = getVimeoId(rawSrc);
  if (vimeoId) {
    const plyrReads = /(vimeo.com\/|video\/)\d+/.test(rawSrc);
    return { ...base, href: plyrReads ? href : `https://vimeo.com/${vimeoId}`, type: "video", videoProvider: "vimeo", embedHash: getVimeoHash(rawSrc) };
  }

  return { ...base, href, ...(item.video ? {} : { type: "image" }) };
};

/**
 * Whether playing this video loads a third-party player -- what the consent
 * notice ("Ask before loading YouTube / Vimeo") is about. A file on the site
 * itself shares nothing with anyone, so it plays without the notice.
 */
const needsConsent = (video) => !!providerOf(video);

/** Who a video's consent notice should say it is hosted by. */
const providerName = (video) => {
  const names = {
    YouTube: __("YouTube", "video-gallery-block"),
    Vimeo: __("Vimeo", "video-gallery-block"),
    Facebook: __("Facebook", "video-gallery-block"),
  };

  return names[providerOf(video)] || __("its provider", "video-gallery-block");
};

/**
 * A thumbnail that steps down through the sources it could have.
 *
 * What the server resolved wins: the owner's poster, or the copy saved on this
 * site for a YouTube or Vimeo video. Then the poster as saved, then YouTube's
 * own thumbnails, best first. Stepping
 * down on `error` is what stops a missing `maxresdefault.jpg` -- YouTube does
 * not have one for every video -- from showing as a broken image.
 */
const Thumbnail = ({ video, poster, thumb, thumbSet, thumbSizes, caption }) => {
  const candidates = useMemo(
    () =>
      [...new Set([thumb, poster, ...getYoutubeThumbnails(video)].filter(Boolean))],
    [poster, thumb, video],
  );

  const [index, setIndex] = useState(0);

  useEffect(() => setIndex(0), [candidates]);

  if (!candidates.length) {
    /*
     * Nothing to point at, so fall back to grabbing a frame out of the video
     * itself -- but only for a file the browser could actually read. Handing a
     * YouTube, Vimeo or Facebook page URL to a <video> element cannot work: it
     * fails on CORS and leaves nothing but errors in the console. Those tiles
     * get the empty-tile background from the stylesheet instead.
     */
    if (providerOf(video)) {
      return null;
    }

    // A new row with no link yet has nothing to show.
    if (!video) {
      return null;
    }

    // The browser shows the frame at 2 seconds as the tile picture.
    return (
      <figure className="galleryFigure">
        <video src={`${String(video).split("#")[0]}#t=2`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden="true" />
      </figure>
    );
  }

  if (index >= candidates.length) {
    return null;
  }

  /*
   * The server's own cached picture, with its real size and (when there is
   * one) a smaller copy for narrow tiles. Only for that exact picture: if it
   * fails and the list steps down to another source, none of this applies.
   * The stylesheet gives the image width/height 100%, so the attributes only
   * tell the browser its shape; they never change the layout.
   */
  const sized = thumbSet && thumb && candidates[index] === thumb ? thumbSet : null;

  return (
    <figure className="galleryFigure">
      <img
        /*
         * With a srcset, no `src` is given: after mounting, React assigns
         * `img.src = <the prop>` once more, and that makes the browser fetch the
         * full-size file on top of the smaller copy it had already chosen. The
         * browser picks from `srcSet` on its own. (The server's markup keeps its
         * `src`, so a visitor without JavaScript is unaffected.)
         */
        {...(sized
          ? {
              width: sized.width,
              height: sized.height,
              ...(sized.srcset ? { srcSet: sized.srcset, sizes: thumbSizes } : {}),
            }
          : {})}
        loading="lazy"
        decoding="async"
        src={sized?.srcset ? undefined : candidates[index]}
        alt={captionText(caption)}
        onError={() => setIndex((current) => current + 1)}
        onLoad={(event) => {
          /*
           * A YouTube size that does not exist is not always an error: it can
           * come back as a 120x90 grey "no thumbnail" picture, which loads
           * fine and so never reached `onError` -- the tile showed that grey
           * box while the live page, whose server had stepped down to the
           * size that does exist, showed the real picture. No real size in
           * the list is that small, so treat it as missing.
           */
          const img = event.currentTarget;
          if (
            img.naturalWidth <= 120 &&
            /img\.youtube\.com|i\.ytimg\.com/.test(img.currentSrc || img.src) &&
            index < candidates.length - 1
          ) {
            setIndex((current) => current + 1);
          }
        }}
      />
    </figure>
  );
};

const VideoGallery = ({
  attributes,
  id,
  thumbs,
  // Frontend only: width/height/srcset of the cached thumbnails (index-aligned
  // with `thumbs`) and the `sizes` they are used with. Absent in the editor.
  thumbSets,
  thumbSizes,
  activeIndex,
  setActiveIndex,
  // Editor only: tiles that cannot be edited (a channel feed's) play on a
  // single click, since there is nothing for a click to select.
  previewOnClick = false,
  // Editor only: (index, prevIndex, nextIndex) => the tile's hover toolbar.
  renderTileTools,
  // Editor only: tiles picked with Ctrl/⌘ or Shift + click, to remove several
  // at once, and what to do on such a click: (index, { toggle, range }).
  selectedIndexes,
  onSelectVideo,
}) => {
  const { videos, albums, options, filter, perPage, loadMoreLabel, loadMoreCount } = attributes;
  // Each Load More click: as many as the first page, all the rest (-1), or a set number.
  const loadMoreStep =
    loadMoreCount > 0 ? loadMoreCount : loadMoreCount < 0 ? Infinity : perPage;
  const [activeAlbum, setActiveAlbum] = useState("*");
  const [visibleCount, setVisibleCount] = useState(perPage > 0 ? perPage : Infinity);
  const galleryRef = useRef(null);

  /*
   * FLIP animation bookkeeping.
   *
   * `prevRectsRef` stores the bounding-client-rect of every `.galleryItem`
   * keyed by its `data-item-key`, captured just before the state change that
   * triggers a re-render. After React has committed the new DOM,
   * `useLayoutEffect` compares new positions against these snapshots and
   * plays the Invert → Play half of the FLIP.
   *
   * `isFirstRenderRef` prevents the FLIP effect from firing on the very first
   * mount (the initial page load should not animate).
   */
  const prevRectsRef = useRef(new Map());
  const isFirstRenderRef = useRef(true);
  const flipCleanupRef = useRef(null);

  const isEditor = !!setActiveIndex;

  /*
   * Consent gate: off by default (existing galleries keep embedding straight
   * away, exactly as before), and once a visitor accepts it stays accepted --
   * for every gallery already on the page too, via the event below, and for
   * their next visit, via localStorage. Read once at mount rather than on
   * every render, since localStorage is synchronous I/O.
   */
  const consentGateEnabled = !!options?.consentGate;

  // Real plays only -- an editor previewing the gallery while writing a page
  // should not show up in the site's own Analytics as a visitor watching it.
  const gaTrackingEnabled = !!options?.gaTracking && !isEditor;
  const lightboxAutoplay = false !== options?.lightboxAutoplay;
  const consentNow = useRef(false);
  const [consentGranted, setConsentGranted] = useState(() => {
    try {
      return "1" === window.localStorage.getItem("vidgalblkVideoConsent");
    } catch (error) {
      return false;
    }
  });
  const [pendingIndex, setPendingIndex] = useState(null);

  /*
   * "Play in place": a video plays inside its own tile instead of the
   * lightbox. One at a time -- starting one stops the one playing, in this
   * gallery or any other on the page.
   */
  const playInline = "inline" === options?.playMode;
  const [playingIndex, setPlayingIndex] = useState(null);

  useEffect(() => {
    const onOtherPlay = (event) => {
      if (event.detail !== id) setPlayingIndex(null);
    };
    window.addEventListener("vidgalblkInlinePlay", onOtherPlay);
    return () => window.removeEventListener("vidgalblkInlinePlay", onOtherPlay);
  }, [id]);

  // Another album, or switching back to the lightbox, stops it.
  useEffect(() => setPlayingIndex(null), [activeAlbum, playInline]);

  const startInline = (index) => {
    setPlayingIndex(index);
    window.dispatchEvent(new CustomEvent("vidgalblkInlinePlay", { detail: id }));
  };

  useEffect(() => {
    if (!consentGateEnabled || consentGranted) {
      return;
    }

    const onConsentGranted = () => setConsentGranted(true);
    window.addEventListener("vidgalblkConsentGranted", onConsentGranted);

    return () =>
      window.removeEventListener("vidgalblkConsentGranted", onConsentGranted);
  }, [consentGateEnabled, consentGranted]);

  /*
   * Which videos are on screen.
   *
   * Filtering happens here rather than by hiding items with CSS, which is what
   * Isotope used to do. Two things fall out of that: the lightbox now cycles
   * only the videos the visitor can actually see, and filtering no longer needs
   * jQuery and Isotope to be present and working -- it used to fail silently
   * when they were not, which is a common outcome on sites that defer or
   * dequeue jQuery.
   *
   * The original index is carried along because the editor needs it to know
   * which item is being edited.
   */
  const visibleVideos = useMemo(() => {
    let list = (Array.isArray(videos) ? videos : [])
      .map((item, index) => ({ item, index }))
      // An entry with neither a video nor a poster has nothing to show and
      // nowhere to go. The editor keeps it -- that is a row someone is still
      // filling in -- but a visitor should not be given a dead tile, and
      // render.php leaves it out of the server markup for the same reason.
      .filter(({ item }) => item && (isEditor || item.video || item.poster));

    /*
     * Shorts, included, excluded, or kept as the only videos: an editorial
     * choice the gallery owner makes once, applied here so the editor's
     * preview matches what render.php already did for the front end -- the
     * front end's own `videos` attribute has already been filtered to this by
     * the time it reaches this component, so this is a no-op there and only
     * does real work in the editor's live preview.
     */
    const shortsFilter = options?.shortsFilter;
    // A YouTube feed applies this itself (see includes/youtube-feed.php): its
    // links are plain watch URLs, so judging them by the link would drop every
    // video from a playlist set to "Only Shorts".
    const isFeed = !!attributes?.feed?.enabled;
    if (!isFeed && ("hide" === shortsFilter || "only" === shortsFilter)) {
      const wantShorts = "only" === shortsFilter;
      list = list.filter(
        ({ item }) => isYoutubeShort(item.video) === wantShorts,
      );
    }

    /*
     * Same reasoning as the Shorts filter just above: reordered here only so
     * the editor's live preview matches what render.php already did for the
     * front end, whose `videos` attribute arrives pre-sorted. A video from
     * before this option existed has no `dateAdded` and sorts as the oldest
     * possible entry, same as the PHP side.
     */
    const sortOrder = options?.sortOrder;
    if ("newest" === sortOrder || "oldest" === sortOrder) {
      list = [...list].sort((a, b) => {
        const aDate = a.item?.dateAdded || 0;
        const bDate = b.item?.dateAdded || 0;
        return "newest" === sortOrder ? bDate - aDate : aDate - bDate;
      });
    }

    if ("*" === activeAlbum) {
      return list;
    }

    return list.filter(({ item }) =>
      (Array.isArray(item?.albs) ? item.albs : []).includes(activeAlbum),
    );
  }, [videos, activeAlbum, isEditor, options?.shortsFilter, options?.sortOrder, attributes?.feed?.enabled]);

  // An album that has been renamed or deleted must not leave the gallery stuck
  // on a filter that now matches nothing.
  useEffect(() => {
    if ("*" !== activeAlbum && !(albums || []).includes(activeAlbum)) {
      setActiveAlbum("*");
    }
  }, [albums, activeAlbum]);

  /*
   * FLIP-aware album change.
   *
   * Before the state change that causes React to re-render (and therefore
   * unmount / re-order items), we snapshot every current `.galleryItem`'s
   * position. The `useLayoutEffect` below picks those snapshots up after
   * the DOM has been committed but before the browser paints, and applies
   * the inverse transform so items appear to slide from their old position
   * to their new one — exactly the way Isotope did it.
   */
  const changeAlbum = useCallback((album) => {
    const container = galleryRef.current;
    if (container) {
      // Cancel any in-progress FLIP before starting a new one.
      if (flipCleanupRef.current) {
        flipCleanupRef.current();
        flipCleanupRef.current = null;
      }

      const rects = new Map();
      const containerRect = container.getBoundingClientRect();
      container.querySelectorAll(".galleryItem[data-item-key]").forEach((el) => {
        rects.set(el.dataset.itemKey, {
          left: el.getBoundingClientRect().left - containerRect.left,
          top: el.getBoundingClientRect().top - containerRect.top,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
        });
      });
      prevRectsRef.current = rects;
    }
    setActiveAlbum(album);
  }, []);

  /*
   * FLIP layout animation — runs after React commits the DOM for a filter
   * or pagination change, before the browser paints.
   *
   * Three kinds of item:
   * 1. **Staying** — existed before AND after: FLIP-slide from old position.
   * 2. **Entering** — new in this render: fade-in + scale-up.
   * 3. **Leaving** — was in the previous render, gone now: a ghost DOM
   *    clone is absolutely positioned at the old location and fades out +
   *    scales down, then removed after the transition.
   *
   * Transition duration matches the old Isotope `transitionDuration: 0.5s`
   * and stagger matches `stagger: 30`.
   */
  useLayoutEffect(() => {
    // Skip the very first mount — the page load should not animate.
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const prevRects = prevRectsRef.current;
    if (!prevRects.size || !galleryRef.current) return;

    const container = galleryRef.current;
    const containerRect = container.getBoundingClientRect();
    const items = container.querySelectorAll(".galleryItem[data-item-key]");
    const currentKeys = new Set();
    const ghostEls = [];
    const timers = [];

    // ── 1. Staying + Entering items ──────────────────────────────────
    items.forEach((el, visualIndex) => {
      const key = el.dataset.itemKey;
      currentKeys.add(key);
      const prevData = prevRects.get(key);
      const newRect = el.getBoundingClientRect();

      if (prevData) {
        // FLIP slide: item existed before → animate from old position.
        const dx = prevData.left - (newRect.left - containerRect.left);
        const dy = prevData.top - (newRect.top - containerRect.top);

        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.style.transform = `translate(${dx}px, ${dy}px)`;
          el.style.transition = "none";
          // Force a reflow so the browser registers the "from" position.
          el.getBoundingClientRect(); // eslint-disable-line no-unused-expressions
          el.style.transition = "transform 0.5s ease-in-out, opacity 0.5s ease-in-out";
          el.style.transform = "";
        }
      } else {
        // New item → fade-in + scale-up, staggered. The wait stops growing, or a
        // long gallery would stay blank for seconds.
        const delay = Math.min(visualIndex, 12) * 30;
        el.style.opacity = "0";
        el.style.transform = "scale(0.001)";
        el.style.transition = "none";
        el.getBoundingClientRect(); // eslint-disable-line no-unused-expressions
        el.style.transition =
          `transform 0.5s ease-in-out ${delay}ms, opacity 0.5s ease-in-out ${delay}ms`;
        el.style.opacity = "1";
        el.style.transform = "scale(1)";
      }
    });

    // ── 2. Leaving items (ghost clones) ──────────────────────────────
    prevRects.forEach((data, key) => {
      if (currentKeys.has(key)) return; // Still present: already handled.

      const ghost = document.createElement("div");
      ghost.className = "galleryItem";
      ghost.setAttribute("aria-hidden", "true");
      Object.assign(ghost.style, {
        position: "absolute",
        left: `${data.left}px`,
        top: `${data.top}px`,
        width: `${data.width}px`,
        height: `${data.height}px`,
        opacity: "1",
        transform: "scale(1)",
        pointerEvents: "none",
        zIndex: "0",
        transition: "none",
      });
      container.appendChild(ghost);
      ghostEls.push(ghost);

      ghost.getBoundingClientRect(); // reflow
      ghost.style.transition = "transform 0.4s ease-in-out, opacity 0.4s ease-in-out";
      ghost.style.opacity = "0";
      ghost.style.transform = "scale(0.001)";
    });

    // ── 3. Cleanup ───────────────────────────────────────────────────
    const cleanupTimer = setTimeout(() => {
      items.forEach((el) => {
        el.style.transition = "";
        el.style.transform = "";
        el.style.opacity = "";
      });
      ghostEls.forEach((g) => g.remove());
      flipCleanupRef.current = null;
    }, 800);
    timers.push(cleanupTimer);

    flipCleanupRef.current = () => {
      timers.forEach(clearTimeout);
      items.forEach((el) => {
        el.style.transition = "";
        el.style.transform = "";
        el.style.opacity = "";
      });
      ghostEls.forEach((g) => g.remove());
    };

    prevRectsRef.current = new Map();

    return () => {
      timers.forEach(clearTimeout);
      ghostEls.forEach((g) => g.remove());
    };
  }, [activeAlbum, visibleCount]);

  /*
   * Switching albums re-starts pagination at the first page. Without this, a
   * visitor who had clicked "Load More" down to 30 revealed videos, then
   * filtered to an album with only 4, would find every one of those 4 already
   * revealed and no "Load More" button -- correct, but confusing the first
   * time it happens -- and switching to a third album would carry that same
   * arbitrary count into a set of videos it was never chosen for.
   */
  useEffect(() => {
    setVisibleCount(perPage > 0 ? perPage : Infinity);
  }, [activeAlbum, perPage]);

  const revealedVideos =
    perPage > 0 ? visibleVideos.slice(0, visibleCount) : visibleVideos;
  // "Show the rest of the videos" off (`pagination: "none"`): the first page only, no button.
  const hasMore = "none" !== attributes.pagination && revealedVideos.length < visibleVideos.length;

  // A lightbox left open must not outlive its gallery (front end).
  useEffect(() => {
    if (isEditor) return;
    return closeLightbox;
  }, [isEditor]);

  // The same Analytics events as the lightbox sends, for a video played in place.
  useEffect(() => {
    if (!gaTrackingEnabled || null === playingIndex) return;
    const item = videos?.[playingIndex];
    const el = galleryRef.current?.querySelector(".vgbInlinePlaying");
    if (!item || !el) return;

    const slide = { el, videoUrl: item.video, caption: captionText(item.caption) };
    pushVideoEvent(slide);
    watchPlay(slide, playHandlers(slide));
  }, [playingIndex, gaTrackingEnabled]);

  /*
   * Opens the lightbox at a given video's original index, in the editor and
   * on the front end alike. The editor shows every video regardless of
   * filters (that is a row someone may still be editing), so it groups from
   * the raw `videos` array; the front end groups from `revealedVideos` so the
   * lightbox contains exactly the tiles a visitor can see and cycle through.
   */
  const showLightbox = (index) => {
    if (isEditor) {
      setActiveIndex(index);
    }

    // With the notice on, the lightbox holds only what loads nothing from a
    // provider yet; Next, the strip or the slideshow cannot reach a YouTube
    // or Vimeo slide before the visitor agrees.
    const mayLoad = ({ item }) =>
      isEditor || !consentGateEnabled || consentGranted || consentNow.current || !needsConsent(item?.video);
    const group = (isEditor
      ? videos.map((item, i) => ({ item, index: i }))
      : revealedVideos
    ).filter(mayLoad);
    const startIndex = Math.max(
      0,
      group.findIndex(({ index: i }) => i === index),
    );

    openLightbox(
      group.map(({ item, index: i }) =>
        lightboxItem(
          item,
          // The picture saved on this site first (the server's copy, then the tile's),
          // so the strip asks YouTube only when a video has no picture at all.
          thumbs?.[i] ||
            tilePicture(galleryRef.current, i) ||
            item?.poster ||
            stripThumb(item) ||
            "",
        ),
      ),
      {
        startIndex,
        className: `${id}-lightbox`,
        autoplay: lightboxAutoplay,
        isolated: !isEditor,
        // A video playing in place would keep playing under the lightbox; stop it.
        onOpen: () =>
          window.dispatchEvent(
            new CustomEvent("vidgalblkInlinePlay", { detail: "lightbox" }),
          ),
        onStart: gaTrackingEnabled ? (slide) => pushVideoEvent(slide) : undefined,
        // `video_start` means the video was opened; this is the real play.
        onPlayer: gaTrackingEnabled
          ? (slide, player) => watchPlayer(player, playHandlers(slide))
          : undefined,
      },
    );
  };

  // In place when the gallery plays in place and this video can; otherwise the
  // lightbox (a poster-only item, or a link that is not a video).
  const openVideo = (index) => {
    if (playInline && inlineSource(videos?.[index]?.video)) {
      if (isEditor) setActiveIndex(index);
      startInline(index);
      return;
    }
    showLightbox(index);
  };

  const acceptConsent = () => {
    // The state below lands after this click; the lightbox opened from here must already see it.
    consentNow.current = true;
    try {
      window.localStorage.setItem("vidgalblkVideoConsent", "1");
    } catch (error) {
      // Private browsing or storage disabled: consent still applies for the
      // rest of this page view via state, just isn't remembered afterward.
    }

    setConsentGranted(true);
    window.dispatchEvent(new Event("vidgalblkConsentGranted"));

    const index = pendingIndex;
    setPendingIndex(null);

    if (null !== index) {
      openVideo(index);
    }
  };

  const pendingVideo = null !== pendingIndex ? videos[pendingIndex] : null;

  const showFilter =
    false !== filter?.show && !!albumNames(albums).length && !!filterLabel(filter);

  return (
    <>
      <Style
        attributes={attributes}
        id={id}
        isEditor={isEditor}
        galleryRef={galleryRef}
      />

      <div className={[prefix, ...animationClasses(animationOf(attributes))].join(" ")}>
        {showFilter && (
          <VideoGalleryFilter
            attributes={attributes}
            id={id}
            activeAlbum={activeAlbum}
            setActiveAlbum={changeAlbum}
          />
        )}

        <div id={`${id}-gallery`} className="videoGallery" ref={galleryRef}>
          {revealedVideos.map(({ item, index }, position) => {
            const { video, poster, caption = "", albs } = item;
            const label = captionText(caption);
            const gated = !isEditor && consentGateEnabled && !consentGranted && needsConsent(video);
            const inlineSrc = playInline ? inlineSource(video) : null;
            const details = itemDetails(item, options, isEditor);

            if (inlineSrc && playingIndex === index) {
              return (
                <div
                  key={index}
                  data-item-key={String(index)}
                  className={`galleryItem vgbInlinePlaying ${albumClasses(albums, albs)}`}>
                  <InlinePlayer
                    source={inlineSrc}
                    title={label}
                    poster={thumbs?.[index] || poster}
                    isEditor={isEditor}
                  />
                  <button
                    type="button"
                    className="vgbInlineClose"
                    aria-label={__("Close video", "video-gallery-block")}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayingIndex(null);
                    }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z" />
                    </svg>
                  </button>
                </div>
              );
            }

            return (
              <a
                key={index}
                data-item-key={String(index)}
                {...(isEditor
                  ? {
                      "data-editor-hint": previewOnClick
                        ? inlineSrc
                          ? __("Click to play", "video-gallery-block")
                          : __("Click to preview", "video-gallery-block")
                        : inlineSrc
                          ? __("Click to select, double-click to play", "video-gallery-block")
                          : __("Click to select, double-click to preview", "video-gallery-block"),
                    }
                  : {})}
                className={`galleryItem ${albumClasses(albums, albs)} ${
                  isEditor && (index === activeIndex || selectedIndexes?.includes(index)) ? "bPlNowEditing" : ""
                }`}
                href={safeLightboxSrc(video) || safeLightboxSrc(poster) || undefined}
                aria-label={
                  label ||
                  sprintf(
                    /* translators: %d: video number within the gallery. */
                    __("Play video %d", "video-gallery-block"),
                    index + 1,
                  )
                }
                onClick={(e) => {
                  if (gated) {
                    e.preventDefault();
                    e.stopPropagation();
                    setPendingIndex(index);
                    return;
                  }

                  if (!isEditor) {
                    // Ordinary click: the lightbox, or the video in place.
                    e.preventDefault();
                    if (inlineSrc) {
                      startInline(index);
                    } else {
                      showLightbox(index);
                    }
                    return;
                  }
                  e.preventDefault();
                  e.stopPropagation();
                  // Ctrl/⌘ + click adds or takes away one; Shift + click picks a run.
                  if (onSelectVideo && (e.ctrlKey || e.metaKey || e.shiftKey)) {
                    // The tiles in the order they show (a sorted gallery is not in list order).
                    const order = Array.from(
                      e.currentTarget.parentElement?.querySelectorAll(".galleryItem[data-item-key]") || [],
                    ).map((tile) => Number(tile.dataset.itemKey));
                    onSelectVideo(index, { toggle: e.ctrlKey || e.metaKey, range: e.shiftKey, order });
                    return;
                  }
                  if (previewOnClick) {
                    openVideo(index);
                    return;
                  }
                  onSelectVideo?.(index, {});
                  setActiveIndex(index);
                }}
                onDoubleClick={(e) => {
                  // A single click has already opened it.
                  if (!isEditor || previewOnClick) return;
                  e.preventDefault();
                  e.stopPropagation();
                  openVideo(index);
                }}>
                <Thumbnail
                  video={video}
                  poster={poster}
                  thumb={thumbs?.[index]}
                  thumbSet={thumbSets?.[index]}
                  thumbSizes={thumbSizes}
                  caption={caption}
                />

                {details ? (
                  // "Show channel name" under the title; a tile without a
                  // channel keeps the caption it always had (render.php).
                  <div className="galleryItemCaption">
                    {options?.showCaptionOnThumbnail && caption && (
                      <span
                        className="galleryItemCaption__text"
                        dangerouslySetInnerHTML={{ __html: sanitizeHTML(caption) }}
                      />
                    )}
                    <span className="vgbItemDetails">{details}</span>
                  </div>
                ) : options?.showCaptionOnThumbnail && caption && (
                  <div
                    className="galleryItemCaption"
                    /*
                     * The caption is run through sanitizeHTML, which returns
                     * markup -- so it has to be set as markup. Rendering the
                     * returned string as a React child, which is what happened
                     * before, escaped it, and a caption with any formatting in
                     * it showed the visitor literal <b> tags.
                     */
                    dangerouslySetInnerHTML={{ __html: sanitizeHTML(caption) }}
                  />
                )}

                {false !== options?.showPlayIcon && (
                  <span className="playIcon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                )}

                {isEditor &&
                  renderTileTools &&
                  renderTileTools(
                    index,
                    revealedVideos[position - 1]?.index ?? -1,
                    revealedVideos[position + 1]?.index ?? -1,
                  )}
              </a>
            );
          })}
        </div>

        {hasMore && (
          <button
            type="button"
            className="vidgalblkLoadMore"
            onClick={() =>
              setVisibleCount((count) =>
                Math.min(count + loadMoreStep, visibleVideos.length),
              )
            }>
            {loadMoreLabel && "Load More" !== loadMoreLabel ? loadMoreLabel : __("Load More", "video-gallery-block")}
          </button>
        )}
      </div>

      {pendingVideo && (
        <div
          className="vidgalblkConsentGate"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-consent-text`}
          onKeyDown={(e) => {
            if ("Escape" === e.key) {
              setPendingIndex(null);
            }
          }}>
          <div className="vidgalblkConsentGateBox">
            <p id={`${id}-consent-text`}>
              {sprintf(
                /* translators: %s: video provider name, e.g. YouTube. */
                __(
                  "This video is hosted by %s. Playing it loads their player and shares data with them, in line with their privacy policy.",
                  "video-gallery-block",
                ),
                providerName(pendingVideo.video),
              )}
            </p>
            <div className="vidgalblkConsentGateActions">
              <button
                type="button"
                className="vidgalblkConsentGateAccept"
                autoFocus
                onClick={acceptConsent}>
                {__("Play Video", "video-gallery-block")}
              </button>
              <button
                type="button"
                className="vidgalblkConsentGateCancel"
                onClick={() => setPendingIndex(null)}>
                {__("Cancel", "video-gallery-block")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default VideoGallery;
