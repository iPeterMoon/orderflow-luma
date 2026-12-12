import type { OrderStatus } from '../lib/api';
import { STATUS_LABEL } from '../lib/format';
import { IconCancelled, IconConfirmed, IconCreated } from './Icons';

const ICONS: Record<OrderStatus, () => React.JSX.Element> = {
  CREATED: IconCreated,
  CONFIRMED: IconConfirmed,
  CANCELLED: IconCancelled,
};

/** Estado como texto con un icono: solo lectura, la API no permite cambiarlo. */
export function StatusLabel({ status }: { status: OrderStatus }) {
  const Glyph = ICONS[status];
  return (
    <span className={`status status--${status.toLowerCase()}`}>
      <Glyph />
      {STATUS_LABEL[status]}
    </span>
  );
}
