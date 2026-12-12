import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { HealthIndicator } from './HealthIndicator';
import { ModeToggle } from './ModeToggle';

export function Shell() {
  const { pathname } = useLocation();
  const onNew = pathname === '/orders/new';
  // El detalle pertenece a la sección de órdenes.
  const onList = !onNew && pathname.startsWith('/orders');
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // Al navegar dentro de la app (no en la carga inicial), el foco va al título de la nueva pantalla.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const main = mainRef.current;
    if (!main) return;
    main.dataset.routeFocus = 'true';
    const h1 = main.querySelector('h1');
    const target = (h1 as HTMLElement | null) ?? main;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: false });
  }, [pathname]);
  return (
    <>
      <a className="skip-link" href="#main">
        Saltar al contenido
      </a>
      <header className="topbar">
        <div className="container topbar__inner">
          <Link to="/orders" className="wordmark" aria-label="OrderFlow, ir a órdenes">
            <span aria-hidden="true">OrderFlow</span>
          </Link>
          <nav className="topnav" aria-label="Principal">
            <Link to="/orders" className="topnav__link" aria-current={onList ? 'page' : undefined}>
              Órdenes
            </Link>
            <Link to="/orders/new" className="topnav__link" aria-current={onNew ? 'page' : undefined}>
              Nueva orden
            </Link>
          </nav>
          <div className="topbar__tools">
            <HealthIndicator />
            <ModeToggle />
          </div>
        </div>
      </header>
      <main id="main" className="container main" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>
    </>
  );
}
