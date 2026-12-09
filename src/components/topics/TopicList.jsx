import { BarChart3, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate } from '../../utils/dates';
import { evaluateTopicPerformance } from '../../utils/progress';
import Button from '../common/Button';

const PERF_BADGE_CLASS = {
  needs_revision: 'badge badge-danger',
  improving: 'badge badge-warning',
  strong: 'badge badge-success',
  not_evaluated: 'badge',
};

export default function TopicList({
  topics,
  subjects,
  onToggleComplete,
  onLogPerformance,
  onEdit,
  onDelete,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  if (topics.length === 0) {
    return (
      <div className="card empty-state">
        <p>No topics found for this filter.</p>
      </div>
    );
  }

  return (
    <div className="item-list">
      {topics.map((topic) => {
        const subject = subjectById.get(topic.subjectId);
        const perf = evaluateTopicPerformance(topic);
        const difficulty = topic.difficulty || 'medium';
        const priority = topic.priority || 'medium';

        return (
          <div key={topic.id} className="list-row session-row">
            <div className="list-row-left">
              <input
                type="checkbox"
                className="checkbox"
                checked={topic.isCompleted}
                onChange={() => onToggleComplete(topic.id)}
                aria-label={`Mark ${topic.name} as ${
                  topic.isCompleted ? 'incomplete' : 'completed'
                }`}
              />
              <div className="list-row-text">
                <div className="session-title-row">
                  <span
                    className={`list-row-title ${
                      topic.isCompleted ? 'completed' : ''
                    }`}
                  >
                    {topic.name}
                  </span>
                  <span className={PERF_BADGE_CLASS[perf.status]}>
                    {perf.label}
                  </span>
                  {perf.revisionPriority !== 'None' && (
                    <span className="badge">
                      Revision: {perf.revisionPriority}
                    </span>
                  )}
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
                  <span style={{ textTransform: 'capitalize' }}>
                    {difficulty} difficulty
                  </span>
                  <span>·</span>
                  <span style={{ textTransform: 'capitalize' }}>
                    {priority} priority
                  </span>
                  {perf.status !== 'not_evaluated' && (
                    <>
                      <span>·</span>
                      <span>{perf.reason}</span>
                      {perf.lastPracticedDate && (
                        <>
                          <span>·</span>
                          <span>Practiced {formatDisplayDate(perf.lastPracticedDate)}</span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="header-actions">
              {onLogPerformance && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onLogPerformance(topic)}
                >
                  <BarChart3 size={14} aria-hidden="true" />
                  <span>{perf.status === 'not_evaluated' ? 'Log Practice' : 'Edit Practice'}</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => onEdit(topic)}>
                <Pencil size={14} aria-hidden="true" />
                <span>Edit</span>
              </Button>
              <Button variant="danger" size="sm" onClick={() => onDelete(topic)}>
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete</span>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
