import { useEffect, useState } from 'react';
import { FaBan, FaCheckCircle, FaUsers } from 'react-icons/fa';
import { getAllUsers, updateUserStatus } from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosInstance';
import ActionModal from '../../components/ActionModal';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ManageUsers() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [targetUser, setTargetUser] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      setUsers((await getAllUsers()) || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load registered users.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleConfirmToggle = async () => {
    if (!targetUser) return;
    const nextActive = !targetUser.active;
    setBusyId(targetUser.id);
    try {
      const updated = await updateUserStatus(targetUser.id, nextActive);
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updated : u)));
      toast.success(
        `User "${updated.fullName}" is now ${updated.active ? 'ACTIVE' : 'INACTIVE'}.`
      );
      setTargetUser(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update user status.'));
    } finally {
      setBusyId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesRole = !roleFilter || u.role === roleFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      u.fullName?.toLowerCase().includes(term) ||
      u.email?.toLowerCase().includes(term) ||
      u.city?.toLowerCase().includes(term);
    return matchesRole && matchesSearch;
  });

  if (loading) return <Loading message="Loading registered users..." />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1">Manage Users</h3>
          <p className="text-muted small mb-0">
            View all {users.length} registered accounts and activate or deactivate access.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <input
            type="text"
            className="form-control form-control-sm w-auto"
            placeholder="Search name, email, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select form-select-sm w-auto"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="DONOR">DONOR</option>
            <option value="NGO">NGO</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={FaUsers}
          title="No users matched your filter"
          description="Try clearing search keywords or switching the role filter."
        />
      ) : (
        <div className="gs-card p-3">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="small text-muted">
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email / Phone</th>
                  <th>City</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="text-muted">#{u.id}</td>
                      <td className="fw-semibold gs-text-primary">
                        {u.fullName}
                        {isSelf && <span className="badge text-bg-light border ms-2">You</span>}
                      </td>
                      <td className="small">
                        <div>{u.email}</div>
                        <div className="text-muted">{u.phone || '—'}</div>
                      </td>
                      <td className="small">{u.city || '—'}</td>
                      <td>
                        <StatusBadge status={u.role} />
                      </td>
                      <td>
                        <StatusBadge status={u.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            u.active ? 'btn-outline-danger' : 'btn-outline-success'
                          }`}
                          disabled={busyId === u.id || (isSelf && u.active)}
                          onClick={() => setTargetUser(u)}
                        >
                          {u.active ? (
                            <>
                              <FaBan className="me-1" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <FaCheckCircle className="me-1" />
                              Activate
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ActionModal
        open={Boolean(targetUser)}
        title={`${targetUser?.active ? 'Deactivate' : 'Activate'} "${targetUser?.fullName || ''}"?`}
        description={
          targetUser?.active
            ? 'Deactivated accounts will be blocked from signing in until re-activated by an administrator.'
            : 'Activating restores sign-in and portal access for this account.'
        }
        confirmLabel={targetUser?.active ? 'Deactivate Account' : 'Activate Account'}
        confirmVariant={targetUser?.active ? 'danger' : 'success'}
        busy={busyId === targetUser?.id}
        onConfirm={handleConfirmToggle}
        onClose={() => setTargetUser(null)}
      />
    </div>
  );
}
