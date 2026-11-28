import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/api';
import { ErrorBanner, LoadingSpinner } from '../components/CommonUI';
import './AdminUsers.css';

const ROLES = ['CUSTOMER', 'TECHNICIAN', 'SERVICE_ADVISOR', 'ADMIN'];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [draftRoles, setDraftRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getUsers();
      setUsers(Array.isArray(data) ? data : []);
      setDraftRoles(Object.fromEntries((Array.isArray(data) ? data : []).map((u) => [u.username, u.role])));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load users. Confirm this account has ADMIN privileges.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial data fetch is an external synchronization point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers();
  }, [loadUsers]);

  const saveRole = async (username) => {
    setSaving(username);
    setNotice('');
    setError('');
    try {
      const updated = await adminApi.updateRole(username, draftRoles[username]);
      setUsers((current) => current.map((u) => u.username === username ? updated : u));
      setNotice(`Role updated for ${username}. They must sign out and sign in again for the new role to appear in their JWT.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Role update failed. Check the account permissions.');
    } finally {
      setSaving('');
    }
  };

  return (
    <div className="admin-users-page">
      <div className="page-heading-row">
        <div>
          <p className="eyebrow">ACCESS CONTROL</p>
          <h1>User &amp; Role Management</h1>
          <p className="muted-copy">Manage staff access with server-enforced roles.</p>
        </div>
        <button className="btn btn-secondary" onClick={loadUsers} disabled={loading}>Refresh users</button>
      </div>

      <div className="admin-notice">
        <strong>Security note</strong>
        <span>Public registration creates Customer accounts only. Assign privileged roles only to trusted staff.</span>
      </div>
      {notice && <div className="admin-feedback success">{notice}</div>}
      {error && <ErrorBanner message={error} onRetry={loadUsers} />}

      <section className="admin-users-panel">
        <div className="panel-header">
          <div><h2>Registered accounts</h2><p>{users.length} account{users.length === 1 ? '' : 's'} found</p></div>
        </div>
        {loading ? <LoadingSpinner message="Loading user accounts..." /> : users.length === 0 ? (
          <div className="admin-empty">No accounts were returned by the authentication service.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Current role</th><th>Assign role</th><th>Action</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id || user.username}>
                    <td><div className="admin-user-cell"><span className="admin-avatar">{user.username?.slice(0, 1)?.toUpperCase() || 'U'}</span><div><strong>{user.username}</strong><small>Account ID #{user.id}</small></div></div></td>
                    <td><span className={`admin-role-chip ${user.role?.toLowerCase()}`}>{user.role}</span></td>
                    <td><select aria-label={`Role for ${user.username}`} value={draftRoles[user.username] || user.role} onChange={(e) => setDraftRoles((prev) => ({ ...prev, [user.username]: e.target.value }))}>{ROLES.map((role) => <option key={role} value={role}>{role.replace('_', ' ')}</option>)}</select></td>
                    <td><button className="btn btn-primary btn-sm" disabled={saving === user.username || draftRoles[user.username] === user.role} onClick={() => saveRole(user.username)}>{saving === user.username ? 'Saving…' : 'Save role'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
