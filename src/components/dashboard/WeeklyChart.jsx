import { formatDuration } from '../../utils/dates';

export default function WeeklyChart({
  data = [],
  title = 'This Week Study Hours',
  subtitle = 'Completed vs planned study time',
}) {
  const maxMinutes = Math.max(
    120,
    ...data.map((day) => day.plannedMinutes)
  );
  const totalPlanned = data.reduce((sum, d) => sum + d.plannedMinutes, 0);
  const totalCompleted = data.reduce((sum, d) => sum + d.completedMinutes, 0);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="page-subtitle">
            {subtitle} · {formatDuration(totalCompleted)} done / {formatDuration(totalPlanned)} planned
          </p>
        </div>
        <div className="chart-legend" aria-hidden="true">
          <span className="legend-item">
            <span className="legend-swatch completed" />
            Done
          </span>
          <span className="legend-item">
            <span className="legend-swatch planned" />
            Planned
          </span>
        </div>
      </div>

      <div className="weekly-chart" role="img" aria-label="Weekly study hours bar chart">
        {data.map((day) => {
          const plannedPct = Math.round((day.plannedMinutes / maxMinutes) * 100);
          const completedPct =
            day.plannedMinutes === 0
              ? 0
              : Math.round((day.completedMinutes / day.plannedMinutes) * 100);

          return (
            <div key={day.date} className="chart-col" title={`${day.label}: ${formatDuration(day.completedMinutes)} done / ${formatDuration(day.plannedMinutes)} planned`}>
              <div className="chart-bar-wrap">
                <div
                  className="chart-bar-planned"
                  style={{ height: `${plannedPct}%` }}
                >
                  <div
                    className="chart-bar-completed"
                    style={{ height: `${completedPct}%` }}
                  />
                </div>
              </div>
              <span className="chart-day">{day.label}</span>
              <span className="chart-hrs">
                {(day.completedMinutes / 60).toFixed(1)}h
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
