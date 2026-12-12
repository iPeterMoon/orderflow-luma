import { useCallback, useEffect, useRef, useState } from 'react';
import { getHealth, type HealthStatus } from '../lib/api';
import { HEALTH_RECHECK_EVENT } from '../lib/useResource';
import { IconAlert, IconConfirmed, IconPending } from './Icons';

const POLL_MS = 15_000;

type State = HealthStatus | 'CHECKING';

const COPY: Record<State, { label: string; detail: string }> = {
  CHECKING: { label: 'Comprobando API', detail: 'Consultando /actuator/health.' },
  UP: { label: 'API en línea', detail: '/actuator/health responde UP.' },
  DOWN: { label: 'API con fallas', detail: '/actuator/health no responde UP.' },
  UNREACHABLE: { label: 'API sin respuesta', detail: 'No hubo respuesta de /actuator/health.' },
};

const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Indicador de salud: consulta /actuator/health cada 15 s y al pulsarlo. */
export function HealthIndicator() {
  const [state, setState] = useState<State>('CHECKING');
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const controller = useRef<AbortController | null>(null);

  const check = useCallback(async () => {
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    try {
      const status = await getHealth(c.signal);
      if (c.signal.aborted) return;
      setState(status);
      setCheckedAt(new Date());
    } catch {
      /* cancelada */
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), POLL_MS);
    const onFocus = () => void check();
    window.addEventListener('focus', onFocus);
    window.addEventListener(HEALTH_RECHECK_EVENT, onFocus);
    return () => {
      window.removeEventListener(HEALTH_RECHECK_EVENT, onFocus);
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      controller.current?.abort();
    };
  }, [check]);

  const copy = COPY[state];
  const Glyph = state === 'UP' ? IconConfirmed : state === 'CHECKING' ? IconPending : IconAlert;
  const when = checkedAt ? `última comprobación a las ${timeFmt.format(checkedAt)}` : 'sin comprobar aún';

  return (
    <>
      <button
        type="button"
        className={`health health--${state.toLowerCase()}`}
        onClick={() => void check()}
        title={`${copy.detail} Pulsa para comprobar de nuevo (${when}).`}
        aria-label={`${copy.label}, ${when}; pulsa para comprobar de nuevo`}
      >
        <Glyph />
        {copy.label}
      </button>
      <span className="visually-hidden" role="status" aria-live="polite">
        {state === 'CHECKING' ? '' : copy.label}
      </span>
    </>
  );
}
