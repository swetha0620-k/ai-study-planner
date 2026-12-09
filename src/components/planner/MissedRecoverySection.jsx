import { AlertCircle, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { formatDisplayDate, formatDuration } from '../../utils/dates';
import { findRecoverySlotsForTask } from '../../utils/progress';
import Button from '../common/Button';

export default function MissedRecoverySection({
  missedTasks,
  allTasks,
  subjects,
  topics,
  settings,
  todayStr,
  onRescheduleToSlot,
  onOpenCustomReschedule,
  onMarkCompleted,
}) {
  if (missedTasks.length === 0) return null;

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  return (
    <section className="card recovery-section" aria-label="Missed study session recovery">
      <div className="card-header" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={20} className="text-danger" aria-hidden="true" />
          <div>
            <h2 className="card-title">
              Missed Sessions Recovery ({missedTasks.length})
            </h2>
            <p className="page-subtitle">
              You missed this session. Let&apos;s find another time to complete it.
            </p>
          </div>
        </div>
      </div>

      <div className="item-list">
        {missedTasks.map((task) => {
          const subject = subjectById.get(task.subjectId);
          const topic = task.topicId ? topicById.get(task.topicId) : null;
          const title = topic
            ? topic.name
            : `${subject?.name || 'Study'} — General Revision`;
          const slots = findRecoverySlotsForTask(
            task,
            allTasks,
            settings,
            todayStr,
            3
          );

          return (
            <div key={task.id} className="recovery-item">
              <div className="recovery-item-top">
                <div className="list-row-text">
                  <div className="session-title-row">
                    {subject && (
                      <span
                        className="color-dot"
                        style={{ backgroundColor: subject.color }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="list-row-title">{title}</span>
                  </div>
                  <div className="list-row-meta">
                    <span>{subject?.name}</span>
                    <span>·</span>
                    <span>
                      Missed from {formatDisplayDate(task.date)} at {task.startTime}
                    </span>
                    <span>·</span>
                    <span>{formatDuration(task.durationMinutes)}</span>
                  </div>
                </div>

                <div className="header-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onMarkCompleted(task.id)}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>Already Done</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenCustomReschedule(task)}
                  >
                    <CalendarClock size={14} aria-hidden="true" />
                    <span>Pick Time</span>
                  </Button>
                </div>
              </div>

              <div className="recovery-slots">
                <span className="recovery-slots-label">Suggested open slots:</span>
                {slots.length === 0 ? (
                  <span className="page-subtitle">
                    No open slots within daily targets this week — use Pick Time.
                  </span>
                ) : (
                  slots.map((slot) => (
                    <Button
                      key={`${task.id}_${slot.date}_${slot.startTime}`}
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        onRescheduleToSlot(task, slot.date, slot.startTime)
                      }
                    >
                      <Clock size={13} aria-hidden="true" />
                      <span>
                        {slot.dayLabel} · {slot.startTime}
                      </span>
                    </Button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
