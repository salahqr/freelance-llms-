import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsync(asyncFn, deps = [], { immediate = true } = {}) {
  const fnRef = useRef(asyncFn);
  useEffect(() => { fnRef.current = asyncFn; });

  const [started, setStarted] = useState(immediate);
  const [tick, setTick] = useState(0);

  const key = `${JSON.stringify(deps)}#${tick}`;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    if (!started) return undefined;
    let cancelled = false;
    Promise.resolve()
      .then(() => fnRef.current())
      .then(
        (data) => { if (!cancelled) setResult({ key, data, error: null }); },
        (error) => { if (!cancelled) setResult((r) => ({ key, data: r.data, error })); },
      );
    return () => { cancelled = true; };
  }, [started, key]);

  const reload = useCallback(() => { setStarted(true); setTick((t) => t + 1); }, []);
  const setData = useCallback((value) => {
    setResult((r) => ({ ...r, data: typeof value === 'function' ? value(r.data) : value }));
  }, []);

  return {
    data: result.data,
    error: result.key === key ? result.error : null,
    loading: started && result.key !== key,
    setData,
    reload,
  };
}
