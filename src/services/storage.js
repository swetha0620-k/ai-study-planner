const STORAGE_KEY = 'ai_study_planner_data';
const SCHEMA_VERSION = 4;

export const DEFAULT_SETTINGS = {
  studentName: '',
  hoursByWeekday: {
    mon: 2,
    tue: 2,
    wed: 2,
    thu: 2,
    fri: 2,
    sat: 4,
    sun: 3,
  },
};

export const DEFAULT_DATA = {
  subjects: [],
  topics: [],
  tasks: [],
  settings: DEFAULT_SETTINGS,
};

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function isValidAppData(data) {
  return (
    data &&
    typeof data === 'object' &&
    Array.isArray(data.subjects) &&
    Array.isArray(data.topics) &&
    Array.isArray(data.tasks) &&
    data.settings &&
    typeof data.settings === 'object' &&
    data.settings.hoursByWeekday &&
    typeof data.settings.hoursByWeekday === 'object'
  );
}

/**
 * Fix #1 helper: Whenever a task has a topicId, force its subjectId
 * to match that topic's subjectId so the two fields never go out of sync.
 */
function normalizeTaskSubject(taskInput, topics) {
  const topicId = taskInput.topicId || '';
  if (topicId) {
    const topic = topics.find((t) => t.id === topicId);
    if (topic) {
      return { ...taskInput, topicId, subjectId: topic.subjectId };
    }
  }
  return { ...taskInput, topicId: '' };
}

const CONFIDENCE_TO_UNDERSTANDING = {
  1: 'poor',
  2: 'poor',
  3: 'average',
  4: 'good',
  5: 'excellent',
};

const VALID_UNDERSTANDINGS = new Set(['poor', 'average', 'good', 'excellent']);

function normalizePerformance(perf) {
  if (!perf || typeof perf !== 'object') return null;
  const attempted = Math.max(0, Math.floor(Number(perf.attempted) || 0));
  if (attempted === 0) return null;

  const correct = Math.min(attempted, Math.max(0, Math.floor(Number(perf.correct) || 0)));
  const incorrect = attempted - correct;

  let understanding = perf.understanding;
  if (!VALID_UNDERSTANDINGS.has(understanding)) {
    const legacyConfidence = Number(perf.confidence) || 0;
    understanding = CONFIDENCE_TO_UNDERSTANDING[legacyConfidence] || 'average';
  }

  return {
    attempted,
    correct,
    incorrect,
    understanding,
    lastPracticedDate: perf.lastPracticedDate || perf.updatedAt || '',
    notes: typeof perf.notes === 'string' ? perf.notes.trim() : '',
  };
}

function normalizeLoadedData(rawData) {
  return {
    subjects: rawData.subjects.map((sub) => ({
      ...sub,
      priority: sub.priority || 'medium',
    })),
    topics: rawData.topics.map((topic) => ({
      ...topic,
      difficulty: topic.difficulty || 'medium',
      priority: topic.priority || 'medium',
      performance: normalizePerformance(topic.performance),
    })),
    tasks: rawData.tasks.map((task) => ({
      ...task,
      description: typeof task.description === 'string' ? task.description : '',
    })),
    settings: {
      ...DEFAULT_SETTINGS,
      ...rawData.settings,
      hoursByWeekday: {
        ...DEFAULT_SETTINGS.hoursByWeekday,
        ...(rawData.settings.hoursByWeekday || {}),
      },
    },
  };
}

function readEnvelope() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(DEFAULT_DATA);
    }

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      ![1, 2, 3, SCHEMA_VERSION].includes(parsed.version) ||
      !isValidAppData(parsed.data)
    ) {
      return structuredClone(DEFAULT_DATA);
    }

    const normalized = normalizeLoadedData(parsed.data);
    // Seamlessly upgrade v1/v2/v3 data to v4 without losing existing user records
    if (parsed.version < SCHEMA_VERSION) {
      writeEnvelope(normalized);
    }
    return normalized;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function writeEnvelope(data) {
  const payload = {
    version: SCHEMA_VERSION,
    data,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return data;
}

export const storageService = {
  loadAll() {
    return readEnvelope();
  },

  replaceAll(nextData) {
    const safeData = isValidAppData(nextData)
      ? normalizeLoadedData(nextData)
      : structuredClone(DEFAULT_DATA);
    return writeEnvelope(safeData);
  },

  clearAll() {
    return writeEnvelope(structuredClone(DEFAULT_DATA));
  },

  createSubject(subjectInput) {
    const data = readEnvelope();
    const newSubject = {
      id: generateId('sub'),
      name: subjectInput.name.trim(),
      color: subjectInput.color,
      examDate: subjectInput.examDate || '',
      priority: subjectInput.priority || 'medium',
    };
    const next = { ...data, subjects: [...data.subjects, newSubject] };
    return writeEnvelope(next);
  },

  updateSubject(subjectId, updates) {
    const data = readEnvelope();
    const next = {
      ...data,
      subjects: data.subjects.map((sub) =>
        sub.id === subjectId
          ? {
              ...sub,
              name: updates.name !== undefined ? updates.name.trim() : sub.name,
              color: updates.color !== undefined ? updates.color : sub.color,
              examDate: updates.examDate !== undefined ? updates.examDate : sub.examDate,
              priority: updates.priority !== undefined ? updates.priority : sub.priority || 'medium',
            }
          : sub
      ),
    };
    return writeEnvelope(next);
  },

  // Fix #2: Cascade delete rule enforced in the storage service
  deleteSubject(subjectId) {
    const data = readEnvelope();
    const next = {
      ...data,
      subjects: data.subjects.filter((s) => s.id !== subjectId),
      topics: data.topics.filter((t) => t.subjectId !== subjectId),
      tasks: data.tasks.filter((task) => task.subjectId !== subjectId),
    };
    return writeEnvelope(next);
  },

  createTopic(topicInput) {
    const data = readEnvelope();
    const newTopic = {
      id: generateId('top'),
      subjectId: topicInput.subjectId,
      name: topicInput.name.trim(),
      difficulty: topicInput.difficulty || 'medium',
      priority: topicInput.priority || 'medium',
      performance: normalizePerformance(topicInput.performance),
      isCompleted: Boolean(topicInput.isCompleted),
    };
    const next = { ...data, topics: [...data.topics, newTopic] };
    return writeEnvelope(next);
  },

  updateTopic(topicId, updates) {
    const data = readEnvelope();
    const nextTopics = data.topics.map((topic) =>
      topic.id === topicId
        ? {
            ...topic,
            subjectId:
              updates.subjectId !== undefined ? updates.subjectId : topic.subjectId,
            name: updates.name !== undefined ? updates.name.trim() : topic.name,
            difficulty:
              updates.difficulty !== undefined
                ? updates.difficulty
                : topic.difficulty || 'medium',
            priority:
              updates.priority !== undefined
                ? updates.priority
                : topic.priority || 'medium',
            performance:
              updates.performance !== undefined
                ? normalizePerformance(updates.performance)
                : topic.performance || null,
            isCompleted:
              updates.isCompleted !== undefined
                ? Boolean(updates.isCompleted)
                : topic.isCompleted,
          }
        : topic
    );

    // Keep task.subjectId synced if a topic ever moved subjects
    const updatedTopic = nextTopics.find((t) => t.id === topicId);
    const nextTasks = updatedTopic
      ? data.tasks.map((task) =>
          task.topicId === topicId
            ? { ...task, subjectId: updatedTopic.subjectId }
            : task
        )
      : data.tasks;

    return writeEnvelope({ ...data, topics: nextTopics, tasks: nextTasks });
  },

  logTopicPerformance(topicId, performanceInput) {
    const todayLocal = new Date();
    const fallbackDate = `${todayLocal.getFullYear()}-${String(
      todayLocal.getMonth() + 1
    ).padStart(2, '0')}-${String(todayLocal.getDate()).padStart(2, '0')}`;

    return this.updateTopic(topicId, {
      performance: {
        ...performanceInput,
        lastPracticedDate: performanceInput.lastPracticedDate || fallbackDate,
      },
    });
  },

  clearTopicPerformance(topicId) {
    return this.updateTopic(topicId, { performance: null });
  },

  // Fix #2: Cascade delete rule enforced in the storage service
  deleteTopic(topicId) {
    const data = readEnvelope();
    const next = {
      ...data,
      topics: data.topics.filter((t) => t.id !== topicId),
      tasks: data.tasks.filter((task) => task.topicId !== topicId),
    };
    return writeEnvelope(next);
  },

  createTask(taskInput) {
    const data = readEnvelope();
    const synced = normalizeTaskSubject(taskInput, data.topics);
    const newTask = {
      id: generateId('tsk'),
      subjectId: synced.subjectId,
      topicId: synced.topicId,
      date: synced.date,
      startTime: synced.startTime,
      durationMinutes: Number(synced.durationMinutes),
      description: (synced.description || '').trim(),
      isCompleted: Boolean(synced.isCompleted),
    };
    const next = { ...data, tasks: [...data.tasks, newTask] };
    return writeEnvelope(next);
  },

  createTasksBulk(taskInputs) {
    const data = readEnvelope();
    const created = taskInputs.map((input) => {
      const synced = normalizeTaskSubject(input, data.topics);
      return {
        id: generateId('tsk'),
        subjectId: synced.subjectId,
        topicId: synced.topicId,
        date: synced.date,
        startTime: synced.startTime,
        durationMinutes: Number(synced.durationMinutes),
        description: (synced.description || '').trim(),
        isCompleted: Boolean(synced.isCompleted),
      };
    });
    const next = { ...data, tasks: [...data.tasks, ...created] };
    return writeEnvelope(next);
  },

  updateTask(taskId, updates) {
    const data = readEnvelope();
    const nextTasks = data.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const merged = {
        ...task,
        ...updates,
        description:
          updates.description !== undefined
            ? updates.description.trim()
            : task.description || '',
        durationMinutes:
          updates.durationMinutes !== undefined
            ? Number(updates.durationMinutes)
            : task.durationMinutes,
        isCompleted:
          updates.isCompleted !== undefined
            ? Boolean(updates.isCompleted)
            : task.isCompleted,
      };
      return normalizeTaskSubject(merged, data.topics);
    });
    return writeEnvelope({ ...data, tasks: nextTasks });
  },

  deleteTask(taskId) {
    const data = readEnvelope();
    const next = {
      ...data,
      tasks: data.tasks.filter((task) => task.id !== taskId),
    };
    return writeEnvelope(next);
  },

  updateSettings(settingsUpdates) {
    const data = readEnvelope();
    const next = {
      ...data,
      settings: {
        ...data.settings,
        ...settingsUpdates,
        hoursByWeekday: {
          ...data.settings.hoursByWeekday,
          ...(settingsUpdates.hoursByWeekday || {}),
        },
      },
    };
    return writeEnvelope(next);
  },
};
