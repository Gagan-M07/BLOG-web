/**
 * Fetches data for a component and cancels the request if the component
 * unmounts or its inputs change (no state updates after unmount, no stale
 * responses overwriting fresh ones).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/client';

export function useApi(path, { params, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(enabled && path) });
  const [reloadKey, setReloadKey] = useState(0);
  const paramsKey = JSON.stringify(params || {});
  const latest = useRef(0);

  useEffect(() => {
    if (!enabled || !path) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    const requestId = ++latest.current;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    api
      .get(path, { params: JSON.parse(paramsKey), signal: controller.signal })
      .then((data) => {
        if (requestId === latest.current) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (error?.canceled || requestId !== latest.current) return;
        setState({ data: null, error, loading: false });
      });

    return () => controller.abort();
  }, [path, paramsKey, enabled, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { ...state, reload, setData: (updater) => setState((prev) => ({ ...prev, data: typeof updater === 'function' ? updater(prev.data) : updater })) };
}
