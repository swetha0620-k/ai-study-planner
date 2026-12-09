import { useState } from 'react';
import { getTodayString } from '../../utils/dates';
import { validateTask } from '../../utils/validation';
import Button from '../common/Button';

export default function TaskForm({
  subjects,
  topics,
  existingTasks = [],
  defaultDate,
  prefillValues,
  initialValues,
  onSubmit,
  onCancel,
}) {
  const seed = initialValues || prefillValues;
  const isEditing = Boolean(initialValues?.id);
  const [subjectId, setSubjectId] = useState(
    seed?.subjectId || subjects[0]?.id || ''
  );
  const [topicId, setTopicId] = useState(seed?.topicId || '');
  const [date, setDate] = useState(
    seed?.date || defaultDate || getTodayString()
  );
  const [startTime, setStartTime] = useState(seed?.startTime || '17:00');
  const [durationMinutes, setDurationMinutes] = useState(
    seed?.durationMinutes || 60
  );
  const [description, setDescription] = useState(
    seed?.description || ''
  );
  const [errors, setErrors] = useState({});

  const availableTopics = topics.filter((t) => t.subjectId === subjectId);

  function handleSubjectChange(nextSubjectId) {
    setSubjectId(nextSubjectId);
    // Clear topicId if it does not belong to the newly chosen subject
    if (topicId) {
      const currentTopic = topics.find((t) => t.id === topicId);
      if (!currentTopic || currentTopic.subjectId !== nextSubjectId) {
        setTopicId('');
      }
    }
    setErrors((prev) => ({ ...prev, subjectId: undefined }));
  }

  function handleTopicChange(nextTopicId) {
    setTopicId(nextTopicId);
    if (nextTopicId) {
      const selectedTopic = topics.find((t) => t.id === nextTopicId);
      if (selectedTopic) {
        setSubjectId(selectedTopic.subjectId);
      }
    }
    setErrors((prev) => ({ ...prev, topicId: undefined }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const payload = {
      subjectId,
      topicId,
      date,
      startTime,
      durationMinutes: Number(durationMinutes),
      description: description.trim(),
      isCompleted: isEditing ? initialValues.isCompleted : false,
    };

    const result = validateTask(
      payload,
      topics,
      existingTasks,
      isEditing ? initialValues.id : null
    );
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    onSubmit(payload);
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="task-subject">
          Subject *
        </label>
        <select
          id="task-subject"
          className="select"
          value={subjectId}
          onChange={(e) => handleSubjectChange(e.target.value)}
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
        <label className="field-label" htmlFor="task-topic">
          Topic (optional)
        </label>
        <select
          id="task-topic"
          className="select"
          value={topicId}
          disabled={!subjectId}
          onChange={(e) => handleTopicChange(e.target.value)}
        >
          <option value="">
            {availableTopics.length === 0
              ? 'No topics added for this subject yet (General Revision)'
              : 'General subject revision (no specific topic)'}
          </option>
          {availableTopics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>
        {errors.topicId && <span className="field-error">{errors.topicId}</span>}
      </div>

      <div className="form-row form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="task-date">
            Date *
          </label>
          <input
            id="task-date"
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="task-time">
            Start Time *
          </label>
          <input
            id="task-time"
            className="input"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          {errors.startTime && <span className="field-error">{errors.startTime}</span>}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="task-duration">
          Duration (minutes) *
        </label>
        <input
          id="task-duration"
          className="input"
          type="number"
          min={10}
          max={480}
          step={5}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
        />
        {errors.durationMinutes && (
          <span className="field-error">{errors.durationMinutes}</span>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="task-description">
          Description / Study Goal (optional)
        </label>
        <textarea
          id="task-description"
          className="input textarea"
          rows={3}
          placeholder="e.g. Solve 15 practice problems and review class notes"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {errors.description && (
          <span className="field-error">{errors.description}</span>
        )}
      </div>

      <div className="form-actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {isEditing ? 'Save Session' : 'Add Session'}
        </Button>
      </div>
    </form>
  );
}
