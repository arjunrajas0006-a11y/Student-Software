import { useCallback, useEffect, useState } from 'react';
import { api, unwrap, getErrorMessage } from '../api/client.js';

/** Load an API path. Pass null to skip. A reply for an old path is ignored. */
export function useFetch(path) {
  const [state, setState] = useState({ data: null, meta: null, loading: path !== null, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (path === null) { setState({ data: null, meta: null, loading: false, error: '' }); return undefined; }
    let active = true;
    setState((current) => ({ ...current, loading: true, error: '' }));
    api.get(path).then((response) => {
      if (active) setState({ data: unwrap(response), meta: response.data?.meta, loading: false, error: '' });
    }).catch((error) => { if (active) setState({ data: null, meta: null, loading: false, error: getErrorMessage(error) }); });
    return () => { active = false; };
  }, [path, version]);
  return { ...state, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

/** Build "/path?a=1", leaving out empty values. */
export function withQuery(path, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));
  return `${path}?${query}`;
}
