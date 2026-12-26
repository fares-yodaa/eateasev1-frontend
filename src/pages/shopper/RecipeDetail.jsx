import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, ErrorBox, Tag } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';
import { jd, cap } from '../../utils/format.js';

export default function RecipeDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const notify = useToast();

  const qs = new URLSearchParams();
  const supermarketId = params.get('supermarketId');
  const servings = params.get('servings');

  if (supermarketId) qs.set('supermarketId', supermarketId);
  if (servings) qs.set('servings', servings);

  const query = qs.toString();
  const { data, error, loading, reload, setData } = useApi(
    '/recipes/' + id + (query ? '?' + query : '')
  );

  const recipe = data?.recipe;
  const planId = params.get('plan');

  async function toggleFavorite() {
    try {
      await api('/favorites/' + recipe.id, {
        method: recipe.isFavorite ? 'DELETE' : 'POST',
      });
      setData({ recipe: { ...recipe, isFavorite: !recipe.isFavorite } });
      notify(recipe.isFavorite ? 'Removed from saved recipes' : 'Recipe saved');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="container page-pad">
        <ErrorBox error={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="container page-pad recipe">
      <p className="crumbs">
        {planId ? (
          <Link to={'/plans/' + planId}>Meal plan</Link>
        ) : (
          <Link to={user.role === 'admin' ? '/admin/recipes' : '/discover'}>Recipes</Link>
        )}{' '}
        / {recipe.title}
      </p>

      <div className="recipe-top">
        <div
          className="recipe-photo"
          style={
            recipe.imageUrl ? { backgroundImage: 'url(' + recipe.imageUrl + ')' } : undefined
          }
        >
          {!recipe.imageUrl && <span>{recipe.title[0]}</span>}
        </div>

        <div className="recipe-info">
          <h1>{recipe.title}</h1>
          <p className="muted">{recipe.description}</p>

          <div className="chips">
            <Tag tone="dark">
              {recipe.mealType === 'main' ? 'Lunch / dinner' : 'Breakfast'}
            </Tag>
            <Tag>{recipe.prepMinutes} min</Tag>
            <Tag>Serves {recipe.servings}</Tag>
            <Tag>{recipe.cuisine}</Tag>
            <Tag tone={recipe.diet === 'meat' ? 'default' : 'good'}>
              {recipe.diet === 'meat' ? 'Halal' : cap(recipe.diet)}
            </Tag>
            {recipe.allergens.map((allergen) => (
              <Tag key={allergen} tone="warn">
                Contains {allergen}
              </Tag>
            ))}
            {recipe.source !== 'eatease' && <Tag>From {recipe.source}</Tag>}
          </div>

          {recipe.cost !== null && (
            <div className="recipe-cost card">
              <span className="muted small">Cost for {recipe.servings} servings</span>
              <strong>{jd(recipe.cost)}</strong>
              <span className="muted small">
                {planId
                  ? "Shelf prices before your plan's smart substitutions"
                  : 'Shelf prices at your supermarket, updated by the store'}
              </span>
            </div>
          )}

          <div className="row gap">
            {user.role === 'shopper' && (
              <button className="btn btn-ghost" onClick={toggleFavorite}>
                {recipe.isFavorite ? '★ Saved' : '☆ Save recipe'}
              </button>
            )}
            {planId && (
              <Link className="btn btn-primary" to={'/plans/' + planId}>
                Back to plan
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2 recipe-body">
        <section className="card">
          <h2>Ingredients</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Qty</th>
                <th className="num">Price</th>
              </tr>
            </thead>
            <tbody>
              {recipe.ingredients.map((ing) => (
                <tr key={ing.ingredientId}>
                  <td>
                    {ing.name}
                    {ing.product && (
                      <span className="muted small block">{ing.product.name}</span>
                    )}
                  </td>
                  <td>
                    {ing.quantity} {ing.unit}
                  </td>
                  <td className="num">{ing.cost === null ? '–' : jd(ing.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Steps</h2>
          <ol className="steps">
            {recipe.instructions.map((step, i) => (
              <li key={i}>
                <span>{i + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}