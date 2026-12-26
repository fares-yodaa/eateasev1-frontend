import { Link, Navigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';

const STEPS = [
  {
    num: '1',
    title: 'Set your budget',
    text: 'Pick a weekly amount in JOD and the supermarket you shop at.',
  },
  {
    num: '2',
    title: 'Answer 8 questions',
    text: 'Household size, allergies, diet, cooking time and more.',
  },
  {
    num: '3',
    title: 'Cook and shop',
    text: 'Get 7 days of meals and a priced shopping list that fits.',
  },
];

const DEMO_MEALS = [
  { day: 'Monday', meal: 'Maqluba', price: '6.80' },
  { day: 'Tuesday', meal: 'Mujaddara with salad', price: '3.10' },
  { day: 'Wednesday', meal: 'Chicken shawarma bowls', price: '5.90' },
  { day: 'Thursday', meal: 'Lentil soup', price: '2.40' },
];

export default function Landing() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  return (
    <div className="landing">
      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">Budget-first meal planning for Jordan</span>
          <h1>
            Cook more.
            <br />
            Spend less.
          </h1>
          <p className="lead">
            Tell EatEase your budget and supermarket. We plan a week of meals your household
            will eat and a shopping list priced from real shelf prices, under your limit.
          </p>
          <div className="row gap">
            <Link to="/register" className="btn btn-primary btn-lg">
              Plan my week
            </Link>
            <Link to="/login" className="btn btn-ghost btn-lg">
              I have an account
            </Link>
          </div>
          <p className="muted small">Carrefour · Cozmo · Safeway · Sameh Mall</p>
        </div>

        <div className="hero-card card" aria-hidden="true">
          <div className="row between">
            <strong>Your 7-day meal plan</strong>
            <span className="tag tag-good">Under budget</span>
          </div>
          <div className="hero-total">
            JD 32.40 <span className="muted">of JD 35</span>
          </div>
          <div className="budget-bar">
            <div className="budget-fill" style={{ width: '92%' }} />
          </div>
          {DEMO_MEALS.map((item) => (
            <div className="hero-row" key={item.day}>
              <span className="muted">{item.day}</span>
              <span>{item.meal}</span>
              <span>JD {item.price}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="band">
        <div className="container">
          <h2 className="center">How it works</h2>
          <div className="grid-3">
            {STEPS.map((step) => (
              <div className="card step" key={step.num}>
                <span className="step-n">{step.num}</span>
                <h3>{step.title}</h3>
                <p className="muted">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container">
        <h2 className="center">Pricing</h2>
        <div className="grid-2 narrow">
          <div className="card price-card">
            <h3>Shoppers</h3>
            <div className="price">Free</div>
            <ul className="ticks">
              <li>Unlimited plans</li>
              <li>Meal swaps and smart substitutions</li>
              <li>PDF shopping lists</li>
            </ul>
            <Link to="/register" className="btn btn-ghost">
              Create account
            </Link>
          </div>

          <div className="card price-card price-dark">
            <h3>Supermarkets</h3>
            <div className="price">Partner</div>
            <ul className="ticks">
              <li>Manage products, prices and stock</li>
              <li>See which products shoppers plan</li>
              <li>Reach budget-minded households</li>
            </ul>
            <Link to="/register?role=supermarket" className="btn btn-light">
              Register a store
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}