import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const REGIONS = ['Port of Spain', 'San Fernando', 'Siparia', 'Chaguanas', 'Point Fortin', 'Princes Town', 'Diego Martin', 'Arima', 'Tobago'];
const PROPERTY_TYPES = ['Apartment', 'House', 'Townhouse', 'Commercial'];

export default function ListingsPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 9;

  const [filters, setFilters] = useState({
    search: '',
    region: '',
    type: '',
    minBedrooms: '',
    minRent: '',
    maxRent: '',
    sort: 'monthlyRent:asc',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function fetchListings(activePage = page, activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      const [sortBy, sortOrder] = activeFilters.sort.split(':');
      const params = {
        page: activePage,
        limit,
        sortBy,
        sortOrder,
      };
      if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
      if (activeFilters.region) params.region = activeFilters.region;
      if (activeFilters.type) params.type = activeFilters.type;
      if (activeFilters.minBedrooms) params.minBedrooms = activeFilters.minBedrooms;
      if (activeFilters.minRent) params.minRent = activeFilters.minRent;
      if (activeFilters.maxRent) params.maxRent = activeFilters.maxRent;

      const { data } = await api.get('/listings', { params });
      setListings(data.data.items || []);
      setTotal(data.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load listings right now.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchListings(page, filters);
  }, [page]);

  function handleChange(e) {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    fetchListings(1, filters);
  }

  function handleReset() {
    const empty = {
      search: '',
      region: '',
      type: '',
      minBedrooms: '',
      minRent: '',
      maxRent: '',
      sort: 'monthlyRent:asc',
    };
    setFilters(empty);
    setPage(1);
    fetchListings(1, empty);
  }

  async function handleApply(unitId, isHouse) {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setMessage('');
    setError('');
    try {
      await api.post('/applications', {
        unitId,
        message: isHouse
          ? 'I am interested in renting this house.'
          : 'I am interested in renting this unit.',
      });
      setMessage('Application submitted successfully.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit application.');
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <h1>Vacant Rental Listings</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Search apartments, houses, townhouses, and commercial units across Trinidad &amp; Tobago.
      </p>

      <form className="card filter-bar" onSubmit={handleSearch}>
        <div className="form-group">
          <label htmlFor="search">Keyword</label>
          <input
            id="search"
            name="search"
            value={filters.search}
            onChange={handleChange}
            placeholder="Property name or address"
          />
        </div>

        <div className="form-group">
          <label htmlFor="region">Region</label>
          <select id="region" name="region" value={filters.region} onChange={handleChange}>
            <option value="">All regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="type">Type</label>
          <select id="type" name="type" value={filters.type} onChange={handleChange}>
            <option value="">All types</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="minBedrooms">Min Beds</label>
          <input
            id="minBedrooms"
            name="minBedrooms"
            type="number"
            min="0"
            max="10"
            value={filters.minBedrooms}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="minRent">Min Rent (TTD)</label>
          <input
            id="minRent"
            name="minRent"
            type="number"
            min="0"
            value={filters.minRent}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="maxRent">Max Rent (TTD)</label>
          <input
            id="maxRent"
            name="maxRent"
            type="number"
            min="0"
            value={filters.maxRent}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="sort">Sort By</label>
          <select id="sort" name="sort" value={filters.sort} onChange={handleChange}>
            <option value="monthlyRent:asc">Rent: Low to High</option>
            <option value="monthlyRent:desc">Rent: High to Low</option>
            <option value="createdAt:desc">Newest First</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" className="btn">Search</button>
          <button type="button" className="btn btn-light" onClick={handleReset}>Reset</button>
        </div>
      </form>

      {error && <p className="error-text" style={{ marginBottom: '12px' }}>{error}</p>}
      {message && <p className="success-text" style={{ marginBottom: '12px' }}>{message}</p>}

      {loading ? (
        <div className="card">Loading vacant listings...</div>
      ) : listings.length === 0 ? (
        <div className="card">No vacant units match your filters.</div>
      ) : (
        <>
          <div className="grid">
            {listings.map((unit) => {
              const isHouse = unit.propertyId?.type === 'House';
              return (
                <article
                key={unit._id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  }}>
                    <div>
                      <span className="badge">{unit.propertyId?.region || 'T&T'}</span>
                      <h2 style={{ marginTop: '8px' }}>
                        {isHouse ? unit.propertyId?.name || 'House' : `${unit.propertyId?.name || 'Property'} : Unit ${unit.unitNumber}`}
                      </h2>
                      
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '8px' }}>{unit.propertyId?.address}</p>
                      <p style={{ fontSize: '0.92rem', marginBottom: '6px' }}>{unit.propertyId?.type} • {unit.bedrooms} Bed • {unit.bathrooms} Bath </p>
                    </div>
                    
                    <div style={{ marginTop: 'auto', paddingTop: '12px' }}>
                      <p style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '12px' }}> TTD ${Number(unit.monthlyRent).toLocaleString()} / month</p>
                      {(!isAuthenticated || user?.role === 'Tenant') && (
                        <button className="btn btn-sm" onClick={() => handleApply(unit._id, isHouse)}>
                          {isAuthenticated ? (isHouse ? 'Apply for House' : 'Apply for Unit') : 'Login to Apply'}
                        </button>
                      )}
                    </div>
                  </article>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Showing page {page} of {totalPages} ({total} total)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn btn-sm btn-light"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-light"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}