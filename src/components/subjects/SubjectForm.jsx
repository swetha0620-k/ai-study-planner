import { useState } from 'react';
import { validateSubject } from '../../utils/validation';
import Button from '../common/Button';

const COLOR_OPTIONS = [
  '#4f46e5',
  '#0891b2',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
];

export default function SubjectForm({ initialValues, onSubmit, onCancel }) {
  const [name, setName] = useState(initialValues?.name || '');
  const [color, setColor] = useState(initialValues?.color || COLOR_OPTIONS[0]);
  const [examDate, setExamDate] = useState(initialValues?.examDate || '');
  const [priority, setPriority] = useState(initialValues?.priority || 'medium');
  const [errors, setErrors] = useState({});

  function handleSubmit(e) {
    e.preventDefault();
    const result = validateSubject({ name, color, examDate });
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    onSubmit({ name: name.trim(), color, examDate, priority });
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="subject-name">
          Subject Name
        </label>
        <input
          id="subject-name"
          className="input"
          type="text"
          placeholder="e.g. Database Management Systems"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>

      <div className="field">
        <span className="field-label">Color Tag</span>
        <div className="color-swatches">
          {COLOR_OPTIONS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className={`color-swatch ${color === swatch ? 'selected' : ''}`}
              style={{ backgroundColor: swatch }}
              aria-label={`Select color ${swatch}`}
              onClick={() => setColor(swatch)}
            />
          ))}
        </div>
        {errors.color && <span className="field-error">{errors.color}</span>}
      </div>

      <div className="form-row form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="subject-exam-date">
            Exam Date (optional)
          </label>
          <input
            id="subject-exam-date"
            className="input"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
          {errors.examDate && <span className="field-error">{errors.examDate}</span>}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="subject-priority">
            Priority
          </label>
          <select
            id="subject-priority"
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </div>
      </div>

      <div className="form-actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initialValues ? 'Save Subject' : 'Add Subject'}
        </Button>
      </div>
    </form>
  );
}
