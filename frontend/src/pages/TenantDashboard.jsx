import { useState } from 'react';
import api from '../services/api';
import { useFetch } from '../hooks/useFetch';

const CATEGORIES = ['Plumbing', 'Electrical', 'HVAC', 'Structural', 'Appliance', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function TenantDashboard() {
  const { data: dashboard, loading, error, refetch } = useFetch('/dashboard/tenant');
  const { data: applications, refetch: refetchApps } = useFetch('/applications/my');

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Plumbing',
    priority: 'Medium',
  });
  const [formErr, setFormErr] = useState('');
  const [formMsg, setFormMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const lease = dashboard?.activeLease;
  const payments = dashboard?.payments || [];
  const requests = dashboard?.maintenanceRequests || [];

  async function handleMaintenanceSubmit(e) {
    e.preventDefault();
    setFormErr('');
    setFormMsg('');

    if (form.title.trim().length < 5 || form.title.trim().length > 100) {
      setFormErr('Title must be between 5 and 100 characters.');
      return;
    }
    if (form.description.trim().length < 20) {
      setFormErr('Description must be at least 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/maintenance', {
        unitId: lease?.unitId?._id || lease?.unitId,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority,
      });
      setForm({ title: '', description: '', category: 'Plumbing', priority: 'Medium' });
      setFormMsg('Maintenance request submitted.');
      refetch();
    } catch (err) {
      setFormErr(err.response?.data?.error || 'Could not submit maintenance request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCloseRequest(id) {
    if (!window.confirm('Confirm that this maintenance issue is resolved and close the request?')) return;
    try {
      await api.patch(`/maintenance/${id}/status`, { status: 'Closed' });
      refetch();
    } catch (err) {
      setFormErr(err.response?.data?.error || 'Could not close request.');
    }
  }

  async function handleWithdrawApp(id) {
    if (!window.confirm('Are you sure you want to withdraw this rental application?')) return;
    try {
      await api.patch(`/applications/${id}/withdraw`);
      refetchApps();
    } catch (err) {
      setFormErr(err.response?.data?.error || 'Could not withdraw application.');
    }
  }

  if (loading) return <div className="card">Loading your dashboard...</div>;
  if (error) return <div className="card error-text">{error}</div>;

  return (
    <div>
      <h1>Tenant Dashboard</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        View your active lease, rent balance, payment history, and maintenance requests.
      </p>

      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-label">Monthly Rent</div>
          <div className="stat-value">
            TTD ${Number(lease?.monthlyRent || 0).toLocaleString()}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Next Rent Due</div>
          <div className="stat-value" style={{ fontSize: '1.15rem' }}>{lease ? (dashboard?.nextDueDate ? new Date(dashboard.nextDueDate).toLocaleDateString() : 'Not scheduled yet') : 'No active lease'}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Outstanding Balance</div>
          <div className="stat-value">
            TTD ${Number(dashboard?.outstandingBalance || 0).toLocaleString()}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Requests</div>
          <div className="stat-value">
            {requests.filter((r) => r.status !== 'Closed').length}
          </div>
        </div>
      </div>

      {/* Active Lease */}
      <section className="card" style={{ marginBottom: '20px' }}>
        <h2>Current Lease Summary</h2>
        {!lease ? (
          <p style={{ color: 'var(--text-muted)' }}>You do not have an active lease right now.</p>
        ) : (
          <div className="grid">
            <div>
              <p><strong>Property:</strong> {lease.unitId?.propertyId?.name || 'N/A'}</p>
              <p><strong>Unit:</strong> {lease.unitId?.unitNumber || 'N/A'}</p>
              <p><strong>Status:</strong> <span className="badge">{lease.status}</span></p>
            </div>
            <div>
              <p><strong>Start Date:</strong> {new Date(lease.startDate).toLocaleDateString()}</p>
              <p><strong>End Date:</strong> {new Date(lease.endDate).toLocaleDateString()}</p>
              <p><strong>Security Deposit:</strong> TTD ${Number(lease.securityDeposit || 0).toLocaleString()}</p>
            </div>
          </div>
        )}
      </section>

      {/* Payment History */}
      <section className="card" style={{ marginBottom: '20px' }}>
        <h2>Payment History</h2>
        {payments.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No payments recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Period</th>
                  <th>Amount (TTD)</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                    <td>{p.period}</td>
                    <td>${Number(p.amount).toLocaleString()}</td>
                    <td>{p.method}</td>
                    <td>{p.reference || '—'}</td>
                    <td>
                      <span className="badge">
                        {p.isVoided ? 'Voided' : 'Recorded'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* My Applications */}
      <section className="card" style={{ marginBottom: '20px' }}>
        <h2>My Rental Applications</h2>
        {!applications || applications.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>You have not submitted any applications yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>{app.unitId?.unitNumber || app.unitId}</td>
                    <td><span className="badge">{app.status}</span></td>
                    <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                    <td>
                      {['Submitted', 'Under review'].includes(app.status) && (
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleWithdrawApp(app._id)}
                        >
                          Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Maintenance Requests */}
      <div className="grid">
        <section className="card">
          <h2>Submit Maintenance Request</h2>
          {!lease ? (
            <p style={{ color: 'var(--text-muted)' }}>
              An active lease is required to submit maintenance requests.
            </p>
          ) : (
            <form onSubmit={handleMaintenanceSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="m-title">Title (5–100 chars)</label>
                <input
                  id="m-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Leaking kitchen sink pipe"
                />
              </div>

              <div className="form-group">
                <label htmlFor="m-category">Category</label>
                <select
                  id="m-category"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="m-priority">Priority</label>
                <select
                  id="m-priority"
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="m-desc">Description (min 20 chars)</label>
                <textarea
                  id="m-desc"
                  rows="4"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the issue and where it is located..."
                />
              </div>

              {formErr && <p className="error-text" style={{ marginBottom: '10px' }}>{formErr}</p>}
              {formMsg && <p className="success-text" style={{ marginBottom: '10px' }}>{formMsg}</p>}

              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </form>
          )}
        </section>

        <section className="card">
          <h2>My Maintenance Requests</h2>
          {requests.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No maintenance requests yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {requests.map((req) => (
                <article
                  key={req._id}
                  style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>{req.title}</strong>
                    <span className="badge">{req.status}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {req.category} • {req.priority} priority
                  </p>
                  <p style={{ fontSize: '0.9rem', marginTop: '6px' }}>{req.description}</p>
                  {req.status === 'Resolved' && (
                    <button
                      className="btn btn-sm"
                      style={{ marginTop: '8px' }}
                      onClick={() => handleCloseRequest(req._id)}
                    >
                      Confirm Closure
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}