import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "../lib/orders";

/**
 * Loads data for an admin screen and reloads it when `key` changes.
 * The previous result stays on screen while the next one loads, so lists don't flicker.
 */
export function useAdminData(fetcher, key = "", { delay = 0 } = {}) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      fetcherRef
        .current()
        .then((data) => live && setState({ data, error: "", loading: false }))
        .catch((err) => live && setState((s) => ({ ...s, error: errorText(err), loading: false })));
    }, delay);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, version, delay]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
