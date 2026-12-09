export default function StatCard({ title, value, hint, accentColor }) {
  return (
    <div className="card stat-card">
      <div className="stat-top">
        <span>{title}</span>
        {accentColor && (
          <span
            className="color-dot"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}
