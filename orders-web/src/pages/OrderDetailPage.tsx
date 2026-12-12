import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrder } from '../lib/api';
import { formatTotal } from '../lib/format';
import { useResource } from '../lib/useResource';
import { StatusLabel } from '../components/StatusLabel';
import { EmptyState, ErrorState } from '../components/States';

export function OrderDetailPage() {
  const { id: rawId = '' } = useParams();
  // La API solo acepta ids numéricos; cualquier otra cosa no puede existir.
  const id = /^\d{1,18}$/.test(rawId) ? Number(rawId) : null;

  const { resource, retry } = useResource(
    (signal) => (id === null ? Promise.resolve(null) : getOrder(id, signal)),
    [id],
  );

  const order = resource.state === 'success' ? resource.data : undefined;
  const contentRef = useRef<HTMLDivElement>(null);

  // El h1 de carga se reemplaza al terminar: si el foco estaba en él (o se perdió), pasa al h1 nuevo.
  useEffect(() => {
    if (resource.state === 'loading') return;
    // Solo tras una navegación interna: en la carga inicial el foco no se mueve.
    if (document.getElementById('main')?.dataset.routeFocus !== 'true') return;
    const active = document.activeElement;
    if (active && active !== document.body && document.contains(active)) return;
    const h1 = contentRef.current?.querySelector('h1');
    if (!h1) return;
    h1.setAttribute('tabindex', '-1');
    h1.focus();
  }, [resource.state]);

  useEffect(() => {
    document.title =
      order === null ? 'Orden no encontrada — OrderFlow' : `Orden #${order?.id ?? rawId} — OrderFlow`;
  }, [order, rawId]);

  return (
    <div className="page page--narrow" ref={contentRef}>
      <nav className="crumbs" aria-label="Ruta de navegación">
        <ol>
          <li>
            <Link to="/orders">Órdenes</Link>
          </li>
          <li aria-current="page">
            <span className="mono">#{rawId}</span>
          </li>
        </ol>
      </nav>

      {resource.state === 'loading' && (
        <div aria-busy="true">
          <h1 className="visually-hidden">Cargando orden #{rawId}</h1>
          <div className="detail-skeleton" aria-hidden="true">
            <span className="skeleton" style={{ width: '12rem', height: '2rem' }} />
            <span className="skeleton" style={{ width: '9rem', height: '3rem' }} />
            <span className="skeleton" style={{ width: '70%' }} />
            <span className="skeleton" style={{ width: '50%' }} />
          </div>
        </div>
      )}

      {resource.state === 'error' && (
        <>
          <h1>Orden #{rawId}</h1>
          <ErrorState title="No se pudo cargar la orden" error={resource.error} onRetry={retry}>
            <Link to="/orders" className="key key--quiet">
              Volver a órdenes
            </Link>
          </ErrorState>
        </>
      )}

      {order === null && (
        <EmptyState
          level={1}
          title="Orden no encontrada"
          actions={
            <>
              <Link to="/orders" className="key">
                Volver a órdenes
              </Link>
              <Link to="/orders/new" className="key key--quiet">
                Registrar una orden
              </Link>
            </>
          }
        >
          <p>
            {id === null ? (
              <>
                «<span className="mono">{rawId}</span>» no es un número de orden válido.
              </>
            ) : (
              <>
                La API respondió <code>404</code> para la orden <span className="mono">#{id}</span>. Puede que no exista
                o que la API se haya reiniciado: los datos viven en memoria.
              </>
            )}
          </p>
        </EmptyState>
      )}

      {order && (
        <article className="detail" aria-labelledby="detail-title">
          <header className="detail__head">
            <h1 id="detail-title">
              Orden #{order.id}
            </h1>
          </header>

          <p className="detail__total">
            <span className="detail__total-label">Total</span>
            <span className="figure">{formatTotal(order.total)}</span>
          </p>

          <dl className="facts">
            <div>
              <dt>Cliente</dt>
              <dd className="mono">{order.customerId}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <StatusLabel status={order.status} />
                <p className="facts__note">Solo lectura: la API no permite cambiar el estado.</p>
              </dd>
            </div>
            <div>
              <dt>ID</dt>
              <dd className="mono">{order.id}</dd>
            </div>
          </dl>

          <section className="raw" aria-labelledby="raw-title">
            <h2 id="raw-title" className="raw__title">
              Respuesta de <code>GET /api/orders/{order.id}</code>
            </h2>
            <pre className="raw__body" tabIndex={0}>
              <code>{JSON.stringify(order, null, 2)}</code>
            </pre>
          </section>
        </article>
      )}
    </div>
  );
}
