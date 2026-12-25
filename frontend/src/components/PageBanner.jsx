export default function PageBanner({ badge, title, subtitle, children }) {
  return (
    <section className="gs-page-banner">
      <div className="container position-relative" style={{ zIndex: 2 }}>
        {badge && <span className="gs-badge-glass mb-3">{badge}</span>}
        <h1 className="display-6 fw-bold mb-2">{title}</h1>
        {subtitle && (
          <p className="lead text-light opacity-75 mb-0" style={{ maxWidth: 680 }}>
            {subtitle}
          </p>
        )}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </section>
  );
}
