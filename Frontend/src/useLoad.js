// useLoad.js: loads data from the backend for a page, and remembers it so pages
// open instantly.
//
// Usage:  const { data, error, reload, loading } = useLoad(getTips, [category], `tips:${category}`);
//   loader: a function from api.js that returns a promise (e.g. getTips)
//   deps:   values that, when they change, load the data again
//   key:    a name for this data in the memory (cache). With a key, a page that
//           was opened before shows its last data IMMEDIATELY and refreshes it
//           quietly in the background ("stale-while-revalidate").
// Returns: data (null only the very first time), error (a message or ""),
//          reload() to fetch again, loading (true while showing older data).
//
// The memory lives only in this browser tab and is cleared on log out, so the
// next person never sees someone else's data.

import { useEffect, useState } from "react";

const cache = new Map();   // key -> last data from the backend

// clearCache: forget everything (called on log in and log out).
export function clearCache() {
  cache.clear();
}

// prefetch: load several pages' data at the same time, in the background,
// right after logging in, so the first visit to each page is instant too.
// Takes: [[key, loader], ...]. Errors are ignored (the page will try again).
export function prefetch(entries) {
  entries.forEach(([key, loader]) => {
    if (!cache.has(key)) {
      loader().then((data) => cache.set(key, data)).catch(() => {});
    }
  });
}

// patchCache: change remembered data in place after the user changes something
// (e.g. a 👍), so coming back to the page shows the new value straight away.
// Takes: key, and a function old data -> new data. Does nothing if nothing is remembered.
export function patchCache(key, change) {
  if (cache.has(key)) cache.set(key, change(cache.get(key)));
}

export function useLoad(loader, deps = [], key = null) {
  // result = the last answer this page got: { key, data, error }
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  // lastShown = the last data this page displayed, so a new filter/sort never shows a blank page.
  const [lastShown, setLastShown] = useState(null);
  const [version, setVersion] = useState(0);   // bump to load again

  useEffect(() => {
    // "alive" stops an old, slow answer from overwriting a newer one
    // after the page or filter has changed.
    let alive = true;
    loader()
      .then((data) => {
        if (key) cache.set(key, data);
        if (alive) setResult({ key, data, error: "" });
      })
      .catch((err) => alive && setResult((r) => ({ ...r, key, error: err.message })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, key, version]);

  // What to show: this key's fresh answer, else its remembered data, else the
  // previous data (e.g. the old list while a new filter loads) - never a blank page.
  const fresh = result.key === key;
  const remembered = key ? cache.get(key) : undefined;
  const data = (fresh && result.data !== null ? result.data : remembered) ?? result.data ?? lastShown;
  if (data !== null && data !== lastShown) setLastShown(data);   // React allows this "remember during render" pattern

  return {
    data,
    error: fresh ? result.error : "",
    reload: () => setVersion((v) => v + 1),
    // true only while showing an OLDER list for a different filter (pages fade it a little);
    // remembered data refreshing quietly in the background is not "loading".
    loading: !fresh && remembered === undefined,
  };
}
