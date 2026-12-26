import { useState } from 'react';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Tag, Modal, Field, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { fmtDate, validEmail } from '../../utils/format.js';

const EMPTY = {
  name: '',
  branch: '',
  city: 'Amman',
  address: '',
  ownerName: '',
  ownerEmail: '',
  ownerPassword: '',
};

const FILTERS = ['all', 'active', 'pending', 'suspended'].map((v) => ({
  value: v,
  label: v[0].toUpperCase() + v.slice(1),
}));

export default function Supermarkets() {
  const notify = useToast();
  const { data, error, loading, reload } = useApi('/admin/supermarkets');

  const [filter, setFilter] = useState('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  async function changeStatus(store, status) {
    try {
      await api('/admin/supermarkets/' + store.id, {
        method: 'PATCH',
        body: { status },
      });
      notify(store.name + ' is now ' + status);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function deleteStore(store) {
    if (!window.confirm('Delete ' + store.name + ' (' + store.branch + ') and all its products?')) {
      return;
    }
    try {
      await api('/admin/supermarkets/' + store.id, { method: 'DELETE' });
      notify('Supermarket deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function createStore(ev) {
    ev.preventDefault();

    const e = {};
    if (form.name.trim().length < 2) e.name = 'Required';
    if (form.branch.trim().length < 2) e.branch = 'Required';
    if (form.ownerName.trim().length < 2) e.ownerName = 'Required';
    if (!validEmail(form.ownerEmail)) e.ownerEmail = 'Enter a valid email';
    if (form.ownerPassword.length < 8) e.ownerPassword = 'At least 8 characters';

    setErrors(e);
    if (Object.keys(e).length) return;

    try {
      await api('/admin/supermarkets', { method: 'POST', body: form });
      notify('Supermarket added');
      setAdding(false);
      setForm(EMPTY);
      reload();
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    }
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const list = (data?.supermarkets || []).filter(
    (s) => filter === 'all' || s.status === filter
  );

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>Supermarkets</h1>
          <p className="muted">Approve new stores, suspend stores that break the rules.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          + Add supermarket
        </button>
      </div>

      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      <ErrorBox error={error} onRetry={reload} />

      {loading ? (
        <Spinner />
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Store</th>
                <th>Manager</th>
                <th className="num">Products</th>
                <th className="num">Plans</th>
                <th>Joined</th>
                <th>Status</th>
                <th className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <span className="muted small block">
                      {s.branch} · {s.city}
                    </span>
                  </td>
                  <td>{s.ownerEmail || '—'}</td>
                  <td className="num">{s.products}</td>
                  <td className="num">{s.plans}</td>
                  <td>{fmtDate(s.createdAt)}</td>
                  <td>
                    <Tag
                      tone={s.status === 'active' ? 'good' : s.status === 'pending' ? 'warn' : 'default'}
                    >
                      {s.status}
                    </Tag>
                  </td>
                  <td className="num nowrap">
                    {s.status !== 'active' && (
                      <button className="link-btn" onClick={() => changeStatus(s, 'active')}>
                        {s.status === 'pending' ? 'Approve' : 'Reactivate'}
                      </button>
                    )}
                    {s.status === 'active' && (
                      <button className="link-btn" onClick={() => changeStatus(s, 'suspended')}>
                        Suspend
                      </button>
                    )}
                    {' · '}
                    <button className="link-btn danger" onClick={() => deleteStore(s)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <Modal title="Add supermarket" onClose={() => setAdding(false)}>
          <form onSubmit={createStore} noValidate>
            <div className="grid-2">
              <Field label="Store name" error={errors.name}>
                <input value={form.name} onChange={(e) => updateField('name', e.target.value)} />
              </Field>
              <Field label="Branch" error={errors.branch}>
                <input value={form.branch} onChange={(e) => updateField('branch', e.target.value)} />
              </Field>
              <Field label="City">
                <input value={form.city} onChange={(e) => updateField('city', e.target.value)} />
              </Field>
              <Field label="Address">
                <input value={form.address} onChange={(e) => updateField('address', e.target.value)} />
              </Field>
              <Field label="Manager name" error={errors.ownerName}>
                <input
                  value={form.ownerName}
                  onChange={(e) => updateField('ownerName', e.target.value)}
                />
              </Field>
              <Field label="Manager email" error={errors.ownerEmail}>
                <input
                  value={form.ownerEmail}
                  onChange={(e) => updateField('ownerEmail', e.target.value)}
                />
              </Field>
            </div>

            <Field
              label="Temporary password"
              error={errors.ownerPassword}
              hint="Share it with the manager; they can change it later"
            >
              <input
                type="password"
                value={form.ownerPassword}
                onChange={(e) => updateField('ownerPassword', e.target.value)}
              />
            </Field>

            <div className="row end">
              <button className="btn btn-primary">Create store</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}