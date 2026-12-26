import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { Field, Spinner, ErrorBox, Chips } from '../../components/ui.jsx';
import { useToast } from '../../components/Toast.jsx';

const EMPTY = {
  title: '',
  mealType: 'main',
  cuisine: 'Jordanian',
  prepMinutes: 30,
  servings: 4,
  description: '',
  imageUrl: '',
  isPublished: true,
  instructions: [''],
  ingredients: [],
};

export default function RecipeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();

  const [form, setForm] = useState(EMPTY);
  const [catalogue, setCatalogue] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const requests = [api('/ingredients')];
        if (id) requests.push(api('/recipes/' + id));

        const [ingRes, recipeRes] = await Promise.all(requests);
        setCatalogue(ingRes.ingredients);

        if (recipeRes) {
          const r = recipeRes.recipe;
          setForm({
            title: r.title,
            mealType: r.mealType,
            cuisine: r.cuisine,
            prepMinutes: r.prepMinutes,
            servings: r.baseServings,
            description: r.description || '',
            imageUrl: r.imageUrl || '',
            isPublished: r.isPublished,
            instructions: r.instructions.length ? r.instructions : [''],
            ingredients: r.ingredients.map((i) => ({
              ingredientId: i.ingredientId,
              quantity: i.quantity,
            })),
          });
        }
      } catch (err) {
        setLoadError(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function unitFor(ingredientId) {
    const item = catalogue.find((c) => c.id === Number(ingredientId));
    return item ? item.baseUnit : '';
  }

  function updateIngredient(index, key, value) {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing, j) =>
        j === index ? { ...ing, [key]: value } : ing
      ),
    }));
  }

  function removeIngredient(index) {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, j) => j !== index),
    }));
  }

  function updateStep(index, value) {
    setForm((prev) => ({
      ...prev,
      instructions: prev.instructions.map((step, j) => (j === index ? value : step)),
    }));
  }

  function removeStep(index) {
    setForm((prev) => ({
      ...prev,
      instructions: prev.instructions.filter((_, j) => j !== index),
    }));
  }

  async function submit(ev) {
    ev.preventDefault();

    const e = {};
    if (form.title.trim().length < 3) e.title = 'Title is too short';
    if (!(form.prepMinutes > 0)) e.prepMinutes = 'Enter minutes';

    const steps = form.instructions.map((s) => s.trim()).filter(Boolean);
    if (!steps.length) e.instructions = 'Add at least one step';

    const ings = form.ingredients.filter((i) => i.ingredientId);
    if (!ings.length) e.ingredients = 'Add at least one ingredient';
    if (ings.some((i) => !(Number(i.quantity) > 0))) {
      e.ingredients = 'Every ingredient needs a quantity above 0';
    }
    if (new Set(ings.map((i) => Number(i.ingredientId))).size !== ings.length) {
      e.ingredients = 'Each ingredient can only be listed once';
    }

    setErrors(e);
    if (Object.keys(e).length) return;

    const body = {
      ...form,
      prepMinutes: Number(form.prepMinutes),
      servings: Number(form.servings),
      instructions: steps,
      ingredients: ings.map((i) => ({
        ingredientId: Number(i.ingredientId),
        quantity: Number(i.quantity),
      })),
    };

    try {
      await api(id ? '/recipes/' + id : '/recipes', {
        method: id ? 'PUT' : 'POST',
        body,
      });
      notify('Recipe saved');
      navigate('/admin/recipes');
    } catch (err) {
      setErrors(err.fieldErrors());
      notify(err.message, 'error');
    }
  }

  if (loading) return <Spinner />;

  if (loadError) {
    return (
      <div className="container page-pad">
        <ErrorBox error={loadError} />
      </div>
    );
  }

  return (
    <div className="container narrow page-pad">
      <p className="crumbs">
        <Link to="/admin/recipes">Recipes</Link> / {id ? form.title : 'New recipe'}
      </p>

      <form className="card form-card" onSubmit={submit} noValidate>
        <h1>{id ? 'Edit recipe' : 'New recipe'}</h1>

        <div className="grid-2">
          <Field label="Title" error={errors.title}>
            <input value={form.title} onChange={(e) => updateField('title', e.target.value)} />
          </Field>
          <Field label="Cuisine">
            <input value={form.cuisine} onChange={(e) => updateField('cuisine', e.target.value)} />
          </Field>
          <Field label="Prep time (min)" error={errors.prepMinutes}>
            <input
              type="number"
              value={form.prepMinutes}
              onChange={(e) => updateField('prepMinutes', e.target.value)}
            />
          </Field>
          <Field label="Servings (quantities are for this many)">
            <input
              type="number"
              value={form.servings}
              onChange={(e) => updateField('servings', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Meal type">
          <Chips
            options={[
              { value: 'breakfast', label: 'Breakfast' },
              { value: 'main', label: 'Lunch / dinner' },
            ]}
            value={form.mealType}
            onChange={(v) => updateField('mealType', v)}
          />
        </Field>

        <Field label="Description">
          <textarea
            rows="2"
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
          />
        </Field>

        <Field label="Image URL (optional)" error={errors.imageUrl}>
          <input value={form.imageUrl} onChange={(e) => updateField('imageUrl', e.target.value)} />
        </Field>

        <h3>Ingredients</h3>
        {errors.ingredients && <p className="field-error">{errors.ingredients}</p>}

        {form.ingredients.map((ing, i) => (
          <div className="row gap ing-row" key={i}>
            <select
              aria-label="Ingredient"
              value={ing.ingredientId}
              onChange={(e) => updateIngredient(i, 'ingredientId', e.target.value)}
            >
              <option value="">Choose…</option>
              {catalogue.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              aria-label="Quantity"
              type="number"
              className="qty"
              value={ing.quantity}
              onChange={(e) => updateIngredient(i, 'quantity', e.target.value)}
            />

            <span className="muted unit">{unitFor(ing.ingredientId)}</span>

            <button
              type="button"
              className="icon-btn"
              aria-label="Remove ingredient"
              onClick={() => removeIngredient(i)}
            >
              ✕
            </button>
          </div>
        ))}

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setForm((prev) => ({
              ...prev,
              ingredients: [...prev.ingredients, { ingredientId: '', quantity: '' }],
            }))
          }
        >
          + Ingredient
        </button>

        <h3>Steps</h3>
        {errors.instructions && <p className="field-error">{errors.instructions}</p>}

        {form.instructions.map((step, i) => (
          <div className="row gap ing-row" key={i}>
            <span className="step-num">{i + 1}</span>
            <input
              aria-label={'Step ' + (i + 1)}
              value={step}
              onChange={(e) => updateStep(i, e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label="Remove step"
              onClick={() => removeStep(i)}
            >
              ✕
            </button>
          </div>
        ))}

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setForm((prev) => ({ ...prev, instructions: [...prev.instructions, ''] }))
          }
        >
          + Step
        </button>

        <label className="check">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(e) => updateField('isPublished', e.target.checked)}
          />{' '}
          Published (used in plans)
        </label>

        <div className="row between">
          <Link to="/admin/recipes" className="btn btn-ghost">
            Cancel
          </Link>
          <button className="btn btn-primary">Save recipe</button>
        </div>
      </form>
    </div>
  );
}