import { Link } from 'react-router-dom';
import { daysUntil, formatDisplayDate } from '../../utils/dates';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';

export default function SubjectCard({ subject, progress, onEdit, onDelete }) {
  const remainingDays = subject.examDate ? daysUntil(subject.examDate) : null;

  let examBadgeText = 'No exam date';
  let badgeClass = 'badge';
  if (subject.examDate) {
    if (remainingDays === 0) {
      examBadgeText = 'Exam today';
      badgeClass = 'badge badge-danger';
    } else if (remainingDays > 0) {
      examBadgeText = `${remainingDays}d left (${formatDisplayDate(subject.examDate)})`;
      badgeClass = remainingDays <= 7 ? 'badge badge-warning' : 'badge';
    } else {
      examBadgeText = `Exam passed (${formatDisplayDate(subject.examDate)})`;
    }
  }

  return (
    <div
      className="card subject-card"
      style={{ borderTopColor: subject.color || 'var(--primary)' }}
    >
      <div className="subject-card-top">
        <div>
          <h3 className="card-title">{subject.name}</h3>
          <div className="reason-tags" style={{ marginTop: 6 }}>
            <span className={badgeClass}>{examBadgeText}</span>
            <span className="badge" style={{ textTransform: 'capitalize' }}>
              {subject.priority || 'medium'} priority
            </span>
          </div>
        </div>
        <span
          className="color-dot"
          style={{ backgroundColor: subject.color }}
          aria-hidden="true"
        />
      </div>

      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.84rem',
            marginBottom: 6,
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            {progress.completed} of {progress.total} topics done
          </span>
          <strong>{progress.percentage}%</strong>
        </div>
        <ProgressBar value={progress.percentage} color={subject.color} />
      </div>

      <div className="subject-card-actions">
        <Link
          to={`/topics?subject=${subject.id}`}
          className="btn btn-secondary btn-sm"
        >
          Topics
        </Link>
        <Button variant="ghost" size="sm" onClick={() => onEdit(subject)}>
          Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => onDelete(subject)}>
          Delete
        </Button>
      </div>
    </div>
  );
}
