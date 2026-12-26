import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, download } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, BudgetBar, Tag, Modal, Metric } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, dayName, cap, fmtDate } from '../../utils/format.js';

export default function PlanView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();

  const { data, error, loading, reload, setData } = useApi('/plans/' + id);
  const [tab, setTab] = useState('meals');
  const [swap, setSwap] = useState(null);
  const [busy, setBusy] = useState(false);

  const plan = data?.plan;

  const days = useMemo(() => {
    if (!plan) return [];

    const result = [];
    for (let d = 0; d < plan.periodDays; d++) {
      const meals = plan.meals.filter((m) => m.day === d);
      const cost = meals.reduce((sum, m) => sum + m.cost, 0);
      result.push({ d, meals, cost });
    }
    return result;
  }, [plan]);

  const groups = useMemo(() => {
    if (!plan) return [];

    const grouped = {};
    for (const item of plan.shoppingList || []) {
      if (!grouped[item.category]) grouped[item.category] = [];
      grouped[item.category].push(item);
    }
    return Object.entries(grouped);
  }, [plan]);

  if (loading && !plan) return <Spinner />;

  if (error) {
    return (
      <div className="container page-pad">
        <ErrorBox error={error} onRetry={reload} />
        <Link to="/plans">Back to my plans</Link>
      </div>
    );
  }

  const checkedCount = plan.shoppingList.filter((i) => i.checked).length;
  const under = plan.total <= plan.budget;
  const perPersonDay = plan.total / plan.householdSize / plan.periodDays;

  const subs = (plan.preferences.substitutionsApplied || []).filter((x) =>
    plan.shoppingList.some((i) => i.ingredientId === x.toIngredientId)
  );

  async function openSwap(meal) {
    setSwap({ meal, options: [], loading: true });

    try {
      const res = await api('/plans/' + plan.id + '/meals/' + meal.id + '/alternatives');
      setSwap({ meal, options: res.options, loading: false });
    } catch (err) {
      setSwap(null);
      notify(err.message, 'error');
    }
  }

  async function doSwap(recipeId) {
    setBusy(true);

    try {
      const res = await api('/plans/' + plan.id + '/meals/' + swap.meal.id, {
        method: 'PUT',
        body: { recipeId },
      });
      setData(res);
      setSwap(null);
      notify('Meal swapped. New total ' + jd(res.plan.total));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function toggleItem(item) {
    const checked = !item.checked;

    setData({
      plan: {
        ...plan,
        shoppingList: plan.shoppingList.map((i) => (i.id === item.id ? { ...i, checked } : i)),
      },
    });

    try {
      await api('/plans/' + plan.id + '/items/' + item.id, {
        method: 'PATCH',
        body: { checked },
      });
    } catch (err) {
      notify(err.message, 'error');
      reload();
    }
  }

  async function regenerate() {
    setBusy(true);

    try {
      const res = await api('/plans/' + plan.id + '/regenerate', { method: 'POST' });
      notify('New plan generated');
      navigate('/plans/' + res.plan.id);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function archive() {
    try {
      const nextStatus = plan.status === 'active' ? 'archived' : 'active';
      const res = await api('/plans/' + plan.id, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setData(res);
      notify(res.plan.status === 'archived' ? 'Plan archived' : 'Plan restored');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function downloadPdf() {
    try {
      await download('/plans/' + plan.id + '/pdf', 'eatease-plan-' + plan.id + '.pdf');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="container page-pad plan-page">
      <div className="page-head">
        <div>
          <p className="crumbs">
            <Link to="/plans">My plans</Link> / {plan.name}
          </p>
          <h1>Your {plan.periodDays}-day meal plan</h1>
          <p className="muted">
            {plan.supermarket.name} · {plan.supermarket.branch} · {plan.householdSize} people ·{' '}
            {plan.preferences.diet === 'none' ? 'Halal' : cap(plan.preferences.diet)}
            {plan.preferences.allergies?.length
              ? ' · No ' + plan.preferences.allergies.join(', ')
              : ''}{' '}
            · {fmtDate(plan.createdAt)}
          </p>
        </div>

        <div className="row gap wrap no-print">
          <button className="btn btn-ghost" onClick={downloadPdf}>
            Download PDF
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              setTab('list');
              setTimeout(() => window.print(), 50);
            }}
          >
            Print list
          </button>
          <button className="btn btn-ghost" onClick={archive}>
            {plan.status === 'active' ? 'Archive' : 'Restore'}
          </button>
          <button className="btn btn-primary" onClick={regenerate} disabled={busy}>
            Regenerate
          </button>
        </div>
      </div>

      <div className="grid-4 metrics">
        <Metric label="Total" value={jd(plan.total)} sub={'of ' + jd(plan.budget) + ' budget'} />
        <Metric
          label={under ? 'Left over' : 'Over budget'}
          value={jd(Math.abs(plan.remaining))}
          sub={under ? 'stays in your pocket' : 'consider a swap'}
        />
        <Metric
          label="Per person / day"
          value={jd(perPersonDay)}
          sub={plan.mealsPerDay + ' meals a day'}
        />
        <Metric
          label="Shopping"
          value={checkedCount + ' / ' + plan.shoppingList.length}
          sub="items picked"
        />
      </div>

      <BudgetBar total={plan.total} budget={plan.budget} />

      {subs.length > 0 && (
        <div className="alert alert-info no-print">
          <strong>Smart savings applied:</strong>{' '}
          {subs
            .map((s) => s.from + ' → ' + s.to + ' (saves ' + jd(s.saves) + ')')
            .join(' · ')}
        </div>
      )}

      <div className="seg no-print" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'meals'}
          className={tab === 'meals' ? 'on' : ''}
          onClick={() => setTab('meals')}
        >
          Meals
        </button>
        <button
          role="tab"
          aria-selected={tab === 'list'}
          className={tab === 'list' ? 'on' : ''}
          onClick={() => setTab('list')}
        >
          Shopping list
        </button>
      </div>

      {tab === 'meals' && (
        <div className="days">
          {days.map(({ d, meals, cost }) => (
            <section className="card day" key={d}>
              <div className="day-head">
                <h3>{dayName(d)}</h3>
                <span className="muted">{jd(cost)}</span>
              </div>

              {meals.map((m) => (
                <div className="meal" key={m.id}>
                  <div className="meal-thumb" aria-hidden="true">
                    {m.title[0]}
                  </div>

                  <div className="meal-main">
                    <span className="meal-slot">
                      {cap(m.slot)}
                      {m.isLeftover ? ' · leftovers' : ''}
                    </span>

                    <Link
                      to={
                        '/recipes/' +
                        m.recipeId +
                        '?supermarketId=' +
                        plan.supermarket.id +
                        '&servings=' +
                        m.servings +
                        '&plan=' +
                        plan.id
                      }
                      className="meal-title"
                    >
                      {m.title}
                    </Link>

                    <span className="muted small">
                      {m.isLeftover
                        ? "From yesterday's dinner"
                        : m.prepMinutes +
                          ' min · ' +
                          m.cuisine +
                          (m.servings > plan.householdSize ? ' · cook double' : '')}
                    </span>
                  </div>

                  <div className="meal-side">
                    <span className="meal-cost">{m.isLeftover ? 'JD 0.00' : jd(m.cost)}</span>
                    {!m.isLeftover && (
                      <button className="link-btn" onClick={() => openSwap(m)}>
                        Swap
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {tab === 'list' && (
        <div className="card list print-area">
          <div className="print-only">
            <h2>
              EatEase shopping list · {plan.supermarket.name} {plan.supermarket.branch}
            </h2>
            <p>
              Total {jd(plan.total)} of {jd(plan.budget)}
            </p>
          </div>

          {groups.map(([category, items]) => (
            <div key={category} className="list-group">
              <h4>{category}</h4>
              {items.map((it) => (
                <label
                  key={it.id}
                  className={'list-item' + (it.checked ? ' checked' : '')}
                >
                  <input
                    type="checkbox"
                    checked={it.checked}
                    onChange={() => toggleItem(it)}
                  />
                  <span className="list-name">
                    <strong>
                      {it.packs} × {it.productName}
                    </strong>
                    <span className="muted small">
                      need {it.quantityNeeded} {it.unit} · {jd(it.unitPrice)} each
                    </span>
                  </span>
                  <span className="list-cost">{jd(it.lineCost)}</span>
                </label>
              ))}
            </div>
          ))}

          <div className="list-total">
            <span>Total</span>
            <strong>{jd(plan.total)}</strong>
          </div>
        </div>
      )}

      {swap && (
        <Modal title={'Swap ' + swap.meal.title} onClose={() => setSwap(null)}>
          <p className="muted">
            {dayName(swap.meal.day)} · {cap(swap.meal.slot)} · currently {jd(swap.meal.cost)}.
            Cheapest options first; the plan total updates with whole packs.
          </p>

          {swap.loading ? (
            <Spinner label="Finding alternatives…" />
          ) : swap.options.length === 0 ? (
            <p>No other recipes fit your preferences here.</p>
          ) : (
            <ul className="swap-list">
              {swap.options.map((o) => (
                <li key={o.recipeId}>
                  <div>
                    <strong>{o.title}</strong>
                    <span className="muted small">
                      {o.prepMinutes} min · {o.cuisine} · meal {jd(o.mealCost)}
                    </span>
                  </div>
                  <div className="swap-side">
                    <Tag tone={o.delta <= 0 ? 'good' : o.withinBudget ? 'default' : 'warn'}>
                      {o.delta <= 0 ? 'saves ' + jd(-o.delta) : '+' + jd(o.delta)}
                    </Tag>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => doSwap(o.recipeId)}
                    >
                      Choose
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}