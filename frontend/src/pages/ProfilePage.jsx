import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function ProfilePage() {
  const { user, logout } = useAuth();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data } = await api.get('/users/me');
        setProfile({
          name: data.data.name || '',
          phone: data.data.phone || '',
        });
      } catch {
        // Fallback to cached user in AuthContext if API is not up yet
      }
    }
    loadProfile();
  }, []);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');

    if (profile.name.trim().length < 2) {
      setProfileErr('Name must be at least 2 characters.');
      return;
    }
    if (!TT_PHONE_REGEX.test(profile.phone.trim())) {
      setProfileErr('Enter a valid Trinidad & Tobago phone number (e.g., 868-555-1234).');
      return;
    }

    setSavingProfile(true);
    try {
      await api.patch('/users/me', {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
      });
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.response?.data?.error || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');

    if (!passwords.currentPassword) {
      setPwErr('Enter your current password.');
      return;
    }
    if (!PASSWORD_REGEX.test(passwords.newPassword)) {
      setPwErr('New password must be at least 8 characters with uppercase, lowercase, and a number.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      await api.patch('/users/me/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg('Password changed successfully.');
    } catch (err) {
      setPwErr(err.response?.data?.error || 'Could not change password.');
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div>
      <h1>My Profile</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
        Signed in as <strong>{user?.email}</strong> <span className="badge">{user?.role}</span>
      </p>

      <div className="grid">
        <section className="card">
          <h2>Account Details</h2>
          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone (T&amp;T)</label>
              <input
                id="phone"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                placeholder="868-555-1234"
              />
            </div>

            {profileErr && <p className="error-text" style={{ marginBottom: '10px' }}>{profileErr}</p>}
            {profileMsg && <p className="success-text" style={{ marginBottom: '10px' }}>{profileMsg}</p>}

            <button type="submit" className="btn" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Change Password</h2>
          <form onSubmit={handlePasswordSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="currentPassword">Current Password</label>
              <input
                id="currentPassword"
                type="password"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password</label>
              <input
                id="newPassword"
                type="password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <input
                id="confirmPassword"
                type="password"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </div>

            {pwErr && <p className="error-text" style={{ marginBottom: '10px' }}>{pwErr}</p>}
            {pwMsg && <p className="success-text" style={{ marginBottom: '10px' }}>{pwMsg}</p>}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn" disabled={savingPw}>
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
              <button type="button" className="btn btn-light" onClick={logout}>
                Sign Out
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}