import { useState } from 'react';
import { validateTopic } from '../../utils/validation';
import Button from '../common/Button';

export default function TopicForm({
  subjects,
  defaultSubjectId = '',
  initialValues,
  onSubmit,
  onCancel,
}) {
  const [subjectId, setSubjectId] = useState(
    initialValues?.subjectId || defaultSubjectId || subjects[0]?.id || ''
  );
  const [name, setName] = useState(initialValues?.name || '');
  const [difficulty, setDifficulty] = useState(initialValues?.difficulty || 'medium');
  const [priority, setPriority] = useState(initialValues?.priority || 'medium');
  const [errors, setErrors] = useState({});

  function handleSubmit(e) {
    e.preventDefault();
    const result = validateTopic({ subjectId, name });
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    onSubmit({
      subjectId,
      name: name.trim(),
      difficulty,
      priority,
      isCompleted: initialValues ? initialValues.isCompleted : false,
    });
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="topic-subject">
          Subject
        </label>
        <select
          id="topic-subject"
          className="select"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
        >
          <option value="">Select a subject...</option>
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.name}
            </option>
          ))}
        </select>
        {errors.subjectId && <span className="field-error">{errors.subjectId}</span>}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="topic-name">
          Topic Name
        </label>
        <input
          id="topic-name"
          className="input"
          type="text"
          placeholder="e.g. Normalization (1NF to BCNF)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>

      <div className="form-row form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="topic-difficulty">
            Difficulty
          </label>
          <select
            id="topic-difficulty"
            className="select"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="easy">Easy (45m sessions)</option>
            <option value="medium">Medium (60m sessions)</option>
            <option value="hard">Hard (75m sessions)</option>
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="topic-priority">
            Priority
          </label>
          <select
            id="topic-priority"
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
          {initialValues ? 'Save Topic' : 'Add Topic'}
        </Button>
      </div>
    </form>
  );
}
