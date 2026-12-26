import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Field, Chips, Spinner, ErrorBox } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd } from '../../utils/format.js';

const DEFAULTS = {
  budget: 35,
  periodDays: 7,
  supermarketId: '',
  householdSize: 4,
  allergies: [],
  diet: 'none',
  maxPrepMinutes: 90,
  mealsPerDay: 2,
  cuisines: [],
  disliked: [],
  leftovers: true,
};

const ALLERGIES = [
  { value: 'gluten', label: 'Gluten' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'egg', label: 'Eggs' },
  { value: 'nuts', label: 'Nuts' },
  { value: 'sesame', label: 'Sesame' },
  { value: 'fish', label: 'Fish' },
];

const STEPS = ['Budget', 'Household', 'Your plan'];

export default function NewPlan() {
  const navigate = useNavigate();
  const notify = useToast();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(DEFAULTS);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [generating, setGenerating] = useState(false);
  const [tooLow, setTooLow] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [dislikeInput, setDislikeInput] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [storeRes, prefRes] = await Promise.all([api('/supermarkets'), api('/preferences')]);
        setStores(storeRes.supermarkets);

        const prefs = prefRes.preferences || {};
        const next = { ...DEFAULTS };

        for (const [key, value] of Object.entries(prefs)) {
          if (value !== null) next[key] = value;
        }

        next.supermarketId = prefs.supermarketId || (storeRes.supermarkets[0] && storeRes.supermarkets[0].id) || '';
        setForm(next);
      } catch (err) {
        setLoadError(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validateStep() {
    const e = {};

    if (step === 0) {
      const budget = Number(form.budget);
      if (!budget || budget <= 0) e.budget = 'Enter a budget above 0';
      else if (budget > 10000) e.budget = 'That budget is too large';
      if (!form.supermarketId) e.supermarketId = 'Choose a supermarket';
    }

    if (step === 1 && !(form.householdSize >= 1 && form.householdSize <= 12)) {
      e.householdSize = 'Household size must be 1 to 12';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function goNext() {
    if (validateStep()) setStep(step + 1);
  }

  async function generate(override = {}) {
    const body = {
      ...form,
      ...override,
      budget: Number(override.budget ?? form.budget),
      supermarketId: Number(form.supermarketId),
    };

    setGenerating(true);
    setTooLow(null);
    setServerError(null);
    setStep(2);

    try {
      const res = await api('/plans', { method: 'POST', body });
      const plan = res.plan;
      notify('Plan ready: ' + jd(plan.total) + ' of ' + jd(plan.budget));
      navigate('/plans/' + plan.id);
    } catch (err) {
      if (err.body && err.body.code === 'BUDGET_TOO_LOW') {
        setTooLow(err.body);
      } else {
        setServerError(err);
      }
    } finally {
      setGenerating(false);
    }
  }

  function addDislike() {
    const value = dislikeInput.trim();

    if (value.length >= 2 && !form.disliked.includes(value)) {
      setForm((prev) => ({ ...prev, disliked: [...prev.disliked, value] }));
    }

    setDislikeInput('');
  }

  function removeDislike(value) {
    updateField('disliked', form.disliked.filter((x) => x !== value));
  }

  function handleDislikeKey(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addDislike();
    }
  }

  if (loading) return <Spinner />;

  if (loadError) {
    return (
      <div className="container page-pad">
        <ErrorBox error={loadError} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  const store = stores.find((s) => s.id === Number(form.supermarketId));

  return (
    <div className="container narrow page-pad">
      <ol className="stepper" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className={i === step ? 'on' : i < step ? 'done' : ''}>
            <span>{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="card form-card">
          <h1>What&apos;s your budget?</h1>
          <p className="muted">We&apos;ll plan meals and a shopping list that stay under this amount.</p>

          <Field label="Budget for the period (JOD)" htmlFor="budget" error={errors.budget}>
            <div className="input-prefix">
              <span>JD</span>
              <input
                id="budget"
                type="number"
                min="1"
                step="0.5"
                value={form.budget}
                onChange={(e) => updateField('budget', e.target.value)}
              />
            </div>
          </Field>

          <Chips
            options={[20, 30, 35, 50].map((v) => ({ value: v, label: 'JD ' + v }))}
            value={Number(form.budget)}
            onChange={(v) => updateField('budget', v)}
            ariaLabel="Quick budget"
          />

          <Field label="Plan length">
            <Chips
              options={[
                { value: 3, label: '3 days' },
                { value: 5, label: '5 days' },
                { value: 7, label: '1 week' },
                { value: 14, label: '2 weeks' },
              ]}
              value={form.periodDays}
              onChange={(v) => updateField('periodDays', v)}
            />
          </Field>

          <Field
            label="Supermarket"
            htmlFor="store"
            error={errors.supermarketId}
            hint={store ? store.productCount + ' products with live prices' : null}
          >
            <select
              id="store"
              value={form.supermarketId}
              onChange={(e) => updateField('supermarketId', e.target.value)}
            >
              <option value="">Choose…</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.branch}
                </option>
              ))}
            </select>
          </Field>

          <div className="row end">
            <button className="btn btn-primary" onClick={goNext}>
              Next
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="card form-card">
          <h1>Tell us about your household</h1>
          <p className="muted">8 quick questions so every meal fits.</p>

          <div className="q">
            <h3>1. How many people?</h3>
            <Chips
              options={[1, 2, 3, 4, 5, 6, 8].map((n) => ({
                value: n,
                label: n === 8 ? '6+' : String(n),
              }))}
              value={form.householdSize}
              onChange={(v) => updateField('householdSize', v)}
            />
            {errors.householdSize && <p className="field-error">{errors.householdSize}</p>}
          </div>

          <div className="q">
            <h3>2. Any allergies?</h3>
            <Chips
              multiple
              options={ALLERGIES}
              value={form.allergies}
              onChange={(v) => updateField('allergies', v)}
            />
          </div>

          <div className="q">
            <h3>3. Diet</h3>
            <Chips
              options={[
                { value: 'none', label: 'Anything (halal)' },
                { value: 'pescatarian', label: 'Pescatarian' },
                { value: 'vegetarian', label: 'Vegetarian' },
                { value: 'vegan', label: 'Vegan' },
              ]}
              value={form.diet}
              onChange={(v) => updateField('diet', v)}
            />
          </div>

          <div className="q">
            <h3>4. Cooking time per meal</h3>
            <Chips
              options={[
                { value: 30, label: '< 30 min' },
                { value: 45, label: '30–45 min' },
                { value: 60, label: '< 1 hour' },
                { value: 90, label: '< 1.5 hours' },
                { value: 240, label: 'No limit' },
              ]}
              value={form.maxPrepMinutes}
              onChange={(v) => updateField('maxPrepMinutes', v)}
            />
          </div>

          <div className="q">
            <h3>5. Meals per day</h3>
            <Chips
              options={[
                { value: 1, label: 'Dinner' },
                { value: 2, label: 'Lunch + dinner' },
                { value: 3, label: 'All 3 meals' },
              ]}
              value={form.mealsPerDay}
              onChange={(v) => updateField('mealsPerDay', v)}
            />
          </div>

          <div className="q">
            <h3>6. Favourite cuisines</h3>
            <Chips
              multiple
              options={['Jordanian', 'Levantine', 'Palestinian', 'Gulf', 'Italian', 'International']}
              value={form.cuisines}
              onChange={(v) => updateField('cuisines', v)}
            />
          </div>

          <div className="q">
            <h3>7. Ingredients you dislike</h3>
            <div className="row gap">
              <input
                aria-label="Disliked ingredient"
                placeholder="e.g. mushrooms"
                value={dislikeInput}
                onChange={(e) => setDislikeInput(e.target.value)}
                onKeyDown={handleDislikeKey}
              />
              <button type="button" className="btn btn-ghost" onClick={addDislike}>
                Add
              </button>
            </div>
            <div className="chips">
              {form.disliked.map((item) => (
                <button
                  type="button"
                  key={item}
                  className="chip chip-on"
                  onClick={() => removeDislike(item)}
                >
                  {item} ✕
                </button>
              ))}
            </div>
          </div>

          <div className="q">
            <h3>8. Is cooking extra for leftovers OK?</h3>
            <Chips
              options={[
                { value: true, label: 'Yes, cook once eat twice' },
                { value: false, label: 'No' },
              ]}
              value={form.leftovers}
              onChange={(v) => updateField('leftovers', v)}
            />
          </div>

          <div className="row between">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>
              Back
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (validateStep()) generate();
              }}
            >
              Generate plan
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card form-card">
          {generating && (
            <Spinner label={'Building your plan at ' + (store?.name || 'your supermarket') + '…'} />
          )}

          {serverError && (
            <>
              <h1>We couldn&apos;t build that plan</h1>
              <ErrorBox error={serverError} />
              <button className="btn btn-ghost" onClick={() => setStep(1)}>
                Change answers
              </button>
            </>
          )}

          {tooLow && (
            <div className="too-low">
              <span className="tag tag-warn">Budget too low</span>
              <h1>JD {Number(form.budget).toFixed(2)} isn&apos;t enough for this plan</h1>
              <p className="muted">{tooLow.error}</p>

              <div className="grid-3 small-gap">
                <button
                  className="card option"
                  onClick={() => {
                    updateField('budget', tooLow.minimumBudget);
                    generate({ budget: tooLow.minimumBudget });
                  }}
                >
                  <strong>Use JD {tooLow.minimumBudget}</strong>
                  <span className="muted">Cheapest plan that fits</span>
                </button>

                <button
                  className="card option"
                  disabled={form.mealsPerDay === 1}
                  onClick={() => {
                    const nextMeals = Math.max(1, form.mealsPerDay - 1);
                    updateField('mealsPerDay', nextMeals);
                    generate({ mealsPerDay: nextMeals });
                  }}
                >
                  <strong>Fewer meals a day</strong>
                  <span className="muted">
                    Plan {Math.max(1, form.mealsPerDay - 1)} meal(s) per day
                  </span>
                </button>

                <button className="card option" onClick={() => setStep(0)}>
                  <strong>Change supermarket</strong>
                  <span className="muted">Prices differ between stores</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}