export function SkeletonBookCard() {
  return (
    <div className="gs-card p-3 h-100">
      <div className="gs-skeleton mb-3" style={{ height: 148 }} />
      <div className="gs-skeleton mb-2" style={{ height: 18, width: '75%' }} />
      <div className="gs-skeleton mb-3" style={{ height: 14, width: '50%' }} />
      <div className="gs-skeleton mb-2" style={{ height: 12, width: '90%' }} />
      <div className="gs-skeleton mb-3" style={{ height: 12, width: '65%' }} />
      <div className="d-flex gap-2 mt-3">
        <div className="gs-skeleton flex-grow-1" style={{ height: 34 }} />
        <div className="gs-skeleton flex-grow-1" style={{ height: 34 }} />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6, colClass = 'col-md-6 col-lg-4' }) {
  return (
    <div className="row g-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div className={colClass} key={idx}>
          <SkeletonBookCard />
        </div>
      ))}
    </div>
  );
}
