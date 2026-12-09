import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { listOrders, type Order, type OrderStatus } from '../lib/api';
import { formatTotal, isOrderStatus, STATUS_LABEL, STATUSES } from '../lib/format';
import { useResource } from '../lib/useResource';
import { StatusLabel } from '../components/StatusLabel';
import { EmptyState, ErrorState } from '../components/States';
import { IconAlert, IconClose, IconConfirmed, IconRefresh, IconSearch } from '../components/Icons';

interface CreatedState {
  created?: { id: number | null; body: string; status: number };
}

const SKELETON_ROWS = 6;

export function OrdersListPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { resource, retry, stale } = useResource(listOrders, []);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // El campo de búsqueda tiene estado propio; la URL se sincroniza con un pequeño retraso.
  const [query, setQuery] = useState(params.get('q') ?? '');
  const urlQuery = params.get('q') ?? '';
  useEffect(() => {
    if (query === urlQuery) return;
    const t = window.setTimeout(() => setParam('q', query || null), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const statusParam = params.get('estado');
  const status: OrderStatus | null = isOrderStatus(statusParam) ? statusParam : null;

  const created = (location.state as CreatedState | null)?.created ?? null;
  const [notice, setNotice] = useState(created);
  const noticeRef = useRef<HTMLDivElement>(null);

  // El aviso vive en estado local; se limpia history.state para que no reaparezca al recargar.
  useEffect(() => {
    if (!created) return;
    setNotice(created);
    navigate({ search: location.search }, { replace: true, state: null });
  }, [created, location.search, navigate]);

  useEffect(() => {
    // Después del foco de ruta del Shell: el aviso de éxito lo toma.
    if (notice) requestAnimationFrame(() => noticeRef.current?.focus());
  }, [notice]);

  useEffect(() => {
    document.title = 'Órdenes — OrderFlow';
  }, []);

  const dismissNotice = () => {
    setNotice(null);
    headingRef.current?.focus();
  };

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const orders = resource.state === 'success' ? resource.data : stale;
  const refreshFailed = resource.state === 'error' && stale !== null;

  const sorted = useMemo(() => (orders ? [...orders].sort((a, b) => b.id - a.id) : []), [orders]);

  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = { CREATED: 0, CONFIRMED: 0, CANCELLED: 0 };
    for (const o of sorted) c[o.status] += 1;
    return c;
  }, [sorted]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter(
      (o) => (!status || o.status === status) && (!q || o.customerId.toLowerCase().includes(q)),
    );
  }, [sorted, query, status]);

  const filtering = Boolean(query.trim() || status);
  const clearFilters = () => {
    setQuery('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 ref={headingRef} tabIndex={-1}>
            Órdenes
          </h1>
          <p className="page__meta" aria-live="polite">
            {orders
              ? sorted.length === 0
                ? 'Sin órdenes en memoria'
                : filtering
                ? `Mostrando ${visible.length} de ${sorted.length} ${sorted.length === 1 ? 'orden' : 'órdenes'}`
                : `${sorted.length} ${sorted.length === 1 ? 'orden' : 'órdenes'} en memoria, la más reciente primero`
              : resource.state === 'loading'
                ? 'Cargando órdenes…'
                : 'Sin datos'}
          </p>
        </div>
        <div className="page__actions">
          <button
            type="button"
            className="key key--quiet"
            onClick={retry}
            aria-busy={resource.state === 'loading'}
            disabled={resource.state === 'loading'}
          >
            <IconRefresh />
            Actualizar
          </button>
          <Link to="/orders/new" className="key key--primary">
            Nueva orden
          </Link>
        </div>
      </div>

      {notice && (
        <div className="notice notice--success" role="status" tabIndex={-1} ref={noticeRef}>
          <IconConfirmed />
          <div className="notice__body">
            <p>
              {notice.id !== null ? (
                <>
                  Orden <Link to={`/orders/${notice.id}`}>#{notice.id}</Link> creada. Aparece resaltada en la tabla.
                </>
              ) : (
                'Orden creada.'
              )}
            </p>
            <p className="notice__raw">
              <span className="visually-hidden">Respuesta del servidor: </span>
              <code>
                {notice.status} {notice.body}
              </code>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={dismissNotice}>
            <IconClose />
            <span className="visually-hidden">Cerrar aviso</span>
          </button>
        </div>
      )}

      <div className="toolbar" role="search" aria-label="Filtrar órdenes">
        <div className="field field--search">
          <label htmlFor="q">Buscar por cliente</label>
          <div className="input-wrap">
            <IconSearch />
            <input
              id="q"
              name="q"
              type="search"
              className="input"
              autoComplete="off"
              spellCheck={false}
              placeholder="CLIENTE-123"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <fieldset className="tray">
          <legend>Estado</legend>
          <div className="tray__keys">
            <label className="tray__key">
              <input type="radio" name="estado" checked={!status} onChange={() => setParam('estado', null)} />
              <span>
                Todas <span className="num tray__count">{orders ? sorted.length : ''}</span>
              </span>
            </label>
            {STATUSES.map((s) => (
              <label className="tray__key" key={s}>
                <input type="radio" name="estado" checked={status === s} onChange={() => setParam('estado', s)} />
                <span>
                  {STATUS_LABEL[s]} <span className="num tray__count">{orders ? counts[s] : ''}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {resource.state === 'loading' && !orders && <OrdersSkeleton />}

      {refreshFailed && (
        <div className="notice notice--error" role="alert">
          <IconAlert />
          <div className="notice__body">
            <p>
              No se pudo actualizar la lista. {resource.error.message} Se muestran los últimos datos cargados.
            </p>
          </div>
        </div>
      )}

      {resource.state === 'error' && !orders && (
        <ErrorState title="No se pudo cargar la lista de órdenes" error={resource.error} onRetry={retry} />
      )}

      {orders && sorted.length === 0 && (
        <EmptyState
          title="Aún no hay órdenes"
          actions={
            <Link to="/orders/new" className="key">
              Registrar la primera orden
            </Link>
          }
        >
          <p>Las órdenes que registres aparecen aquí. La API las guarda en memoria: al reiniciarla, la lista queda vacía.</p>
        </EmptyState>
      )}

      {orders && sorted.length > 0 && visible.length === 0 && (
        <EmptyState
          title="Ninguna orden coincide con los filtros"
          actions={
            <button type="button" className="key" onClick={clearFilters}>
              Limpiar filtros
            </button>
          }
        >
          <p>
            {query.trim() ? <>No hay órdenes de clientes que contengan «{query.trim()}»</> : 'No hay órdenes'}
            {status ? <> con estado {STATUS_LABEL[status].toLowerCase()}</> : null}.
          </p>
        </EmptyState>
      )}

      {visible.length > 0 && <OrdersTable orders={visible} highlightId={notice?.id ?? null} />}
    </div>
  );
}

function OrdersTable({ orders, highlightId }: { orders: Order[]; highlightId: number | null }) {
  return (
    <table className="ledger">
      <caption className="visually-hidden">Órdenes</caption>
      <thead>
        <tr>
          <th scope="col">Orden</th>
          <th scope="col">Cliente</th>
          <th scope="col" className="ledger__num">
            Total
          </th>
          <th scope="col">Estado</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id} className={o.id === highlightId ? 'is-new' : undefined}>
            <th scope="row" data-label="Orden">
              <Link to={`/orders/${o.id}`} className="ledger__id">
                #{o.id}
              </Link>
            </th>
            <td data-label="Cliente" className="mono ledger__customer">
              {o.customerId}
            </td>
            <td data-label="Total" className="num ledger__num">
              {formatTotal(o.total)}
            </td>
            <td data-label="Estado">
              <StatusLabel status={o.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OrdersSkeleton() {
  return (
    <div className="skeleton-table" aria-hidden="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <div className="skeleton-row" key={i}>
          <span className="skeleton" style={{ width: '4.5rem' }} />
          <span className="skeleton" style={{ width: `${40 + ((i * 17) % 30)}%` }} />
          <span className="skeleton" style={{ width: '6rem' }} />
          <span className="skeleton" style={{ width: '5.5rem' }} />
        </div>
      ))}
    </div>
  );
}
