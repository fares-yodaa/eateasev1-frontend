import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { jd, pct } from '../utils/format.js';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="EatEase home">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32">
          <path
            d="M9 10h14M9 16h10M9 22h14"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      EatEase
    </Link>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  const wrapClass = error ? 'field has-error' : 'field';

  return (
    <div className={wrapClass}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {error && <p className="field-error">{error}</p>}
      {!error && hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function Chips({ options, value, onChange, multiple = false, ariaLabel }) {
  const selected = multiple ? value : [value];
  const items = options.map((opt) =>
    typeof opt === 'object' ? opt : { value: opt, label: opt }
  );

  const toggle = (v) => {
    if (!multiple) {
      onChange(v);
      return;
    }
    if (selected.includes(v)) {
      onChange(selected.filter((x) => x !== v));
    } else {
      onChange([...selected, v]);
    }
  };

  return (
    <div className="chips" role="group" aria-label={ariaLabel}>
      {items.map((item) => {
        const on = selected.includes(item.value);
        return (
          <button
            type="button"
            key={String(item.value)}
            className={on ? 'chip chip-on' : 'chip'}
            aria-pressed={on}
            onClick={() => toggle(item.value)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  const msg = error.message || String(error);

  return (
    <div className="alert alert-error" role="alert">
      <span>{msg}</span>
      {onRetry && (
        <button className="btn btn-ghost btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        ∅
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const modalClass = wide ? 'modal modal-wide' : 'modal';

  return (
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={modalClass}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Metric({ label, value, sub }) {
  return (
    <div className="metric card">
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      {sub && <span className="metric-sub">{sub}</span>}
    </div>
  );
}

export function BudgetBar({ total, budget }) {
  const over = total > budget;
  const width = pct(total, budget) + '%';

  return (
    <div
      className="budget-bar"
      aria-label={'Spent ' + jd(total) + ' of ' + jd(budget)}
    >
      <div
        className={over ? 'budget-fill over' : 'budget-fill'}
        style={{ width }}
      />
    </div>
  );
}

export function Tag({ children, tone = 'default' }) {
  return <span className={'tag tag-' + tone}>{children}</span>;
}

export function BarChart({ data, labelKey, valueKey, height = 180 }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const usable = height - 48;

  return (
    <div className="bar-chart" style={{ height }} role="img" aria-label="Bar chart">
      {data.map((d) => {
        const val = d[valueKey];
        const barHeight = (val / max) * usable;
        return (
          <div className="bar-col" key={d[labelKey]}>
            <span className="bar-val">{val}</span>
            <div className="bar" style={{ height: barHeight + 'px' }} />
            <span className="bar-label">{d[labelKey]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function HBars({ data, labelKey, valueKey, format = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));

  return (
    <ul className="hbars">
      {data.map((d) => {
        const val = d[valueKey];
        const width = (val / max) * 100 + '%';
        return (
          <li key={d[labelKey]}>
            <span className="hbar-label">{d[labelKey]}</span>
            <span className="hbar-track">
              <span className="hbar-fill" style={{ width }} />
            </span>
            <span className="hbar-val">{format(val)}</span>
          </li>
        );
      })}
    </ul>
  );
}