import { useState } from 'react';
import api from '../services/api';
import { useFetch } from '../hooks/useFetch';

const REGIONS = ['Port of Spain', 'San Fernando', 'Siparia', 'Chaguanas', 'Point Fortin', 'Princes Town', 'Diego Martin', 'Arima', 'Tobago'];
const PROPERTY_TYPES = ['Apartment', 'House', 'Townhouse', 'Commercial'];
const PAYMENT_METHODS = ['Cash', 'Bank transfer', 'Cheque'];
const MAINT_STATUSES = ['Open', 'In progress', 'Resolved', 'Closed'];

export default function ManagerDashboard() {
  const { data: stats, loading, error, refetch } = useFetch('/dashboard/manager');
  const { data: properties, refetch: refetchProps } = useFetch('/properties');
  const { data: units, refetch: refetchUnits } = useFetch('/units');
  const { data: applications, refetch: refetchApps } = useFetch('/applications');
  const { data: leases, refetch: refetchLeases } = useFetch('/leases');
  const { data: payments, refetch: refetchPayments } = useFetch('/payments');
  const { data: requests, refetch: refetchMaint } = useFetch('/maintenance');

  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Forms
  const [propForm, setPropForm] = useState({
    name: '',
    address: '',
    region: 'Port of Spain',
    type: 'Apartment',
    description: '',
    bedrooms: 3,
    bathrooms: 2,
    monthlyRent: '',
  });
  const [unitForm, setUnitForm] = useState({
    propertyId: '',
    unitNumber: '',
    bedrooms: 1,
    bathrooms: 1,
    monthlyRent: '',
  });
  const [payForm, setPayForm] = useState({
    leaseId: '',
    amount: '',
    period: new Date().toISOString().slice(0, 7),
    method: 'Bank transfer',
    reference: '',
  });

  function clearFeedback() {
    setMsg('');
    setErr('');
  }

  async function handleCreateProperty(e) {
    e.preventDefault();
    clearFeedback();
    if (!propForm.name.trim() || !propForm.address.trim()) {
      setErr('Property name and address are required.');
      return;
    }
    if (propForm.type === 'House' && Number(propForm.monthlyRent) <= 0) {
      setErr('Enter a positive monthly rent for the house.');
      return;
    }
    try {
      const payload = {
        name: propForm.name.trim(),
        address: propForm.address.trim(),
        region: propForm.region,
        type: propForm.type,
        description: propForm.description,
      };
      if (propForm.type === 'House') {
        payload.bedrooms = Number(propForm.bedrooms);
        payload.bathrooms = Number(propForm.bathrooms);
        payload.monthlyRent = Number(propForm.monthlyRent);
      }

      await api.post('/properties', payload);
      setPropForm({
        name: '',
        address: '',
        region: 'Port of Spain',
        type: 'Apartment',
        description: '',
        bedrooms: 3,
        bathrooms: 2,
        monthlyRent: '',
      });
      setMsg('Property created.');
      refetchProps();
      refetchUnits();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not create property.');
    }
  }

  async function handleDeleteProperty(id) {
    if (!window.confirm('Delete this property? Properties with active leases cannot be deleted.')) return;
    clearFeedback();
    try {
      await api.delete(`/properties/${id}`);
      setMsg('Property deleted.');
      refetchProps();
      refetchUnits();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not delete property.');
    }
  }

  async function handleCreateUnit(e) {
    e.preventDefault();
    clearFeedback();
    if (!unitForm.propertyId || !unitForm.unitNumber.trim() || Number(unitForm.monthlyRent) <= 0) {
      setErr('Select a property, enter a unit number, and provide a positive monthly rent.');
      return;
    }
    try {
      await api.post(`/properties/${unitForm.propertyId}/units`, {
        unitNumber: unitForm.unitNumber.trim(),
        bedrooms: Number(unitForm.bedrooms),
        bathrooms: Number(unitForm.bathrooms),
        monthlyRent: Number(unitForm.monthlyRent),
      });
      setUnitForm({ propertyId: '', unitNumber: '', bedrooms: 1, bathrooms: 1, monthlyRent: '' });
      setMsg('Unit added.');
      refetchUnits();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not add unit.');
    }
  }

  async function handleDeleteUnit(propertyId, unitId) {
    if (!window.confirm('Delete this unit? Units with active leases cannot be deleted.')) return;
    clearFeedback();
    try {
      await api.delete(`/properties/${propertyId}/units/${unitId}`);
      setMsg('Unit deleted.');
      refetchUnits();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not delete unit.');
    }
  }

  async function handleAppDecision(id, status) {
    clearFeedback();
    try {
      await api.patch(`/applications/${id}/review`, { status });
      setMsg(`Application ${status.toLowerCase()}.`);
      refetchApps();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not update application.');
    }
  }

  async function handleLeaseStatus(id, status) {
    if (status === 'Terminated' && !window.confirm('Terminate this lease and set the unit back to Vacant?')) return;
    clearFeedback();
    try {
      await api.patch(`/leases/${id}/status`, { status });
      setMsg(`Lease marked as ${status}.`);
      refetchLeases();
      refetchUnits();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not update lease status.');
    }
  }

  async function handleRecordPayment(e) {
    e.preventDefault();
    clearFeedback();
    if (!payForm.leaseId || Number(payForm.amount) <= 0) {
      setErr('Select a lease and enter a positive TTD amount.');
      return;
    }
    try {
      await api.post('/payments', {
        ...payForm,
        amount: Number(payForm.amount),
      });
      setPayForm((p) => ({ ...p, amount: '', reference: '' }));
      setMsg('Payment recorded.');
      refetchPayments();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not record payment.');
    }
  }

  async function handleVoidPayment(id) {
    const reason = window.prompt('Enter the reason for voiding this payment:');
    if (!reason || !reason.trim()) return;
    clearFeedback();
    try {
      await api.patch(`/payments/${id}/void`, { reason: reason.trim() });
      setMsg('Payment voided.');
      refetchPayments();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not void payment.');
    }
  }

  async function handleMaintenanceStatus(id, status) {
    clearFeedback();
    try {
      await api.patch(`/maintenance/${id}/status`, { status });
      setMsg('Maintenance request updated.');
      refetchMaint();
      refetch();
    } catch (e2) {
      setErr(e2.response?.data?.error || 'Could not update maintenance request.');
    }
  }

  if (loading) return <div className="card">Loading manager dashboard...</div>;
  if (error) return <div className="card error-text">{error}</div>;

  return (
    <div>
      <h1>Property Manager Dashboard</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
        Manage your properties, units, applications, leases, payments, and maintenance requests.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
        {['overview', 'properties', 'applications', 'leases', 'payments', 'maintenance'].map((t) => (
          <button
            key={t}
            type="button"
            className={`btn btn-sm ${tab === t ? '' : 'btn-light'}`}
            onClick={() => { setTab(t); clearFeedback(); }}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {err && <p className="error-text" style={{ marginBottom: '12px' }}>{err}</p>}
      {msg && <p className="success-text" style={{ marginBottom: '12px' }}>{msg}</p>}

      {tab === 'overview' && (
        <>
          <div className="stats-grid" style={{ marginBottom: '20px' }}>
            <div className="stat-card">
              <div className="stat-label">Properties</div>
              <div className="stat-value">{stats?.totalProperties ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Units</div>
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
              <div className="stat-label">Rent Due This Month</div>
              <div className="stat-value">TTD ${Number(stats?.rentDue ?? 0).toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Overdue Leases</div>
              <div className="stat-value">{stats?.overdueLeases ?? 0}</div>
            </div>
          </div>

          <section className="card">
            <h2>Overdue Tenants</h2>
            {!stats?.overdueTenants || stats.overdueTenants.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No overdue tenants right now.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Tenant</th>
                      <th>Unit</th>
                      <th>Period</th>
                      <th>Balance (TTD)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.overdueTenants.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.tenantName}</td>
                        <td>{item.unitNumber}</td>
                        <td>{item.period}</td>
                        <td>${Number(item.balance || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {tab === 'properties' && (
        <div className="grid">
          <section className="card">
            <h2>Add Property</h2>
            <form onSubmit={handleCreateProperty}>
              <div className="form-group">
                <label>Property Name</label>
                <input value={propForm.name} onChange={(e) => setPropForm({ ...propForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input value={propForm.address} onChange={(e) => setPropForm({ ...propForm, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Region</label>
                <select value={propForm.region} onChange={(e) => setPropForm({ ...propForm, region: e.target.value })}>
                  {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={propForm.type} onChange={(e) => setPropForm({ ...propForm, type: e.target.value })}>
                  {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {propForm.type === 'House' && (
                <>
                  <div className="form-group">
                    <label>Bedrooms (0–10)</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={propForm.bedrooms}
                      onChange={(e) => setPropForm({ ...propForm, bedrooms: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Bathrooms (0–10)</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={propForm.bathrooms}
                      onChange={(e) => setPropForm({ ...propForm, bathrooms: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Monthly Rent (TTD)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={propForm.monthlyRent}
                      onChange={(e) => setPropForm({ ...propForm, monthlyRent: e.target.value })}
                    />
                  </div>
                </>
              )}

              <button type="submit" className="btn">Create Property</button>
            </form>
          </section>

          <section className="card">
            <h2>Add Unit</h2>
            <form onSubmit={handleCreateUnit}>
              <div className="form-group">
                <label>Property</label>
                <select value={unitForm.propertyId} onChange={(e) => setUnitForm({ ...unitForm, propertyId: e.target.value })}>
                  <option value="">Select property...</option>
                  {(properties || []).map((p) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Unit Number</label>
                <input value={unitForm.unitNumber} onChange={(e) => setUnitForm({ ...unitForm, unitNumber: e.target.value })} placeholder="e.g., A1" />
              </div>
              <div className="form-group">
                <label>Bedrooms (0–10)</label>
                <input type="number" min="0" max="10" value={unitForm.bedrooms} onChange={(e) => setUnitForm({ ...unitForm, bedrooms: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Bathrooms (0–10)</label>
                <input type="number" min="0" max="10" value={unitForm.bathrooms} onChange={(e) => setUnitForm({ ...unitForm, bathrooms: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Monthly Rent (TTD)</label>
                <input type="number" min="0.01" step="0.01" value={unitForm.monthlyRent} onChange={(e) => setUnitForm({ ...unitForm, monthlyRent: e.target.value })} />
              </div>
              <button type="submit" className="btn">Add Unit</button>
            </form>
          </section>

          <section className="card" style={{ gridColumn: '1 / -1' }}>
            <h2>My Properties</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Name</th><th>Address</th><th>Region</th><th>Type</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {(properties || []).map((p) => (
                    <tr key={p._id}>
                      <td>{p.name}</td>
                      <td>{p.address}</td>
                      <td>{p.region}</td>
                      <td>{p.type}</td>
                      <td>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDeleteProperty(p._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card" style={{ gridColumn: '1 / -1' }}>
            <h2>Units</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Unit</th><th>Beds / Baths</th><th>Rent (TTD)</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {(units || []).map((u) => (
                    <tr key={u._id}>
                      <td>{u.unitNumber}</td>
                      <td>{u.bedrooms} / {u.bathrooms}</td>
                      <td>${Number(u.monthlyRent).toLocaleString()}</td>
                      <td><span className="badge">{u.status}</span></td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeleteUnit(u.propertyId?._id || u.propertyId, u._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'applications' && (
        <section className="card">
          <h2>Rental Applications</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tenant</th><th>Unit</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {(applications || []).map((a) => (
                  <tr key={a._id}>
                    <td>{a.tenantId?.name || a.tenantId}</td>
                    <td>{a.unitId?.unitNumber || a.unitId}</td>
                    <td><span className="badge">{a.status}</span></td>
                    <td>
                      {['Submitted', 'Under review'].includes(a.status) && (
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <button className="btn btn-sm" onClick={() => handleAppDecision(a._id, 'Approved')}>Approve</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleAppDecision(a._id, 'Rejected')}>Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'leases' && (
        <section className="card">
          <h2>Leases</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Tenant</th><th>Unit</th><th>Dates</th><th>Rent (TTD)</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {(leases || []).map((l) => (
                  <tr key={l._id}>
                    <td>{l.tenantId?.name || l.tenantId}</td>
                    <td>{l.unitId?.unitNumber || l.unitId}</td>
                    <td>{new Date(l.startDate).toLocaleDateString()} – {new Date(l.endDate).toLocaleDateString()}</td>
                    <td>${Number(l.monthlyRent).toLocaleString()}</td>
                    <td><span className="badge">{l.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {l.status === 'Draft' && (
                          <button className="btn btn-sm" onClick={() => handleLeaseStatus(l._id, 'Active')}>Activate</button>
                        )}
                        {l.status === 'Active' && (
                          <button className="btn btn-sm btn-danger" onClick={() => handleLeaseStatus(l._id, 'Terminated')}>Terminate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'payments' && (
        <div className="grid">
          <section className="card">
            <h2>Record Payment</h2>
            <form onSubmit={handleRecordPayment}>
              <div className="form-group">
                <label>Lease</label>
                <select value={payForm.leaseId} onChange={(e) => setPayForm({ ...payForm, leaseId: e.target.value })}>
                  <option value="">Select active lease...</option>
                  {(leases || []).filter((l) => l.status === 'Active').map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.tenantId?.name || 'Tenant'} — Unit {l.unitId?.unitNumber || ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Amount (TTD)</label>
                <input type="number" min="0.01" step="0.01" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Period (YYYY-MM)</label>
                <input value={payForm.period} onChange={(e) => setPayForm({ ...payForm, period: e.target.value })} placeholder="2026-12" />
              </div>
              <div className="form-group">
                <label>Method</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Reference</label>
                <input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="Receipt / transfer ref" />
              </div>
              <button type="submit" className="btn">Record Payment</button>
            </form>
          </section>

          <section className="card" style={{ gridColumn: '1 / -1' }}>
            <h2>Payment Records</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Period</th><th>Amount (TTD)</th><th>Method</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {(payments || []).map((p) => (
                    <tr key={p._id}>
                      <td>{p.period}</td>
                      <td>${Number(p.amount).toLocaleString()}</td>
                      <td>{p.method}</td>
                      <td><span className="badge">{p.isVoided ? 'Voided' : 'Recorded'}</span></td>
                      <td>
                        {!p.isVoided && (
                          <button className="btn btn-sm btn-danger" onClick={() => handleVoidPayment(p._id)}>Void</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'maintenance' && (
        <section className="card">
          <h2>Maintenance Requests</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Title</th><th>Category</th><th>Priority</th><th>Status</th><th>Update</th></tr>
              </thead>
              <tbody>
                {(requests || []).map((r) => (
                  <tr key={r._id}>
                    <td>{r.title}</td>
                    <td>{r.category}</td>
                    <td>{r.priority}</td>
                    <td><span className="badge">{r.status}</span></td>
                    <td>
                      <select
                        value={r.status}
                        onChange={(e) => handleMaintenanceStatus(r._id, e.target.value)}
                      >
                        {MAINT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}