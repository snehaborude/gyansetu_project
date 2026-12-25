const STATUS_CLASS_MAP = {
  AVAILABLE: 'text-bg-success',
  VERIFIED: 'text-bg-success',
  DELIVERED: 'text-bg-success',
  ACTIVE: 'text-bg-success',
  REQUESTED: 'text-bg-info',
  PENDING: 'text-bg-warning',
  ACCEPTED: 'text-bg-primary',
  PICKED_UP: 'text-bg-info',
  REJECTED: 'text-bg-danger',
  CANCELLED: 'text-bg-secondary',
  INACTIVE: 'text-bg-secondary',
  DONOR: 'text-bg-primary',
  NGO: 'text-bg-info',
  ADMIN: 'text-bg-dark',
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  const badgeClass = STATUS_CLASS_MAP[key] || 'text-bg-secondary';
  return (
    <span className={`badge rounded-pill ${badgeClass}`}>
      {key.replace(/_/g, ' ')}
    </span>
  );
}
