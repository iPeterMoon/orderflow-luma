import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EmptyState } from '../components/States';

export function NotFoundPage() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = 'Página no encontrada — OrderFlow';
  }, []);
  return (
    <div className="page page--narrow">
      <EmptyState
        level={1}
        title="Esta página no existe"
        actions={
          <Link to="/orders" className="key">
            Ir a órdenes
          </Link>
        }
      >
        <p>
          No hay nada en <code>{pathname}</code>. OrderFlow tiene la lista de órdenes, el detalle de cada una y el
          formulario de nueva orden.
        </p>
      </EmptyState>
    </div>
  );
}
