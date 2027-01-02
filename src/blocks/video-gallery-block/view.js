import { createRoot } from "react-dom/client";
import "./style.scss";
import VideoGallery from "./Components/Common/VideoGallery";
import { cssSafeId } from "../utils/cssSafeId";
import { fitFullWidth } from "./utils/fitFullWidth";

const readJSON = (value, fallback) => {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

/*
 * The id the gallery's styles are printed for. A gallery can be typed by hand in a
 * Custom HTML block, so an id that is not clean or that another element has too
 * is replaced. The styles then only reach this gallery.
 */
const ownId = (el) => {
  const count = (id) => document.querySelectorAll(`[id="${id}"]`).length;

  if (el.id && cssSafeId(el.id) === el.id && 1 === count(el.id)) return el.id;

  let n = 1;
  while (count(`vidgalblkVideoGallery-x${n}`)) n++;
  el.id = `vidgalblkVideoGallery-x${n}`;
  return el.id;
};

const mountGalleries = () => {
  const galleryEls = document.querySelectorAll(".wp-block-vgb-video-gallery");

  galleryEls.forEach((galleryEl) => {
    // Before anything else, so it applies even if the gallery fails to mount.
    fitFullWidth(galleryEl);

    /*
     * Each gallery is mounted on its own.
     *
     * This used to parse the attributes straight into `JSON.parse` inside the
     * loop with nothing around it, so one gallery whose data attribute was
     * missing or had been rewritten by something else -- an HTML minifier, a
     * translation layer -- threw and stopped the loop, taking every other
     * gallery on the page down with it.
     */
    const attributes = readJSON(galleryEl.dataset.attributes, null);

    if (!attributes) {
      return;
    }

    // Thumbnails the server resolved for us, index-aligned with `videos`. This
    // is how a Vimeo poster gets here without the browser having to ask Vimeo.
    const thumbs = readJSON(galleryEl.dataset.thumbs, []);

    // Width, height and a `srcset` for the cached thumbnails, so the redrawn
    // tiles keep the (smaller) picture the server chose. Absent on older output.
    const thumbSetData = readJSON(galleryEl.dataset.thumbSets, null);

    try {
      createRoot(galleryEl).render(
        <VideoGallery
          attributes={attributes}
          thumbs={thumbs}
          thumbSets={thumbSetData?.sets}
          thumbSizes={thumbSetData?.sizes}
          id={ownId(galleryEl)}
        />,
      );

      galleryEl.removeAttribute("data-attributes");
      galleryEl.removeAttribute("data-thumbs");
      galleryEl.removeAttribute("data-thumb-sets");
    } catch (error) {
      // Leave the server-rendered markup in place: a gallery that cannot be
      // enhanced is still a gallery of links to the videos.
      // eslint-disable-next-line no-console
      console.error("Video Gallery Block: could not mount gallery.", error);
    }
  });
};

/*
 * `DOMContentLoaded` may already have fired by the time this runs.
 *
 * That is not an edge case: performance plugins that delay or lazy-load
 * JavaScript (WP Rocket's "Delay JavaScript execution", LiteSpeed, Perfmatters)
 * execute this script well after the event, and the previous version only
 * listened for it -- so on those sites the gallery never rendered at all and
 * the visitor saw an empty space.
 */
if ("loading" === document.readyState) {
  document.addEventListener("DOMContentLoaded", mountGalleries);
} else {
  mountGalleries();
}

/*
 * Galleries that arrive after the page loaded (a popup, a tab, content loaded
 * by script) are mounted too. A mounted gallery has no data-attributes left,
 * so it is never mounted twice.
 */
if ("undefined" !== typeof MutationObserver) {
  let queued = false;

  new MutationObserver(() => {
    if (queued) return;
    queued = true;

    window.requestAnimationFrame(() => {
      queued = false;

      if (document.querySelector(".wp-block-vgb-video-gallery[data-attributes]")) {
        mountGalleries();
      }
    });
  }).observe(document.body, { childList: true, subtree: true });
}
