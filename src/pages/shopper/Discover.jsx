import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Spinner, ErrorBox, EmptyState, Modal, Tag } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';

// Ideas pulled from TheMealDB through our backend + whatever the user saved
export default function Discover() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);

  const favs = useApi('/favorites');
  const navigate = useNavigate();

  async function fetchMeals(term) {
    setLoading(true);
    setError(null);

    try {
      const url = term
        ? '/external/meals/search?q=' + encodeURIComponent(term)
        : '/external/meals/random';
      const res = await api(url);
      setResult(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMeals('');
  }, []);

  function submit(e) {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) {
      setError(new Error('Type at least 2 letters to search'));
      return;
    }
    fetchMeals(term);
  }

  async function openMeal(meal) {
    if (meal.source === 'eatease') {
      navigate('/recipes/' + meal.localId);
      return;
    }
    if (meal.ingredients.length) {
      setOpen(meal);
      return;
    }

    try {
      const res = await api('/external/meals/' + meal.externalId);
      setOpen(res.meal);
    } catch (err) {
      setError(err);
    }
  }

  const savedList = favs.data?.favorites || [];
  const meals = result?.meals || [];

  return (
    <div className="container page-pad">
      <div className="page-head">
        <div>
          <h1>Discover recipes</h1>
          <p className="muted">
            Ideas from around the world via TheMealDB. Your weekly plan uses EatEase recipes priced at
            your supermarket.
          </p>
        </div>
      </div>

      {savedList.length > 0 && (
        <section className="saved-strip">
          <h3>Your saved recipes</h3>
          <div className="chips">
            {savedList.map((f) => (
              <Link key={f.id} to={'/recipes/' + f.id} className="chip">
                ★ {f.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      <form className="row gap search" onSubmit={submit}>
        <input
          aria-label="Search recipes"
          placeholder="Search e.g. lentil, chicken, rice"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn-primary">Search</button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setQ('');
            fetchMeals('');
          }}
        >
          Surprise me
        </button>
      </form>

      <ErrorBox error={error} />

      {result?.fallback && (
        <div className="alert alert-info">
          The recipe service is unavailable right now, showing EatEase recipes instead.
        </div>
      )}

      {loading ? (
        <Spinner label="Fetching recipes…" />
      ) : meals.length === 0 ? (
        <EmptyState title="No recipes found" text="Try another ingredient or dish name." />
      ) : (
        <div className="grid-3">
          {meals.map((meal) => (
            <button
              key={(meal.externalId || 'l') + meal.title}
              className="card meal-card"
              onClick={() => openMeal(meal)}
            >
              <div
                className="meal-card-img"
                style={
                  meal.imageUrl ? { backgroundImage: 'url(' + meal.imageUrl + '/medium)' } : undefined
                }
              />
              <div className="meal-card-body">
                <strong>{meal.title}</strong>
                <span className="muted small">
                  {[meal.area, meal.category].filter(Boolean).join(' · ')}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <p className="muted small">
        Source:{' '}
        {result?.source === 'spoonacular'
          ? 'Spoonacular'
          : result?.source === 'eatease'
          ? 'EatEase catalogue'
          : 'TheMealDB'}
      </p>

      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)} wide>
          <div className="grid-2">
            <img src={open.imageUrl} alt={open.title} className="modal-img" />
            <div>
              <div className="chips">
                {open.area && <Tag>{open.area}</Tag>}
                {open.category && <Tag>{open.category}</Tag>}
              </div>
              <h3>Ingredients</h3>
              <ul className="ing-list">
                {open.ingredients.map((i) => (
                  <li key={i.name}>
                    <span>{i.name}</span>
                    <span className="muted">{i.measure}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <h3>Method</h3>
          <ol className="method">
            {open.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          {open.youtube && (
            <a href={open.youtube} target="_blank" rel="noreferrer">
              Watch on YouTube
            </a>
          )}
        </Modal>
      )}
    </div>
  );
}