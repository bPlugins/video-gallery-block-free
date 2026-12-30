import { useEffect, useMemo, useState } from "react";
import apiFetch from "@wordpress/api-fetch";
import { dispatch, select } from "@wordpress/data";

import { getYoutubeId } from "./functions";

// Link => promise of its date, so nothing is asked twice in this editor session.
const lookups = new Map();

const lookUp = (urls) => {
  const fresh = urls.filter((url) => !lookups.has(url));
  for (let start = 0; start < fresh.length; start += 50) {
    const part = fresh.slice(start, start + 50);
    const request = apiFetch({
      path: "/vidgalblk/v1/upload-dates",
      method: "POST",
      data: { urls: part },
    }).catch(() => {
      // Asked again in a later session.
      part.forEach((url) => lookups.delete(url));
    });
    part.forEach((url, i) =>
      lookups.set(
        url,
        request.then((res) => res?.dates?.[i] || ""),
      ),
    );
  }
  return Promise.all(urls.map((url) => lookups.get(url)));
};

/** Changes the block's list as it is now, without an undo step of its own. */
const updateVideos = (clientId, change) => {
  const current = select("core/block-editor").getBlockAttributes(clientId)?.videos;
  if (!Array.isArray(current)) return;
  const next = current.map(change);
  if (next.every((item, i) => item === current[i])) return;
  const editor = dispatch("core/block-editor");
  editor.__unstableMarkNextChangeAsNotPersistent?.();
  editor.updateBlockAttributes(clientId, { videos: next });
};

/**
 * "Show upload time": the gallery's own videos with their upload date. A Vimeo
 * or Media Library date is kept on the video. A YouTube date may be stored for
 * 30 days only, so it is just shown here; the page gets it from the server.
 *
 * @param {string}  clientId The block.
 * @param {Array}   videos   The gallery's own videos.
 * @param {boolean} enabled  Whether upload times are shown.
 * @return {Array} The videos to show.
 */
const useUploadDates = (clientId, videos, enabled) => {
  const [dates, setDates] = useState({});

  // YouTube dates that an older version saved in the block.
  useEffect(() => {
    updateVideos(clientId, (item) => {
      if (!item?.uploadDate || !getYoutubeId(item.video)) return item;
      const clean = { ...item };
      delete clean.uploadDate;
      return clean;
    });
  }, [clientId, videos]);

  useEffect(() => {
    if (!enabled || !Array.isArray(videos)) return undefined;
    const urls = Array.from(
      new Set(
        videos
          .filter((item) => item?.video && (!item.uploadDate || getYoutubeId(item.video)))
          .map((item) => item.video),
      ),
    );
    if (!urls.length) return undefined;

    let active = true;
    lookUp(urls).then((list) => {
      if (!active) return;
      const found = {};
      urls.forEach((url, i) => {
        if (list[i]) found[url] = list[i];
      });
      setDates((old) => (JSON.stringify(old) === JSON.stringify(found) ? old : found));
      updateVideos(clientId, (item) =>
        item?.video && !item.uploadDate && found[item.video] && !getYoutubeId(item.video)
          ? { ...item, uploadDate: found[item.video] }
          : item,
      );
    });
    return () => {
      active = false;
    };
  }, [clientId, videos, enabled]);

  return useMemo(
    () =>
      enabled && Array.isArray(videos)
        ? videos.map((item) =>
            dates[item?.video] && getYoutubeId(item.video)
              ? { ...item, uploadDate: dates[item.video] }
              : item,
          )
        : videos,
    [videos, dates, enabled],
  );
};

export default useUploadDates;
