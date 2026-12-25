export function StatKpiCard({ label, value, subtext, icon: Icon, tone = 'navy' }) {
  const toneClass =
    tone === 'teal'
      ? 'accent'
      : tone === 'amber'
        ? 'warning'
        : tone === 'emerald'
          ? 'success'
          : '';

  const iconBg =
    tone === 'teal'
      ? 'rgba(13, 148, 136, 0.12)'
      : tone === 'amber'
        ? 'rgba(217, 119, 6, 0.12)'
        : tone === 'emerald'
          ? 'rgba(5, 150, 105, 0.12)'
          : 'rgba(15, 41, 66, 0.08)';

  const iconColor =
    tone === 'teal'
      ? '#0d9488'
      : tone === 'amber'
        ? '#d97706'
        : tone === 'emerald'
          ? '#059669'
          : '#0f2942';

  return (
    <div className={`gs-card gs-card-hover gs-stat-card ${toneClass} p-3 h-100`}>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div>
          <div className="small text-muted fw-medium mb-1">{label}</div>
          <div className="fs-3 fw-bold gs-text-primary lh-1">{value}</div>
          {subtext && (
            <div className="text-muted mt-2" style={{ fontSize: '0.76rem' }}>
              {subtext}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 42, height: 42, backgroundColor: iconBg, color: iconColor }}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Responsive horizontal/vertical SVG bar chart driven strictly by live backend arrays.
 * data: Array<{ label: string, value: number, color?: string }>
 */
export function BarChartCard({ title, subtitle, data = [], emptyMessage = 'No data yet.' }) {
  const maxVal = Math.max(...data.map((d) => d.value || 0), 0);
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0);

  return (
    <div className="gs-card p-4 h-100">
      <div className="mb-3">
        <h5 className="fw-bold gs-text-primary fs-6 mb-1">{title}</h5>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="text-center text-muted small py-4 bg-light rounded-3">
          {emptyMessage}
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {data.map((item, idx) => {
            const pct = maxVal > 0 ? Math.round(((item.value || 0) / maxVal) * 100) : 0;
            const barColor =
              item.color || (idx % 2 === 0 ? '#0f2942' : '#0d9488');
            return (
              <div key={item.label}>
                <div className="d-flex justify-content-between small mb-1">
                  <span className="fw-medium text-dark text-truncate me-2">{item.label}</span>
                  <span className="fw-bold gs-text-primary">{item.value}</span>
                </div>
                <div
                  className="rounded-pill overflow-hidden"
                  style={{ height: 10, backgroundColor: '#e9eff5' }}
                >
                  <div
                    style={{
                      width: `${Math.max(pct, item.value > 0 ? 4 : 0)}%`,
                      height: '100%',
                      backgroundColor: barColor,
                      borderRadius: 999,
                      transition: 'width 0.45s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Crisp vertical column chart for monthly trends.
 * data: Array<{ label: string, value: number }>
 */
export function MonthlyColumnChart({
  title,
  subtitle,
  data = [],
  emptyMessage = 'No activity recorded yet.',
  barColor = '#0d9488',
}) {
  const maxVal = Math.max(...data.map((d) => d.value || 0), 0);
  const hasData = maxVal > 0;

  return (
    <div className="gs-card p-4 h-100">
      <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h5 className="fw-bold gs-text-primary fs-6 mb-1">{title}</h5>
          {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
        </div>
        <span className="badge gs-bg-teal-soft gs-text-teal">Live Data</span>
      </div>

      {!hasData ? (
        <div className="text-center text-muted small py-5 bg-light rounded-3">
          {emptyMessage}
        </div>
      ) : (
        <div className="d-flex align-items-end justify-content-between gap-2 pt-3" style={{ height: 210 }}>
          {data.map((item) => {
            const heightPct = maxVal > 0 ? Math.max((item.value / maxVal) * 100, item.value > 0 ? 8 : 2) : 2;
            return (
              <div
                key={item.label}
                className="d-flex flex-column align-items-center justify-content-end h-100 flex-grow-1"
                style={{ minWidth: 32 }}
              >
                <span className="small fw-bold gs-text-primary mb-1" style={{ fontSize: '0.72rem' }}>
                  {item.value > 0 ? item.value : ''}
                </span>
                <div
                  className="w-100 rounded-top"
                  title={`${item.label}: ${item.value}`}
                  style={{
                    maxWidth: 42,
                    height: `${heightPct}%`,
                    background:
                      item.value > 0
                        ? `linear-gradient(180deg, ${barColor} 0%, #0f2942 100%)`
                        : '#e9eff5',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.45s ease',
                  }}
                />
                <span
                  className="text-muted mt-2 text-center"
                  style={{ fontSize: '0.7rem', whiteSpace: 'nowrap' }}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Donut chart powered by CSS conic-gradient — crisp at every resolution, zero extra packages.
 * segments: Array<{ label: string, value: number, color: string }>
 */
export function DonutChartCard({ title, subtitle, segments = [], emptyMessage = 'No records yet.' }) {
  const total = segments.reduce((sum, s) => sum + (s.value || 0), 0);

  let currentDeg = 0;
  const gradientParts = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const start = currentDeg;
      const sweep = (s.value / total) * 360;
      currentDeg += sweep;
      return `${s.color} ${start.toFixed(1)}deg ${currentDeg.toFixed(1)}deg`;
    });

  const conicBg =
    total > 0 ? `conic-gradient(${gradientParts.join(', ')})` : 'conic-gradient(#e5ecf3 0deg 360deg)';

  return (
    <div className="gs-card p-4 h-100">
      <div className="mb-3">
        <h5 className="fw-bold gs-text-primary fs-6 mb-1">{title}</h5>
        {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div className="text-center text-muted small py-5 bg-light rounded-3">
          {emptyMessage}
        </div>
      ) : (
        <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
          <div
            className="position-relative rounded-circle flex-shrink-0"
            style={{ width: 150, height: 150, background: conicBg }}
          >
            <div
              className="rounded-circle bg-white d-flex flex-column align-items-center justify-content-center shadow-sm"
              style={{
                position: 'absolute',
                inset: 24,
              }}
            >
              <span className="fs-4 fw-bold gs-text-primary lh-1">{total}</span>
              <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                Total
              </span>
            </div>
          </div>

          <div className="d-flex flex-column gap-2 w-100 small">
            {segments.map((seg) => (
              <div key={seg.label} className="d-flex justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="rounded-circle flex-shrink-0"
                    style={{ width: 10, height: 10, backgroundColor: seg.color }}
                  />
                  <span className="text-secondary">{seg.label}</span>
                </div>
                <span className="fw-bold gs-text-primary">
                  {seg.value}{' '}
                  <span className="text-muted fw-normal">
                    ({Math.round((seg.value / total) * 100)}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Helper to bucket ISO timestamps into the last 6 calendar months using real DB records.
 */
export function buildLast6MonthsSeries(items = [], dateGetter = (x) => x.createdAt) {
  const now = new Date();
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'short' }),
      value: 0,
    });
  }
  const map = new Map(buckets.map((b) => [b.key, b]));
  items.forEach((item) => {
    const raw = dateGetter(item);
    if (!raw) return;
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (map.has(key)) {
      map.get(key).value += 1;
    }
  });
  return buckets;
}
