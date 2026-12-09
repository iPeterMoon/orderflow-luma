import { useCallback, useEffect, useRef, useState } from 'react';

/** Evento para pedir al indicador de salud que vuelva a comprobar. */
export const HEALTH_RECHECK_EVENT = 'orders-web:health-recheck';

export type Resource<T> =
  | { state: 'loading' }
  | { state: 'error'; error: Error }
  | { state: 'success'; data: T };

/** Carga asíncrona con cancelación y reintento. */
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [resource, setResource] = useState<Resource<T>>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Últimos datos buenos: permiten seguir mostrándolos si una actualización falla.
  const lastData = useRef<{ key: string; data: T } | null>(null);
  const key = JSON.stringify(deps);

  useEffect(() => {
    const controller = new AbortController();
    setResource({ state: 'loading' });
    load(controller.signal).then(
      (data) => {
        lastData.current = { key, data };
        setResource({ state: 'success', data });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setResource({ state: 'error', error: error instanceof Error ? error : new Error(String(error)) });
      },
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
    window.dispatchEvent(new Event(HEALTH_RECHECK_EVENT));
  }, []);
  const stale = lastData.current && lastData.current.key === key ? lastData.current.data : null;
  return { resource, retry, stale };
}
