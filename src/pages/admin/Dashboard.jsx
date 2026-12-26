import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { Spinner, ErrorBox, Metric, BarChart, HBars } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, timeAgo, fmtDate } from '../../utils/format.js';

export default function Dashboard() {
  const notify = useToast();
  const stats = useApi('/admin/stats');
  const activity = useApi('/admin/activity');

  async function handleDecision(store, status) {
    try {
      await api('/admin/supermarkets/' + store.id, {
        method: 'PATCH',
        body: { status },
      });
      const verb = status === 'active' ? 'Approved ' : 'Rejected ';
      notify(verb + store.name);
      stats.reload();
      activity.reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function exportCsv() {
    const d = stats.data;
    const rows = [
      ['metric', 'value'],
      ['users', d.users.total],
      ['shoppers', d.users.shoppers],
      ['active supermarkets', d.supermarkets.active],
      ['plans', d.plans.total],
      ['avg budget JOD', d.plans.avgBudget],
      ['avg plan cost JOD', d.plans.avgCost],
      ['under budget %', d.plans.underBudgetRate],
    ];

    for (const week of d.plansPerWeek) {
      rows.push(['plans week of ' + week.week, week.plans]);
    }

    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'eatease-report.csv';
    link.click();
  }

  if (stats.loading) return <Spinner />;

  if (stats.error) {
    return (
      <div className="container page-pad">
        <ErrorBox error={stats.error} onRetry={stats.reload} />
      </div>
    );
  }

  const d = stats.data;
  const recent = activity.data?.activity || [];

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Overview of EatEase today · Signed in as Admin</p>
        </div>
        <button className="btn btn-ghost" onClick={exportCsv}>
          Export report
        </button>
      </div>

      <div className="grid-4 metrics">
        <Metric label="Users" value={d.users.total} sub={'+' + d.users.newThisWeek + ' this week'} />
        <Metric
          label="Supermarkets"
          value={d.supermarkets.active}
          sub={d.supermarkets.pending + ' waiting for approval'}
        />
        <Metric
          label="Plans generated"
          value={d.plans.total}
          sub={d.plans.underBudgetRate + '% under budget'}
        />
        <Metric
          label="Kept under budget"
          value={jd(d.plans.totalSaved)}
          sub={'avg plan ' + jd(d.plans.avgCost) + ' / ' + jd(d.plans.avgBudget)}
        />
      </div>

      <div className="grid-2-1">
        <section className="card">
          <h2>Plans generated per week</h2>
          <BarChart data={d.plansPerWeek} labelKey="week" valueKey="plans" />
        </section>

        <section className="card">
          <h2>Pending approvals</h2>
          {d.pendingStores.length === 0 ? (
            <p className="muted">Nothing to review.</p>
          ) : (
            <ul className="pending">
              {d.pendingStores.map((store) => (
                <li key={store.id}>
                  <div>
                    <strong>
                      {store.name} · {store.branch}
                    </strong>
                    <span className="muted small block">
                      {store.email} · {fmtDate(store.created_at)}
                    </span>
                  </div>
                  <div className="row gap">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleDecision(store, 'active')}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDecision(store, 'suspended')}
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/supermarkets" className="small">
            Manage supermarkets →
          </Link>
        </section>
      </div>

      <div className="grid-3">
        <section className="card">
          <h2>Top recipes</h2>
          <HBars data={d.topRecipes} labelKey="title" valueKey="n" format={(v) => v + '×'} />
        </section>
        <section className="card">
          <h2>Budgets</h2>
          <HBars data={d.budgetBands} labelKey="band" valueKey="n" format={(v) => v + ' plans'} />
        </section>
        <section className="card">
          <h2>Plans by supermarket</h2>
          <HBars data={d.storeShare} labelKey="store" valueKey="n" />
        </section>
      </div>

      <section className="card">
        <h2>Recent activity</h2>
        <ul className="activity">
          {recent.map((a) => (
            <li key={a.id}>
              <span className="dot" aria-hidden="true" />
              <span className="grow">{a.details}</span>
              <span className="muted small">
                {a.actor || 'System'} · {timeAgo(a.created_at)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}