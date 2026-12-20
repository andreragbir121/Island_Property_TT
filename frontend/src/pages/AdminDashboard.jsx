import { useState } from 'react';
import api from '../services/api';
import { useFetch } from '../hooks/useFetch';

const ROLES = ['Tenant', 'Property Manager', 'Administrator'];
const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;

export default function AdminDashboard() {
  const { data: stats, loading, error } = useFetch('/dashboard/admin');
  const { data: users, refetch: refetchUsers } = useFetch('/users');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'Property Manager',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function handleCreateUser(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!form.name.trim() || !form.email.trim() || !TT_PHONE_REGEX.test(form.phone.trim())) {
      setErr('Provide a valid name, email, and Trinidad & Tobago phone number (868-XXX-XXXX).');
      return;
    }
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', phone: '', password: '', role: 'Property Manager' });
      setMsg('User account created.');
      refetchUsers();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not create user.');
    }
  }

  async function handleRoleChange(id, role) {
    setMsg('');
    setErr('');
    try {
      await api.patch(`/users/${id}/role`, { role });
      setMsg('Role updated.');
      refetchUsers();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not update role.');
    }
  }

  async function handleToggleActive(id, isActive) {
    if (!window.confirm(`${isActive ? 'Deactivate' : 'Reactivate'} this user account?`)) return;
    setMsg('');
    setErr('');
    try {
      await api.patch(`/users/${id}/status`, { isActive: !isActive });
      setMsg('User status updated.');
      refetchUsers();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not update status.');
    }
  }

  if (loading) return <div className="card">Loading admin dashboard...</div>;
  if (error) return <div className="card error-text">{error}</div>;

  return (
    <div>
      <h1>Administrator Dashboard</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Company-wide portfolio overview and user role management.
      </p>

      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-label">Total Properties</div>
          <div className="stat-value">{stats?.totalProperties ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Units</div>
          <div className="stat-value">{stats?.totalUnits ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Occupancy Rate</div>
          <div className="stat-value">{stats?.occupancyRate ?? 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Collected This Month</div>
          <div className="stat-value">TTD ${Number(stats?.rentCollected ?? 0).toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overdue Leases</div>
          <div className="stat-value">{stats?.overdueLeases ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Ending in 60 Days</div>
          <div className="stat-value">{stats?.expiringLeases60Days ?? 0}</div>
        </div>
      </div>

      {err && <p className="error-text" style={{ marginBottom: '12px' }}>{err}</p>}
      {msg && <p className="success-text" style={{ marginBottom: '12px' }}>{msg}</p>}

      <div className="grid">
        <section className="card">
          <h2>Create Manager / Staff Account</h2>
          <form onSubmit={handleCreateUser} noValidate>
            <div className="form-group">
              <label>Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Phone (T&amp;T)</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="868-555-1234" />
            </div>
            <div className="form-group">
              <label>Temporary Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <button type="submit" className="btn">Create Account</button>
          </form>
        </section>

        <section className="card" style={{ gridColumn: '1 / -1' }}>
          <h2>All Users &amp; Roles</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(users || []).map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.phone}</td>
                    <td>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td>
                      <span className="badge">{u.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-light'}`}
                        onClick={() => handleToggleActive(u._id, u.isActive)}
                      >
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}