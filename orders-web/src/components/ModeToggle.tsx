import { useEffect, useState } from 'react';
import { IconMoon, IconSun } from './Icons';

const KEY = 'orders-web:mode';
type Mode = 'light' | 'dark';

function initialMode(): Mode {
  const set = document.documentElement.dataset.mode;
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Alterna modo claro/oscuro. Sin elección guardada, sigue al sistema. */
export function ModeToggle() {
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      // Con una elección guardada, el sistema ya no manda.
      if (document.documentElement.dataset.mode) return;
      setMode(mq.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = () => {
    const next: Mode = mode === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.mode = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* almacenamiento no disponible */
    }
    setMode(next);
  };

  return (
    <button type="button" className="icon-btn" aria-pressed={mode === 'dark'} onClick={toggle}>
      {mode === 'dark' ? <IconMoon /> : <IconSun />}
      <span className="visually-hidden">Modo oscuro</span>
    </button>
  );
}
