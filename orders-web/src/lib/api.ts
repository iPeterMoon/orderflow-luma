// Cliente de la API de OrderFlow. Contrato en CLAUDE.md: no hay más endpoints.

export type OrderStatus = 'CREATED' | 'CONFIRMED' | 'CANCELLED';

export interface Order {
  id: number;
  customerId: string;
  total: number;
  status: OrderStatus;
}

export interface CreateOrderInput {
  customerId: string;
  total: number;
}

/** Fallo de red o respuesta inesperada del servidor. */
export class ApiError extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(path, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('No hubo respuesta de la API.', null);
  }
}

async function readJson<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError('La API respondió con un formato inesperado.', res.status);
  }
}

export async function listOrders(signal?: AbortSignal): Promise<Order[]> {
  const res = await request('/api/orders', { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new ApiError(`La API respondió ${res.status} al pedir la lista.`, res.status);
  return readJson<Order[]>(res);
}

/** Devuelve `null` cuando la API responde 404. */
export async function getOrder(id: number, signal?: AbortSignal): Promise<Order | null> {
  const res = await request(`/api/orders/${id}`, { signal, headers: { Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(`La API respondió ${res.status} al pedir la orden.`, res.status);
  return readJson<Order>(res);
}

export type CreateOrderResult =
  | { ok: true; status: number; body: string; id: number | null }
  | { ok: false; status: number; body: string };

/**
 * POST /api/orders responde texto plano, no JSON:
 * 201 `Order[id=1001, customerId=..., total=..., status=CREATED]`
 * 400 `customerId required` | `total must be positive`
 */
export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const res = await request('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const body = (await res.text()).trim();
  if (res.status === 201 || res.ok) {
    const match = /id=(\d+)/.exec(body);
    return { ok: true, status: res.status, body, id: match ? Number(match[1]) : null };
  }
  return { ok: false, status: res.status, body };
}

export type HealthStatus = 'UP' | 'DOWN' | 'UNREACHABLE';

export async function getHealth(signal?: AbortSignal): Promise<HealthStatus> {
  let res: Response;
  try {
    res = await request('/actuator/health', { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (err instanceof ApiError) return 'UNREACHABLE';
    throw err;
  }
  if (!res.ok && res.status !== 503) return 'UNREACHABLE';
  try {
    const data = (await res.json()) as { status?: string };
    return data.status === 'UP' ? 'UP' : 'DOWN';
  } catch {
    return 'UNREACHABLE';
  }
}
