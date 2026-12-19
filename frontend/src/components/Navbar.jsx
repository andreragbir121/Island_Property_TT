import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">Island_Property_TT</Link>

        <nav className="nav-links">
          <Link to="/">Listings</Link>

          {!isAuthenticated && (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register" className="btn btn-sm">Sign Up</Link>
            </>
          )}

          {isAuthenticated && user.role === 'Tenant' && (
            <Link to="/tenant">My Dashboard</Link>
          )}

          {isAuthenticated && user.role === 'Property Manager' && (
            <Link to="/manager">Manager Dashboard</Link>
          )}

          {isAuthenticated && user.role === 'Administrator' && (
            <Link to="/admin">Admin Dashboard</Link>
          )}

          {isAuthenticated && (
            <>
              <Link to="/profile">{user.name}</Link>
              <button onClick={handleLogout} className="btn btn-sm btn-outline">
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}