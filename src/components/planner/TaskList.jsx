import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDuration,
  formatTimeRange,
  getTodayString,
} from '../../utils/dates';
import { getTaskStatus } from '../../utils/progress';
import Button from '../common/Button';

const STATUS_CONFIG = {
  completed: { label: 'Completed', className: 'badge badge-success', Icon: CheckCircle2 },
  missed: { label: 'Missed', className: 'badge badge-danger', Icon: AlertCircle },
  pending: { label: 'Pending', className: 'badge', Icon: Clock },
};

export default function TaskList({
  tasks,
  subjects,
  topics,
  onToggleComplete,
  onViewDetails,
  onEdit,
  onDelete,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const todayStr = getTodayString();

  if (tasks.length === 0) {
    return (
      <div className="card empty-state">
        <Calendar size={32} className="empty-icon" aria-hidden="true" />
        <p>No study sessions scheduled for this view.</p>
      </div>
    );
  }

  return (
    <div className="item-list">
      {tasks.map((task) => {
        const subject = subjectById.get(task.subjectId);
        const topic = task.topicId ? topicById.get(task.topicId) : null;
        const title = topic ? topic.name : `${subject?.name || 'Study'} — General Revision`;
        const status = getTaskStatus(task, todayStr);
        const statusMeta = STATUS_CONFIG[status];
        const StatusIcon = statusMeta.Icon;

        return (
          <div
            key={task.id}
            className={`list-row session-row session-${status}`}
          >
            <div className="list-row-left">
              <input
                type="checkbox"
                className="checkbox"
                checked={task.isCompleted}
                onChange={() => onToggleComplete(task.id)}
                aria-label={`Mark ${title} as ${
                  task.isCompleted ? 'incomplete' : 'completed'
                }`}
              />
              <div className="list-row-text">
                <div className="session-title-row">
                  <span
                    className={`list-row-title ${
                      task.isCompleted ? 'completed' : ''
                    }`}
                  >
                    {title}
                  </span>
                  <span className={statusMeta.className}>
                    <StatusIcon size={12} aria-hidden="true" />
                    {statusMeta.label}
                  </span>
                </div>
                <div className="list-row-meta">
                  {subject && (
                    <>
                      <span
                        className="color-dot"
                        style={{ backgroundColor: subject.color }}
                        aria-hidden="true"
                      />
                      <span>{subject.name}</span>
                      <span>·</span>
                    </>
                  )}
                  <span>{formatDisplayDate(task.date)}</span>
                  <span>·</span>
                  <span>{formatTimeRange(task.startTime, task.durationMinutes)}</span>
                  <span>·</span>
                  <span>{formatDuration(task.durationMinutes)}</span>
                </div>
                {task.description && (
                  <p className="session-description-preview">{task.description}</p>
                )}
              </div>
            </div>

            <div className="header-actions">
              {onViewDetails && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onViewDetails(task)}
                  aria-label={`View details for ${title}`}
                >
                  <Eye size={15} aria-hidden="true" />
                  <span>Details</span>
                </Button>
              )}
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(task)}
                  aria-label={`Edit ${title}`}
                >
                  <Pencil size={15} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onDelete(task)}
                  aria-label={`Delete ${title}`}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Delete</span>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
