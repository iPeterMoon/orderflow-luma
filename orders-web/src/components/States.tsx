import type { ReactNode } from 'react';
import { IconAlert } from './Icons';

/** Estado de error de una región con datos: qué falló y qué hacer. */
export function ErrorState({
  title,
  error,
  onRetry,
  children,
}: {
  title: string;
  error: Error;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="state state--error" role="alert">
      <div className="state__head">
        <IconAlert />
        <h2>{title}</h2>
      </div>
      <p>
        {error.message} Revisa que la API esté corriendo en el puerto 8080 y que el indicador de salud diga
        «API en línea».
      </p>
      <div className="state__actions">
        {onRetry && (
          <button type="button" className="key" onClick={onRetry}>
            Reintentar
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  actions,
  level = 2,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="state state--empty">
      <Heading className="state__title">{title}</Heading>
      {children}
      {actions && <div className="state__actions">{actions}</div>}
    </div>
  );
}
