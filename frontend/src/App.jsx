import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

function Placeholder({ title, subtitle }) {
  return (
    <div className="card">
      <h1>{title}</h1>
      <p style={{ color: '#52606d', marginTop: '0.5rem' }}>{subtitle}</p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Placeholder
                title="Vacant Rental Listings"
                subtitle="Search apartments, houses, townhouses, and commercial units across Trinidad & Tobago."
              />
            }
          />
          <Route path="/login" element={<Placeholder title="Login" subtitle="Sign in to your account." />} />
          <Route path="/register" element={<Placeholder title="Create Tenant Account" subtitle="Register to apply for vacant units." />} />

          <Route
            path="/tenant"
            element={
              <ProtectedRoute allowedRoles={['Tenant']}>
                <Placeholder title="Tenant Dashboard" subtitle="View your lease, balance, payments, and maintenance requests." />
              </ProtectedRoute>
            }
          />
          <Route
            path="/manager"
            element={
              <ProtectedRoute allowedRoles={['Property Manager']}>
                <Placeholder title="Property Manager Dashboard" subtitle="Manage your properties, leases, payments, and maintenance." />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['Administrator']}>
                <Placeholder title="Administrator Dashboard" subtitle="Company-wide metrics, properties, and user management." />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Placeholder title="My Profile" subtitle="Update your name, phone number, or password." />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}