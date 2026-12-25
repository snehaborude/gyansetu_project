import { FaBan, FaCheck, FaTimesCircle } from 'react-icons/fa';

const STEPS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PICKED_UP', label: 'Picked Up' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export default function TrackingStepper({ status }) {
  const normalized = String(status || '').toUpperCase();

  if (normalized === 'REJECTED') {
    return (
      <div className="d-inline-flex align-items-center gap-1 text-danger small fw-semibold">
        <FaTimesCircle size={13} />
        <span>Request Rejected</span>
      </div>
    );
  }

  if (normalized === 'CANCELLED') {
    return (
      <div className="d-inline-flex align-items-center gap-1 text-secondary small fw-semibold">
        <FaBan size={13} />
        <span>Cancelled</span>
      </div>
    );
  }

  const activeIdx = STEPS.findIndex((s) => s.key === normalized);

  return (
    <div className="gs-stepper" aria-label={`Status: ${normalized}`}>
      {STEPS.map((step, idx) => {
        const done = activeIdx >= idx;
        const current = activeIdx === idx;
        return (
          <div
            key={step.key}
            className={`gs-stepper-item ${done ? 'done' : ''} ${current ? 'current' : ''}`}
          >
            <div className="gs-stepper-dot">
              {done ? <FaCheck size={9} /> : idx + 1}
            </div>
            <div className="gs-stepper-label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}
