/**
 * Fetches data for a component and cancels the request if the component
 * unmounts or its inputs change (no state updates after unmount, no stale
 * responses overwriting fresh ones). While a new request is in flight the
 * previous data stays visible, so lists do not flash empty between pages.
 */

import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

export function useApi(path, { params, enabled = true } = {}) {
  const [reloadKey, setReloadKey] = useState(0);
  const paramsKey = JSON.stringify(params || {});
  const requestKey = enabled && path ? `${path}?${paramsKey}#${reloadKey}` : null;
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!requestKey) return undefined;
    const controller = new AbortController();
    api
      .get(path, { params: JSON.parse(paramsKey), signal: controller.signal })
      .then((data) => setState({ key: requestKey, data, error: null }))
      .catch((error) => {
        if (error?.canceled) return;
        setState({ key: requestKey, data: null, error });
      });
    return () => controller.abort();
  }, [requestKey, path, paramsKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const setData = useCallback(
    (updater) => setState((prev) => ({ ...prev, data: typeof updater === 'function' ? updater(prev.data) : updater })),
    []
  );

  const settled = state.key === requestKey;
  return {
    data: requestKey ? state.data : null,
    error: settled ? state.error : null,
    loading: Boolean(requestKey) && !settled,
    reload,
    setData
  };
}
