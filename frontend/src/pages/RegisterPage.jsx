import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!/\S+@\S+\.\S+/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!TT_PHONE_REGEX.test(form.phone.trim())) {
      next.phone = 'Use a valid Trinidad & Tobago number (e.g., 868-555-1234).';
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      next.password = 'At least 8 characters with uppercase, lowercase, and a number.';
    }
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate('/tenant');
    } catch (err) {
      setServerError(err.response?.data?.error || 'Registration failed.');
    }
  }

  return (
    <div className="card form-card">
      <h1>Create Tenant Account</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
        Public registration creates a Tenant account only.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input id="name" name="name" placeholder="John Doe" value={form.name} onChange={handleChange} />
          {errors.name && <p className="error-text">{errors.name}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" placeholder="you@example.com" name="email" type="email" value={form.email} onChange={handleChange} />
          {errors.email && <p className="error-text">{errors.email}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="phone">Phone (T&amp;T)</label>
          <input
            id="phone"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="868-123-4567"
          />
          {errors.phone && <p className="error-text">{errors.phone}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Password"
          />
          {errors.password && <p className="error-text">{errors.password}</p>}
        </div>

        {serverError && <p className="error-text" style={{ marginBottom: '12px' }}>{serverError}</p>}

        <button type="submit" className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>

      <p style={{ marginTop: '14px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
}