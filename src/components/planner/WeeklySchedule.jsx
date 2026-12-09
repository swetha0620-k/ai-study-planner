import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  formatDuration,
  formatShortDate,
  formatTimeRange,
  getTodayString,
  getWeekdayKey,
  getWeekdayLabel,
  timeToMinutes,
} from '../../utils/dates';
import { getTaskStatus } from '../../utils/progress';
import Button from '../common/Button';

const STATUS_BADGE = {
  completed: { label: 'Completed', className: 'badge badge-success', Icon: CheckCircle2 },
  missed: { label: 'Missed', className: 'badge badge-danger', Icon: AlertCircle },
  pending: { label: 'Pending', className: 'badge', Icon: Clock },
};

export default function WeeklySchedule({
  weekDates,
  tasks,
  subjects,
  topics,
  hoursByWeekday,
  onToggleComplete,
  onViewDetails,
  onEdit,
  onDelete,
  onAddForDate,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const todayStr = getTodayString();

  return (
    <div className="weekly-grid">
      {weekDates.map((dateStr) => {
        const weekdayKey = getWeekdayKey(dateStr);
        const dayLabel = getWeekdayLabel(weekdayKey);
        const isToday = dateStr === todayStr;
        const targetHours = Number(hoursByWeekday?.[weekdayKey]) || 0;

        const dayTasks = tasks
          .filter((t) => t.date === dateStr)
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

        const plannedMinutes = dayTasks.reduce(
          (sum, t) => sum + (Number(t.durationMinutes) || 0),
          0
        );

        return (
          <section
            key={dateStr}
            className={`week-day-col ${isToday ? 'is-today' : ''}`}
            aria-label={`${dayLabel} ${formatShortDate(dateStr)}`}
          >
            <header className="week-day-header">
              <div>
                <div className="week-day-title">
                  <span>{dayLabel}</span>
                  {isToday && <span className="today-pill">Today</span>}
                </div>
                <div className="week-day-date">
                  {formatShortDate(dateStr)} · {formatDuration(plannedMinutes)} / {targetHours}h
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onAddForDate(dateStr)}
                aria-label={`Add session on ${dayLabel} ${formatShortDate(dateStr)}`}
                title={`Add session on ${formatShortDate(dateStr)}`}
              >
                <Plus size={15} aria-hidden="true" />
              </Button>
            </header>

            <div className="week-day-body">
              {dayTasks.length === 0 ? (
                <p className="week-day-empty">No sessions</p>
              ) : (
                dayTasks.map((task) => {
                  const subject = subjectById.get(task.subjectId);
                  const topic = task.topicId ? topicById.get(task.topicId) : null;
                  const title = topic ? topic.name : 'General Revision';
                  const status = getTaskStatus(task, todayStr);
                  const statusMeta = STATUS_BADGE[status];
                  const StatusIcon = statusMeta.Icon;

                  return (
                    <article
                      key={task.id}
                      className={`schedule-card schedule-${status}`}
                      style={{ borderLeftColor: subject?.color || 'var(--primary)' }}
                    >
                      <div className="schedule-card-top">
                        <span className={statusMeta.className}>
                          <StatusIcon size={11} aria-hidden="true" />
                          {statusMeta.label}
                        </span>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={task.isCompleted}
                          onChange={() => onToggleComplete(task.id)}
                          aria-label={`Mark ${title} as ${
                            task.isCompleted ? 'incomplete' : 'completed'
                          }`}
                        />
                      </div>

                      <button
                        type="button"
                        className="schedule-card-link"
                        onClick={() => onViewDetails(task)}
                      >
                        <div className="schedule-subject">
                          {subject?.name || 'Subject'}
                        </div>
                        <div
                          className={`schedule-topic ${
                            task.isCompleted ? 'completed' : ''
                          }`}
                        >
                          {title}
                        </div>
                      </button>

                      <div className="schedule-meta">
                        <span>{formatTimeRange(task.startTime, task.durationMinutes)}</span>
                        <span>·</span>
                        <span>{formatDuration(task.durationMinutes)}</span>
                      </div>

                      <div className="schedule-card-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(task)}
                          aria-label={`Edit ${title}`}
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(task)}
                          aria-label={`Delete ${title}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </Button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
