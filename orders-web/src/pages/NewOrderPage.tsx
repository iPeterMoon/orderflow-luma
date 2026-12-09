import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, createOrder } from '../lib/api';
import { translateServerMessage } from '../lib/format';
import { IconAlert } from '../components/Icons';

type Field = 'customerId' | 'total';
type Errors = Partial<Record<Field, { text: string; rule: string }>>;

// Mismas reglas que OrderService en orders-api.
function validate(values: { customerId: string; total: string }): Errors {
  const errors: Errors = {};
  if (values.customerId.trim() === '') {
    errors.customerId = { text: 'Escribe el ID del cliente.', rule: 'customerId required' };
  }
  const raw = values.total.trim();
  const n = Number(raw);
  if (raw === '') {
    errors.total = { text: 'Escribe el total de la orden.', rule: 'total must be positive' };
  } else if (!Number.isFinite(n)) {
    errors.total = { text: 'Escribe un número, por ejemplo 1250.50.', rule: 'total must be positive' };
  } else if (n <= 0) {
    errors.total = { text: 'El total debe ser mayor que 0.', rule: 'total must be positive' };
  }
  return errors;
}

type ServerProblem = { kind: 'rejected'; status: number; body: string } | { kind: 'network'; message: string };

export function NewOrderPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ customerId: '', total: '' });
  const [touched, setTouched] = useState<Record<Field, boolean>>({ customerId: false, total: false });
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<ServerProblem | null>(null);
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const customerRef = useRef<HTMLInputElement>(null);
  const totalRef = useRef<HTMLInputElement>(null);
  const problemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Nueva orden — OrderFlow';
  }, []);

  const clientErrors = validate(values);
  const shown: Errors = {
    customerId: serverErrors.customerId ?? (touched.customerId ? clientErrors.customerId : undefined),
    total: serverErrors.total ?? (touched.total ? clientErrors.total : undefined),
  };

  const update = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setServerErrors((e) => ({ ...e, [field]: undefined }));
  };

  const focusField = (field: Field) => (field === 'customerId' ? customerRef : totalRef).current?.focus();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ customerId: true, total: true });
    setProblem(null);
    const errors = validate(values);
    const first = (['customerId', 'total'] as Field[]).find((f) => errors[f]);
    if (first) {
      focusField(first);
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrder({ customerId: values.customerId.trim(), total: Number(values.total.trim()) });
      if (result.ok) {
        navigate('/orders', { state: { created: { id: result.id, body: result.body, status: result.status } } });
        return;
      }
      // 400 del backend: se muestra tal cual y, si se reconoce, junto al campo.
      setProblem({ kind: 'rejected', status: result.status, body: result.body });
      const field: Field | null =
        result.body === 'customerId required' ? 'customerId' : result.body === 'total must be positive' ? 'total' : null;
      if (field) {
        setServerErrors({ [field]: { text: translateServerMessage(result.body) ?? result.body, rule: result.body } });
        focusField(field);
      } else {
        requestAnimationFrame(() => problemRef.current?.focus());
      }
    } catch (err) {
      setProblem({
        kind: 'network',
        message: err instanceof ApiError ? err.message : 'Ocurrió un error inesperado al enviar la orden.',
      });
      requestAnimationFrame(() => problemRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  };

  const describedBy = (field: Field) => `${field}-help${shown[field] ? ` ${field}-error` : ''}`;

  return (
    <div className="page page--narrow">
      <nav className="crumbs" aria-label="Ruta de navegación">
        <ol>
          <li>
            <Link to="/orders">Órdenes</Link>
          </li>
          <li aria-current="page">Nueva orden</li>
        </ol>
      </nav>

      <div className="page__head">
        <div>
          <h1>Nueva orden</h1>
          <p className="page__meta">Se crea con estado «Creada». Ambos campos son obligatorios.</p>
        </div>
      </div>

      {problem && (
        <div className="notice notice--error" role="alert" tabIndex={-1} ref={problemRef}>
          <IconAlert />
          <div className="notice__body">
            {problem.kind === 'rejected' ? (
              <>
                <p>
                  El servidor rechazó la orden.{' '}
                  {translateServerMessage(problem.body) ?? 'Revisa los datos y vuelve a intentarlo.'}
                </p>
                <p className="notice__raw">
                  <span className="visually-hidden">Respuesta del servidor: </span>
                  <code>
                    {problem.status} {problem.body || '(sin cuerpo)'}
                  </code>
                </p>
              </>
            ) : (
              <p>{problem.message} Revisa el indicador de salud y vuelve a intentarlo.</p>
            )}
          </div>
        </div>
      )}

      <form className="form" noValidate onSubmit={onSubmit} aria-describedby="form-note">
        <div className="field">
          <label htmlFor="customerId">
            ID de cliente <span className="field__req">obligatorio</span>
          </label>
          <input
            ref={customerRef}
            id="customerId"
            name="customerId"
            type="text"
            className="input mono"
            autoComplete="off"
            spellCheck={false}
            placeholder="CLIENTE-123"
            aria-required="true"
            aria-invalid={shown.customerId ? 'true' : undefined}
            aria-describedby={describedBy('customerId')}
            value={values.customerId}
            onChange={(e) => update('customerId', e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, customerId: true }))}
          />
          <p id="customerId-help" className="field__help">
            El identificador con el que el cliente aparece en la lista.
          </p>
          <FieldError id="customerId-error" error={shown.customerId} />
        </div>

        <div className="field">
          <label htmlFor="total">
            Total en MXN <span className="field__req">obligatorio</span>
          </label>
          <div className="input-wrap input-wrap--prefix">
            <span className="input-wrap__prefix" aria-hidden="true">
              $
            </span>
            <input
              ref={totalRef}
              id="total"
              name="total"
              type="text"
              inputMode="decimal"
              className="input num"
              autoComplete="off"
              placeholder="1250.50"
              aria-required="true"
              aria-invalid={shown.total ? 'true' : undefined}
              aria-describedby={describedBy('total')}
              value={values.total}
              onChange={(e) => update('total', e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, total: true }))}
            />
          </div>
          <p id="total-help" className="field__help">
            Mayor que 0, con punto decimal.
          </p>
          <FieldError id="total-error" error={shown.total} />
        </div>

        <p id="form-note" className="form__note">
          Las reglas son las mismas que aplica la API; si el servidor rechaza algo, verás su respuesta aquí.
        </p>

        <div className="form__actions">
          <button type="submit" className="key key--primary" disabled={submitting} aria-busy={submitting}>
            {submitting ? 'Creando orden…' : 'Crear orden'}
          </button>
          <Link to="/orders" className="key key--quiet">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: { text: string; rule: string } }) {
  return (
    <p id={id} className="field__error" aria-live="polite">
      {error && (
        <>
          <IconAlert />
          <span>
            {error.text} <span className="field__rule">Regla de la API: <code>{error.rule}</code></span>
          </span>
        </>
      )}
    </p>
  );
}
