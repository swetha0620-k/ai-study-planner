import { useState } from 'react';
import { getTodayString } from '../../utils/dates';
import { evaluateTopicPerformance } from '../../utils/progress';
import { validateTopicPerformance } from '../../utils/validation';
import Button from '../common/Button';

const UNDERSTANDING_OPTIONS = [
  { key: 'poor', label: 'Poor' },
  { key: 'average', label: 'Average' },
  { key: 'good', label: 'Good' },
  { key: 'excellent', label: 'Excellent' },
];

export default function TopicPerformanceModal({
  topic,
  onSubmit,
  onClear,
  onCancel,
}) {
  const existing = topic?.performance;
  const [attempted, setAttempted] = useState(existing?.attempted ?? 10);
  const [correct, setCorrect] = useState(existing?.correct ?? 0);
  const [understanding, setUnderstanding] = useState(
    existing?.understanding || 'average'
  );
  const [lastPracticedDate, setLastPracticedDate] = useState(
    existing?.lastPracticedDate || getTodayString()
  );
  const [notes, setNotes] = useState(existing?.notes || '');
  const [errors, setErrors] = useState({});
  const [confirmClear, setConfirmClear] = useState(false);

  const safeAttempted = Math.max(0, Math.floor(Number(attempted) || 0));
  const safeCorrect = Math.max(0, Math.floor(Number(correct) || 0));
  const calculatedIncorrect = Math.max(0, safeAttempted - safeCorrect);

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      attempted: Number(attempted),
      correct: Number(correct),
      incorrect: calculatedIncorrect,
      understanding,
      lastPracticedDate,
      notes: notes.trim(),
    };
    const result = validateTopicPerformance(payload);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    onSubmit(payload);
  }

  const previewEval = evaluateTopicPerformance({
    performance:
      safeAttempted > 0 && safeCorrect <= safeAttempted
        ? {
            attempted: safeAttempted,
            correct: safeCorrect,
            incorrect: calculatedIncorrect,
            understanding,
            lastPracticedDate,
          }
        : null,
  });

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <p className="page-subtitle">
        Topic: <strong>{topic?.name}</strong>
      </p>

      <div className="form-row form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="perf-attempted">
            Total Questions Attempted *
          </label>
          <input
            id="perf-attempted"
            className="input"
            type="number"
            min={1}
            max={1000}
            value={attempted}
            onChange={(e) => {
              setAttempted(e.target.value);
              setErrors((prev) => ({ ...prev, attempted: undefined }));
            }}
          />
          {errors.attempted && (
            <span className="field-error">{errors.attempted}</span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="perf-correct">
            Correct Answers *
          </label>
          <input
            id="perf-correct"
            className="input"
            type="number"
            min={0}
            max={1000}
            value={correct}
            onChange={(e) => {
              setCorrect(e.target.value);
              setErrors((prev) => ({ ...prev, correct: undefined }));
            }}
          />
          {errors.correct && <span className="field-error">{errors.correct}</span>}
        </div>
      </div>

      <div className="form-row form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="perf-incorrect">
            Incorrect Answers (auto-calculated)
          </label>
          <input
            id="perf-incorrect"
            className="input"
            type="number"
            readOnly
            value={calculatedIncorrect}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="perf-date">
            Last Practiced Date *
          </label>
          <input
            id="perf-date"
            className="input"
            type="date"
            value={lastPracticedDate}
            onChange={(e) => {
              setLastPracticedDate(e.target.value);
              setErrors((prev) => ({ ...prev, lastPracticedDate: undefined }));
            }}
          />
          {errors.lastPracticedDate && (
            <span className="field-error">{errors.lastPracticedDate}</span>
          )}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Understanding Level *</span>
        <div className="confidence-grid">
          {UNDERSTANDING_OPTIONS.map((opt) => (
            <Button
              key={opt.key}
              size="sm"
              variant={understanding === opt.key ? 'primary' : 'secondary'}
              onClick={() => setUnderstanding(opt.key)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
        {errors.understanding && (
          <span className="field-error">{errors.understanding}</span>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="perf-notes">
          Notes (optional)
        </label>
        <textarea
          id="perf-notes"
          className="input textarea"
          rows={2}
          placeholder="e.g. Need more practice on boundary cases"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {errors.notes && <span className="field-error">{errors.notes}</span>}
      </div>

      <div className="overview-metric">
        <span className="overview-label">Calculated Classification</span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <strong>{previewEval.label}</strong>
          <span className="page-subtitle">
            Revision Priority: {previewEval.revisionPriority}
          </span>
        </div>
        <span className="page-subtitle">{previewEval.reason}</span>
      </div>

      {existing && onClear && (
        <div className="clear-record-bar">
          {!confirmClear ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(true)}
            >
              Reset practice record
            </Button>
          ) : (
            <div className="header-actions">
              <span className="page-subtitle">Clear saved practice data?</span>
              <Button
                variant="danger"
                size="sm"
                onClick={() => onClear(topic.id)}
              >
                Confirm Clear
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmClear(false)}
              >
                Keep
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="form-actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {existing ? 'Update Performance' : 'Save Performance'}
        </Button>
      </div>
    </form>
  );
}
