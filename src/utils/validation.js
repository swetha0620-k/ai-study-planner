import { doTimeRangesOverlap, timeToMinutes } from './dates.js';

export function validateSubject({ name, color, examDate }) {
  const errors = {};
  if (!name || !name.trim()) {
    errors.name = 'Subject name is required.';
  } else if (name.trim().length > 60) {
    errors.name = 'Subject name must be 60 characters or fewer.';
  }

  if (!color || !color.trim()) {
    errors.color = 'Please pick a color.';
  }

  if (examDate && !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    errors.examDate = 'Exam date must be in YYYY-MM-DD format.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateTopic({ subjectId, name }) {
  const errors = {};
  if (!subjectId) {
    errors.subjectId = 'Please choose a subject.';
  }
  if (!name || !name.trim()) {
    errors.name = 'Topic name is required.';
  } else if (name.trim().length > 100) {
    errors.name = 'Topic name must be 100 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateTask(
  { subjectId, topicId, date, startTime, durationMinutes, description },
  topics = [],
  existingTasks = [],
  editingTaskId = null
) {
  const errors = {};

  if (!subjectId && !topicId) {
    errors.subjectId = 'Please choose a subject.';
  }

  if (topicId) {
    const matchingTopic = topics.find((t) => t.id === topicId);
    if (!matchingTopic) {
      errors.topicId = 'Selected topic no longer exists.';
    }
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.date = 'Valid date is required.';
  }

  if (!startTime || !/^\d{2}:\d{2}$/.test(startTime)) {
    errors.startTime = 'Valid start time is required.';
  }

  const duration = Number(durationMinutes);
  if (!Number.isFinite(duration) || duration < 10 || duration > 480) {
    errors.durationMinutes = 'Duration must be between 10 and 480 minutes.';
  } else if (startTime && /^\d{2}:\d{2}$/.test(startTime)) {
    const endMinutes = timeToMinutes(startTime) + duration;
    if (endMinutes > 24 * 60) {
      errors.durationMinutes = 'Session cannot cross midnight (ends after 24:00).';
    }
  }

  if (description && description.trim().length > 240) {
    errors.description = 'Description must be 240 characters or fewer.';
  }

  if (!errors.date && !errors.startTime && !errors.durationMinutes && existingTasks.length > 0) {
    const conflictingTask = existingTasks.find(
      (task) =>
        task.id !== editingTaskId &&
        task.date === date &&
        doTimeRangesOverlap(startTime, duration, task.startTime, task.durationMinutes)
    );
    if (conflictingTask) {
      errors.startTime = `Overlaps with an existing session at ${conflictingTask.startTime} (${conflictingTask.durationMinutes}m).`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

const VALID_UNDERSTANDINGS = ['poor', 'average', 'good', 'excellent'];

export function validateTopicPerformance({
  attempted,
  correct,
  understanding,
  lastPracticedDate,
  notes,
}) {
  const errors = {};
  const att = Number(attempted);
  const cor = Number(correct);

  if (!Number.isInteger(att) || att < 1 || att > 1000) {
    errors.attempted = 'Attempted questions must be a whole number (1–1000).';
  }
  if (!Number.isInteger(cor) || cor < 0) {
    errors.correct = 'Correct answers cannot be negative.';
  } else if (!errors.attempted && cor > att) {
    errors.correct = 'Correct answers cannot exceed attempted questions.';
  }

  if (!VALID_UNDERSTANDINGS.includes(understanding)) {
    errors.understanding = 'Please choose an understanding level.';
  }

  if (!lastPracticedDate || !/^\d{4}-\d{2}-\d{2}$/.test(lastPracticedDate)) {
    errors.lastPracticedDate = 'Please select a valid practice date.';
  }

  if (notes && notes.trim().length > 240) {
    errors.notes = 'Notes must be 240 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateSettings({ studentName, hoursByWeekday }) {
  const errors = {};
  if (studentName && studentName.trim().length > 50) {
    errors.studentName = 'Name must be 50 characters or fewer.';
  }

  if (hoursByWeekday) {
    for (const [day, val] of Object.entries(hoursByWeekday)) {
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0 || num > 16) {
        errors.hoursByWeekday = `Hours for ${day.toUpperCase()} must be between 0 and 16.`;
        break;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
