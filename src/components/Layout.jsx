import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { Logo } from './ui.jsx';

const NAV_LINKS = {
  shopper: [
    { to: '/plans/new', label: 'New plan' },
    { to: '/plans', label: 'My plans' },
    { to: '/discover', label: 'Discover' },
    { to: '/profile', label: 'Profile' },
  ],
  supermarket: [
    { to: '/store/inventory', label: 'Inventory' },
    { to: '/store/products/new', label: 'Add product' },
    { to: '/store/insights', label: 'Insights' },
    { to: '/store/profile', label: 'Store profile' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/supermarkets', label: 'Supermarkets' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/recipes', label: 'Recipes' },
  ],
};

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = user ? NAV_LINKS[user.role] || [] : [];
  const firstName = user ? user.fullName.split(' ')[0] : '';

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Logo to={user ? homeFor(user.role) : '/'} />

        <button
          className="icon-btn menu-btn"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          ☰
        </button>

        <nav
          className={menuOpen ? 'nav nav-open' : 'nav'}
          onClick={() => setMenuOpen(false)}
        >
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end>
              {link.label}
            </NavLink>
          ))}

          {user && (
            <>
              <span className="nav-user" title={user.email}>
                {firstName} · {user.role}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          )}

          {!user && (
            <>
              <a href="/#how">How it works</a>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Get started
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function Layout() {
  return (
    <div className="app">
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <span>© 2026 EatEase · Amman, Jordan</span>
        <span>Prices from partner supermarkets in JOD · Recipe ideas by TheMealDB</span>
      </footer>
    </div>
  );
}