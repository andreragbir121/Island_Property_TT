import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    try {
      const user = await login(email.trim(), password);
      if (user.role === 'Administrator') navigate('/admin');
      else if (user.role === 'Property Manager') navigate('/manager');
      else navigate('/tenant');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    }
  }

  return (
    <div className="card form-card">
      <h1>Login</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
        Sign in to your Island Property TT account.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />
        </div>

        {error && <p className="error-text" style={{ marginBottom: '12px' }}>{error}</p>}

        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing in...' : 'Login'}
        </button>
      </form>

      <p style={{ marginTop: '14px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        Need a tenant account? <Link to="/register">Sign up</Link>
      </p>
    </div>
  );
}