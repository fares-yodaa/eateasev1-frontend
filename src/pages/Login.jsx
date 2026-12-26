import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { Field } from '../components/ui.jsx';
import { validEmail } from '../utils/format.js';

const DEMO_ACCOUNTS = [
  { label: 'Shopper', email: 'lina@example.com' },
  { label: 'Supermarket', email: 'manager@carrefour.jo' },
  { label: 'Admin', email: 'admin@eatease.jo' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();

    const errs = {};
    if (!validEmail(email)) errs.email = 'Enter a valid email';
    if (!password) errs.password = 'Password is required';

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    setServerError('');

    try {
      const user = await login(email, password);
      const nextPage = location.state?.from || homeFor(user.role);
      navigate(nextPage, { replace: true });
    } catch (err) {
      setServerError(err.message);
      setErrors(err.fieldErrors ? err.fieldErrors() : {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth container">
      <div className="card auth-card">
        <div className="tabs">
          <span className="tab tab-on">Sign in</span>
          <Link className="tab" to="/register">
            Create account
          </Link>
        </div>

        <h1>Welcome back</h1>
        <p className="muted">Sign in to see your plans and shopping lists.</p>

        {serverError && (
          <div className="alert alert-error" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={submit} noValidate>
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Field label="Password" htmlFor="password" error={errors.password}>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <details className="demo">
          <summary>Demo accounts</summary>
          <p className="small muted">
            Password for all: <code>Password123!</code>
          </p>
          <div className="chips">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                type="button"
                className="chip"
                key={account.email}
                onClick={() => {
                  setEmail(account.email);
                  setPassword('Password123!');
                }}
              >
                {account.label}
              </button>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}