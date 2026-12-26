import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Field, Spinner, ErrorBox, Tag } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import StoreBanner from './StoreBanner.jsx';

export default function StoreProfile() {
  const { refresh } = useAuth();
  const notify = useToast();

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api('/my-store');
      setForm({
        ...res.store,
        address: res.store.address || '',
        phone: res.store.phone || '',
      });
      setLoadError(null);
    } catch (err) {
      setLoadError(err);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loadError) {
    return (
      <div className="container page-pad">
        <ErrorBox error={loadError} onRetry={load} />
      </div>
    );
  }

  if (!form) return <Spinner />;

  function updateField(key) {
    return (e) => setForm({ ...form, [key]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();

    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Store name is required';
    if (form.branch.trim().length < 2) errs.branch = 'Branch is required';

    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await api('/my-store', {
        method: 'PUT',
        body: {
          name: form.name,
          branch: form.branch,
          city: form.city,
          address: form.address,
          phone: form.phone,
        },
      });
      await refresh();
      notify('Store profile saved');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    }
  }

  return (
    <div className="container narrow page-pad">
      <StoreBanner />

      <form className="card form-card" onSubmit={save} noValidate>
        <div className="row between">
          <h1>Store profile</h1>
          <Tag tone={form.status === 'active' ? 'good' : 'warn'}>{form.status}</Tag>
        </div>

        <div className="grid-2">
          <Field label="Store name" htmlFor="n" error={errors.name}>
            <input id="n" value={form.name} onChange={updateField('name')} />
          </Field>

          <Field label="Branch" htmlFor="b" error={errors.branch}>
            <input id="b" value={form.branch} onChange={updateField('branch')} />
          </Field>

          <Field label="City" htmlFor="c">
            <input id="c" value={form.city} onChange={updateField('city')} />
          </Field>

          <Field label="Phone" htmlFor="p">
            <input id="p" value={form.phone} onChange={updateField('phone')} />
          </Field>
        </div>

        <Field label="Address" htmlFor="a">
          <input id="a" value={form.address} onChange={updateField('address')} />
        </Field>

        <div className="row end">
          <button className="btn btn-primary">Save changes</button>
        </div>
      </form>
    </div>
  );
}