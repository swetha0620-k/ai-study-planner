import { useState } from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import { formatDisplayDate, formatDuration, formatTimeRange } from '../../utils/dates';
import Button from '../common/Button';

export default function WorkloadBalanceModal({
  suggestions,
  subjects,
  topics,
  onApply,
  onCancel,
}) {
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(suggestions.map((s) => s.previewId))
  );

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  function toggleSelection(previewId) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(previewId)) {
        next.delete(previewId);
      } else {
        next.add(previewId);
      }
      return next;
    });
  }

  function handleApply() {
    const chosen = suggestions
      .filter((s) => selectedIds.has(s.previewId))
      .map(({ previewId, reasons, score, ...taskPayload }) => taskPayload);
    onApply(chosen);
  }

  return (
    <div className="form-stack">
      <div className="alert-banner">
        <span>
          <strong>Rule-based workload balancing:</strong> Suggestions consider
          exam deadlines, topic difficulty, priorities, recorded weak topics, and
          your daily study hours. Existing sessions will not be overwritten.
        </span>
      </div>

      {suggestions.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px 12px' }}>
          <Calendar size={28} className="empty-icon" aria-hidden="true" />
          <p>
            No new sessions could be suggested right now. Ensure you have
            incomplete topics and remaining daily hours in Settings.
          </p>
        </div>
      ) : (
        <div className="item-list" style={{ maxHeight: 360, overflowY: 'auto' }}>
          {suggestions.map((item) => {
            const subject = subjectById.get(item.subjectId);
            const topic = topicById.get(item.topicId);
            const isChecked = selectedIds.has(item.previewId);

            return (
              <label key={item.previewId} className="list-row suggestion-row">
                <div className="list-row-left">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelection(item.previewId)}
                  />
                  <div className="list-row-text">
                    <div className="session-title-row">
                      <span className="list-row-title">
                        {topic?.name || 'Study Session'}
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
                      <span>{formatDisplayDate(item.date)}</span>
                      <span>·</span>
                      <span>{formatTimeRange(item.startTime, item.durationMinutes)}</span>
                      <span>·</span>
                      <span>{formatDuration(item.durationMinutes)}</span>
                    </div>
                    <div className="reason-tags">
                      {item.reasons.map((reason) => (
                        <span key={reason} className="badge">
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      )}

      <div className="form-actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        {suggestions.length > 0 && (
          <Button disabled={selectedIds.size === 0} onClick={handleApply}>
            <Sparkles size={15} aria-hidden="true" />
            <span>Apply {selectedIds.size} Session(s)</span>
          </Button>
        )}
      </div>
    </div>
  );
}
