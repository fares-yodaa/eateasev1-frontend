import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, tokenStore } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Field, Chips, Spinner, ErrorBox } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { validatePassword } from '../../utils/format.js';

const SECTIONS = [
  { key: 'household', label: 'Household & diet' },
  { key: 'store', label: 'Supermarket & budget' },
  { key: 'account', label: 'Account details' },
  { key: 'security', label: 'Password & security' },
];

const ALLERGIES = [
  { value: 'gluten', label: 'Gluten' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'egg', label: 'Eggs' },
  { value: 'nuts', label: 'Nuts' },
  { value: 'sesame', label: 'Sesame' },
  { value: 'fish', label: 'Fish' },
];

const DEFAULT_PREFS = {
  householdSize: 2,
  budget: 30,
  periodDays: 7,
  mealsPerDay: 2,
  diet: 'none',
  allergies: [],
  disliked: [],
  maxPrepMinutes: 90,
  cuisines: [],
  leftovers: true,
  supermarketId: null,
};

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();

  const [section, setSection] = useState('household');
  const [prefs, setPrefs] = useState(null);
  const [stores, setStores] = useState([]);
  const [account, setAccount] = useState({
    fullName: user.fullName,
    phone: user.phone || '',
    city: user.city || 'Amman',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dislike, setDislike] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [prefRes, storeRes] = await Promise.all([api('/preferences'), api('/supermarkets')]);
        setPrefs(prefRes.preferences || DEFAULT_PREFS);
        setStores(storeRes.supermarkets);
      } catch (err) {
        setError(err);
      }
    }

    load();
  }, []);

  function updatePref(key, value) {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  }

  async function savePrefs() {
    const e = {};
    if (!(Number(prefs.budget) > 0)) e.budget = 'Budget must be more than 0';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const body = {
        ...prefs,
        budget: Number(prefs.budget),
        supermarketId: prefs.supermarketId ? Number(prefs.supermarketId) : null,
      };
      const res = await api('/preferences', { method: 'PUT', body });
      setPrefs(res.preferences);
      notify('Preferences saved');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function saveAccount() {
    const e = {};
    if (account.fullName.trim().length < 2) e.fullName = 'Enter your full name';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api('/auth/me', { method: 'PUT', body: account });
      setUser(res.user);
      notify('Account updated');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function savePassword() {
    const e = {};
    const bad = validatePassword(pw.newPassword);
    if (!pw.currentPassword) e.currentPassword = 'Enter your current password';
    if (bad) e.newPassword = bad;
    if (pw.confirm !== pw.newPassword) e.confirm = 'Passwords do not match';

    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const res = await api('/auth/password', {
        method: 'PUT',
        body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword },
      });
      tokenStore.set(res.token);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      notify('Password changed. Other devices are signed out');
    } catch (err) {
      setErrors({ currentPassword: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    if (!window.confirm('Delete your account and all your plans? This cannot be undone.')) return;

    try {
      await api('/auth/me', { method: 'DELETE' });
      logout();
      navigate('/');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function addDislike() {
    const value = dislike.trim();
    if (value.length >= 2) {
      setPrefs((prev) => ({
        ...prev,
        disliked: [...new Set([...prev.disliked, value])],
      }));
    }
    setDislike('');
  }

  function removeDislike(value) {
    setPrefs((prev) => ({
      ...prev,
      disliked: prev.disliked.filter((item) => item !== value),
    }));
  }

  if (error) {
    return (
      <div className="container page-pad">
        <ErrorBox error={error} />
      </div>
    );
  }

  if (!prefs) return <Spinner />;

  const initials = user.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');

  return (
    <div className="container page-pad">
      <div className="profile-head card">
        <div className="avatar">{initials}</div>
        <div>
          <h1>{user.fullName}</h1>
          <p className="muted">
            {user.email} · {user.city} · Shopper
          </p>
        </div>
      </div>

      <div className="settings">
        <nav className="settings-nav card" aria-label="Settings">
          {SECTIONS.map((item) => (
            <button
              key={item.key}
              className={section === item.key ? 'on' : ''}
              onClick={() => {
                setSection(item.key);
                setErrors({});
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <section className="card settings-main">
          {section === 'household' && (
            <>
              <h2>Household & diet</h2>

              <Field label="Household size">
                <div className="stepper-input">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      updatePref('householdSize', Math.max(1, prefs.householdSize - 1))
                    }
                    aria-label="Fewer people"
                  >
                    −
                  </button>
                  <strong>{prefs.householdSize}</strong>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      updatePref('householdSize', Math.min(12, prefs.householdSize + 1))
                    }
                    aria-label="More people"
                  >
                    +
                  </button>
                </div>
              </Field>

              <Field label="Allergies">
                <Chips
                  multiple
                  options={ALLERGIES}
                  value={prefs.allergies}
                  onChange={(v) => updatePref('allergies', v)}
                />
              </Field>

              <Field label="Diet">
                <Chips
                  options={[
                    { value: 'none', label: 'Anything (halal)' },
                    { value: 'pescatarian', label: 'Pescatarian' },
                    { value: 'vegetarian', label: 'Vegetarian' },
                    { value: 'vegan', label: 'Vegan' },
                  ]}
                  value={prefs.diet}
                  onChange={(v) => updatePref('diet', v)}
                />
              </Field>

              <Field label="Disliked ingredients">
                <div className="row gap">
                  <input
                    value={dislike}
                    onChange={(e) => setDislike(e.target.value)}
                    placeholder="e.g. okra"
                    aria-label="Disliked ingredient"
                  />
                  <button className="btn btn-ghost" onClick={addDislike}>
                    Add
                  </button>
                </div>
                <div className="chips">
                  {prefs.disliked.map((item) => (
                    <button
                      key={item}
                      className="chip chip-on"
                      onClick={() => removeDislike(item)}
                    >
                      {item} ✕
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Leftovers">
                <Chips
                  options={[
                    { value: true, label: 'Cook once, eat twice' },
                    { value: false, label: 'Fresh every meal' },
                  ]}
                  value={prefs.leftovers}
                  onChange={(v) => updatePref('leftovers', v)}
                />
              </Field>

              <div className="row end gap">
                <button className="btn btn-primary" onClick={savePrefs} disabled={saving}>
                  Save changes
                </button>
              </div>
            </>
          )}

          {section === 'store' && (
            <>
              <h2>Supermarket & budget</h2>

              <div className="grid-2">
                <Field label="Preferred supermarket" htmlFor="pstore">
                  <select
                    id="pstore"
                    value={prefs.supermarketId || ''}
                    onChange={(e) => updatePref('supermarketId', e.target.value)}
                  >
                    <option value="">No preference</option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name} · {store.branch}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Default budget (JOD)" htmlFor="pbudget" error={errors.budget}>
                  <input
                    id="pbudget"
                    type="number"
                    min="1"
                    value={prefs.budget}
                    onChange={(e) => updatePref('budget', e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Default plan length">
                <Chips
                  options={[
                    { value: 3, label: '3 days' },
                    { value: 5, label: '5 days' },
                    { value: 7, label: '1 week' },
                    { value: 14, label: '2 weeks' },
                  ]}
                  value={prefs.periodDays}
                  onChange={(v) => updatePref('periodDays', v)}
                />
              </Field>

              <Field label="Meals per day">
                <Chips
                  options={[
                    { value: 1, label: 'Dinner' },
                    { value: 2, label: 'Lunch + dinner' },
                    { value: 3, label: 'All 3' },
                  ]}
                  value={prefs.mealsPerDay}
                  onChange={(v) => updatePref('mealsPerDay', v)}
                />
              </Field>

              <div className="row end">
                <button className="btn btn-primary" onClick={savePrefs} disabled={saving}>
                  Save changes
                </button>
              </div>
            </>
          )}

          {section === 'account' && (
            <>
              <h2>Account details</h2>

              <div className="grid-2">
                <Field label="Full name" htmlFor="fn" error={errors.fullName}>
                  <input
                    id="fn"
                    value={account.fullName}
                    onChange={(e) => setAccount({ ...account, fullName: e.target.value })}
                  />
                </Field>

                <Field label="Email" htmlFor="em" hint="Contact support to change your email">
                  <input id="em" value={user.email} disabled />
                </Field>

                <Field label="Phone (optional)" htmlFor="ph">
                  <input
                    id="ph"
                    value={account.phone}
                    placeholder="+962 7X XXX XXXX"
                    onChange={(e) => setAccount({ ...account, phone: e.target.value })}
                  />
                </Field>

                <Field label="City" htmlFor="ct">
                  <input
                    id="ct"
                    value={account.city}
                    onChange={(e) => setAccount({ ...account, city: e.target.value })}
                  />
                </Field>
              </div>

              <div className="row between">
                <button className="btn btn-danger-ghost" onClick={deleteAccount}>
                  Delete account
                </button>
                <button className="btn btn-primary" onClick={saveAccount} disabled={saving}>
                  Save changes
                </button>
              </div>
            </>
          )}

          {section === 'security' && (
            <>
              <h2>Password & security</h2>

              <Field label="Current password" htmlFor="cp" error={errors.currentPassword}>
                <input
                  id="cp"
                  type="password"
                  value={pw.currentPassword}
                  onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                />
              </Field>

              <div className="grid-2">
                <Field
                  label="New password"
                  htmlFor="np"
                  error={errors.newPassword}
                  hint="8+ characters with a letter and a number"
                >
                  <input
                    id="np"
                    type="password"
                    value={pw.newPassword}
                    onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                  />
                </Field>

                <Field label="Confirm new password" htmlFor="cf" error={errors.confirm}>
                  <input
                    id="cf"
                    type="password"
                    value={pw.confirm}
                    onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                  />
                </Field>
              </div>

              <div className="row end">
                <button className="btn btn-primary" onClick={savePassword} disabled={saving}>
                  Update password
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}