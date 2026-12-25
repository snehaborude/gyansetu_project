import { FaBookOpen } from 'react-icons/fa';

export default function EmptyState({
  icon: Icon = FaBookOpen,
  title = 'Nothing to display yet',
  description = '',
  action = null,
}) {
  return (
    <div className="gs-card p-5 text-center">
      <div className="gs-step-icon mx-auto mb-3">
        <Icon size={24} />
      </div>
      <h5 className="fw-bold gs-text-primary mb-2">{title}</h5>
      {description && (
        <p className="text-muted small mx-auto mb-3" style={{ maxWidth: 460 }}>
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
