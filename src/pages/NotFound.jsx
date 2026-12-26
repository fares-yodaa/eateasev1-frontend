import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container center page-pad">
      <h1>404</h1>
      <p className="muted">We could not find that page.</p>
      <Link className="btn btn-primary" to="/">
        Go home
      </Link>
    </div>
  );
}