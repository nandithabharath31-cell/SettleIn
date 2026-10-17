// useLoad.js: a small custom hook that loads data from the backend for a page.
// Usage:  const { data, error, reload } = useLoad(getTips, [category]);
//   loader: a function from api.js that returns a promise (e.g. getTips)
//   deps:   values that, when they change, load the data again
// Returns: data (null while loading), error (a message or ""), reload() to fetch again.

import { useEffect, useState } from "react";

export function useLoad(loader, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);   // bump to load again

  useEffect(() => {
    // "alive" stops an old, slow answer from overwriting a newer one
    // after the page has changed.
    let alive = true;
    loader()
      .then((result) => {
        if (alive) {
          setData(result);
          setError("");
        }
      })
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return { data, error, reload: () => setVersion((v) => v + 1) };
}
