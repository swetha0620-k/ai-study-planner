import {
  addDays,
  daysUntil,
  findNextOpenTimeSlot,
  formatShortDate,
  getTodayString,
  getWeekdayKey,
  getWeekdayLabel,
} from './dates.js';

export function calculateSubjectProgress(subjectId, topics) {
  const subjectTopics = topics.filter((topic) => topic.subjectId === subjectId);
  const total = subjectTopics.length;
  const completed = subjectTopics.filter((topic) => topic.isCompleted).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percentage };
}

export function calculateOverallProgress(topics) {
  const total = topics.length;
  const completed = topics.filter((topic) => topic.isCompleted).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percentage };
}

export function getTaskStatus(task, todayStr = getTodayString()) {
  if (task.isCompleted) return 'completed';
  if (task.date < todayStr) return 'missed';
  return 'pending';
}

export function calculateTaskStats(tasks, todayStr = getTodayString()) {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.isCompleted).length;
  const todayList = tasks.filter((t) => t.date === todayStr);
  const todayTasks = todayList.length;
  const todayCompleted = todayList.filter((t) => t.isCompleted).length;

  const plannedMinutes = tasks.reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);
  const completedMinutes = tasks
    .filter((t) => t.isCompleted)
    .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);

  return {
    totalTasks,
    completedTasks,
    todayTasks,
    todayCompleted,
    plannedMinutes,
    completedMinutes,
  };
}

export function calculateWeekOverview(tasks, weekDates, todayStr = getTodayString()) {
  const dateSet = new Set(weekDates);
  const weekTasks = tasks.filter((t) => dateSet.has(t.date));

  const totalSessions = weekTasks.length;
  const completedSessions = weekTasks.filter((t) => t.isCompleted).length;
  const missedSessions = weekTasks.filter(
    (t) => !t.isCompleted && t.date < todayStr
  ).length;
  const pendingSessions = totalSessions - completedSessions;

  const totalPlannedMinutes = weekTasks.reduce(
    (sum, t) => sum + (Number(t.durationMinutes) || 0),
    0
  );
  const completedMinutes = weekTasks
    .filter((t) => t.isCompleted)
    .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);

  const completionPercentage =
    totalSessions === 0 ? 0 : Math.round((completedSessions / totalSessions) * 100);

  return {
    totalSessions,
    completedSessions,
    pendingSessions,
    missedSessions,
    totalPlannedMinutes,
    completedMinutes,
    completionPercentage,
  };
}

export function getWeeklyStudyMinutes(tasks, weekDates) {
  return weekDates.map((date) => {
    const dayTasks = tasks.filter((t) => t.date === date);
    const plannedMinutes = dayTasks.reduce(
      (sum, t) => sum + (Number(t.durationMinutes) || 0),
      0
    );
    const completedMinutes = dayTasks
      .filter((t) => t.isCompleted)
      .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);

    return {
      date,
      label: getWeekdayLabel(getWeekdayKey(date)),
      plannedMinutes,
      completedMinutes,
    };
  });
}

const PRIORITY_WEIGHT = { high: 25, medium: 12, low: 0 };
const DIFFICULTY_WEIGHT = { hard: 18, medium: 8, easy: 0 };
const DIFFICULTY_DURATION = { hard: 75, medium: 60, easy: 45 };

/**
 * Easy-to-maintain performance classification thresholds.
 * 80–100%: Strong | 50–79%: Improving | <50% (or Poor understanding): Needs Revision
 */
export const PERFORMANCE_THRESHOLDS = {
  strongMinAccuracy: 80,
  improvingMinAccuracy: 50,
  staleDaysThreshold: 7,
};

export const UNDERSTANDING_LABELS = {
  poor: 'Poor',
  average: 'Average',
  good: 'Good',
  excellent: 'Excellent',
};

/**
 * Evaluates recorded topic performance using transparent rules.
 * Never labels a topic as weak without recorded practice data.
 */
export function evaluateTopicPerformance(topic) {
  const perf = topic?.performance;
  const attempted = Number(perf?.attempted) || 0;

  if (!perf || attempted <= 0) {
    return {
      status: 'not_evaluated',
      label: 'Not Evaluated',
      accuracy: null,
      attempted: 0,
      correct: 0,
      incorrect: 0,
      understanding: null,
      understandingLabel: '—',
      lastPracticedDate: '',
      revisionPriority: 'None',
      priorityRank: 0,
      reason: 'No practice data recorded yet.',
    };
  }

  const correct = Math.min(attempted, Math.max(0, Number(perf.correct) || 0));
  const incorrect = attempted - correct;
  const accuracy = Math.round((correct / attempted) * 100);
  const understanding = perf.understanding || 'average';
  const understandingLabel = UNDERSTANDING_LABELS[understanding] || 'Average';
  const lastPracticedDate = perf.lastPracticedDate || '';
  const summary = `${accuracy}% accuracy (${correct}/${attempted}) · Understanding: ${understandingLabel}`;

  if (
    accuracy < PERFORMANCE_THRESHOLDS.improvingMinAccuracy ||
    understanding === 'poor'
  ) {
    return {
      status: 'needs_revision',
      label: 'Needs Revision',
      accuracy,
      attempted,
      correct,
      incorrect,
      understanding,
      understandingLabel,
      lastPracticedDate,
      revisionPriority: 'High',
      priorityRank: 3,
      reason: summary,
    };
  }

  if (
    accuracy >= PERFORMANCE_THRESHOLDS.strongMinAccuracy &&
    (understanding === 'good' || understanding === 'excellent')
  ) {
    return {
      status: 'strong',
      label: 'Strong',
      accuracy,
      attempted,
      correct,
      incorrect,
      understanding,
      understandingLabel,
      lastPracticedDate,
      revisionPriority: 'Low',
      priorityRank: 1,
      reason: summary,
    };
  }

  return {
    status: 'improving',
    label: 'Improving',
    accuracy,
    attempted,
    correct,
    incorrect,
    understanding,
    understandingLabel,
    lastPracticedDate,
    revisionPriority: 'Medium',
    priorityRank: 2,
    reason: summary,
  };
}

/**
 * Rule-based Personalized Revision Recommendations (ready for future AI swap).
 * Prioritizes low accuracy, poor understanding, stale practice dates, and upcoming exams,
 * while avoiding repeatedly recommending topics that are already Strong.
 */
export function generateRevisionRecommendations({
  subjects,
  topics,
  tasks = [],
  todayStr = getTodayString(),
  limit = 4,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const scheduledUpcomingTopicIds = new Set(
    tasks
      .filter((t) => !t.isCompleted && t.date >= todayStr && t.topicId)
      .map((t) => t.topicId)
  );

  const candidates = [];

  for (const topic of topics) {
    const evalResult = evaluateTopicPerformance(topic);
    if (evalResult.status === 'not_evaluated') continue;
    // Avoid repeatedly recommending Strong topics
    if (evalResult.status === 'strong') continue;

    const subject = subjectById.get(topic.subjectId);
    const daysSincePracticed = evalResult.lastPracticedDate
      ? Math.max(0, -daysUntil(evalResult.lastPracticedDate))
      : null;

    let score = 0;
    if (evalResult.status === 'needs_revision') score += 60;
    if (evalResult.status === 'improving') score += 30;
    if (evalResult.accuracy !== null) score += Math.max(0, 100 - evalResult.accuracy);
    if (evalResult.understanding === 'poor') score += 35;
    else if (evalResult.understanding === 'average') score += 15;

    if (daysSincePracticed !== null && daysSincePracticed >= PERFORMANCE_THRESHOLDS.staleDaysThreshold) {
      score += Math.min(30, daysSincePracticed * 2);
    }

    const examDays = subject?.examDate ? daysUntil(subject.examDate) : null;
    if (examDays !== null && examDays >= 0 && examDays <= 14) {
      score += 20;
    }

    // Build clear explanation sentence
    const reasons = [];
    reasons.push(`your accuracy is ${evalResult.accuracy}%`);
    reasons.push(`your understanding level is ${evalResult.understandingLabel}`);
    if (
      daysSincePracticed !== null &&
      daysSincePracticed >= PERFORMANCE_THRESHOLDS.staleDaysThreshold
    ) {
      reasons.push(`it has not been practiced in ${daysSincePracticed} days`);
    }

    const explanation =
      reasons.length === 3
        ? `${topic.name} is recommended because ${reasons[0]}, ${reasons[1]}, and ${reasons[2]}.`
        : `${topic.name} is recommended because ${reasons[0]} and ${reasons[1]}.`;

    candidates.push({
      topic,
      subject,
      evalResult,
      daysSincePracticed,
      hasUpcomingSession: scheduledUpcomingTopicIds.has(topic.id),
      score,
      explanation,
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function calculateOverallPracticeAccuracy(topics) {
  let totalAttempted = 0;
  let totalCorrect = 0;

  for (const topic of topics) {
    const evalResult = evaluateTopicPerformance(topic);
    if (evalResult.status !== 'not_evaluated') {
      totalAttempted += evalResult.attempted;
      totalCorrect += evalResult.correct;
    }
  }

  return {
    totalAttempted,
    totalCorrect,
    accuracy:
      totalAttempted === 0
        ? null
        : Math.round((totalCorrect / totalAttempted) * 100),
  };
}

export function calculateSubjectTopicPerformance(subjectId, topics) {
  const subjectTopics = topics.filter((t) => t.subjectId === subjectId);
  const counts = {
    strong: 0,
    improving: 0,
    needs_revision: 0,
    not_evaluated: 0,
  };
  let totalAttempted = 0;
  let totalCorrect = 0;

  for (const topic of subjectTopics) {
    const evalResult = evaluateTopicPerformance(topic);
    counts[evalResult.status] += 1;
    if (evalResult.status !== 'not_evaluated') {
      totalAttempted += evalResult.attempted;
      totalCorrect += evalResult.correct;
    }
  }

  return {
    ...counts,
    totalTopics: subjectTopics.length,
    totalAttempted,
    totalCorrect,
    accuracy:
      totalAttempted === 0
        ? null
        : Math.round((totalCorrect / totalAttempted) * 100),
  };
}

export function getMissedTasks(tasks, todayStr = getTodayString()) {
  return tasks
    .filter((t) => !t.isCompleted && t.date < todayStr)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function findRecoverySlotsForTask(
  missedTask,
  allTasks,
  settings,
  todayStr = getTodayString(),
  maxSlots = 4
) {
  const duration = Number(missedTask.durationMinutes) || 60;
  const slots = [];

  for (let offset = 0; offset < 7 && slots.length < maxSlots; offset += 1) {
    const date = addDays(todayStr, offset);
    const weekdayKey = getWeekdayKey(date);
    const dailyBudgetMinutes = Math.round(
      (Number(settings.hoursByWeekday?.[weekdayKey]) || 0) * 60
    );

    const dayTasks = allTasks.filter(
      (t) => t.date === date && t.id !== missedTask.id
    );
    const usedMinutes = dayTasks.reduce(
      (sum, t) => sum + (Number(t.durationMinutes) || 0),
      0
    );

    const startTime = findNextOpenTimeSlot(date, duration, allTasks, {
      excludeTaskId: missedTask.id,
    });
    if (!startTime) continue;

    const fitsDailyBudget =
      dailyBudgetMinutes > 0 && usedMinutes + duration <= dailyBudgetMinutes;

    if (fitsDailyBudget || dailyBudgetMinutes >= duration) {
      slots.push({
        date,
        startTime,
        dayLabel: offset === 0 ? 'Today' : `${getWeekdayLabel(weekdayKey)}, ${formatShortDate(date)}`,
        fitsDailyBudget,
        remainingMinutes: Math.max(0, dailyBudgetMinutes - usedMinutes),
      });
    }
  }

  // Sort slots that fit daily budget before tighter slots
  return slots.sort((a, b) => Number(b.fitsDailyBudget) - Number(a.fitsDailyBudget));
}

/**
 * Rule-based Smart Workload Balancing (designed with a clean interface for future AI integration).
 * Considers: exam deadlines, subject/topic priority, topic difficulty, recorded performance,
 * daily available hours, and existing scheduled sessions without overloading any single day.
 * Returns preview suggestions for student approval without modifying saved tasks.
 */
export function generateBalancedStudyPlan({
  subjects,
  topics,
  tasks,
  settings,
  startDate = getTodayString(),
  daysCount = 7,
}) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  // Skip topics that already have an upcoming uncompleted session scheduled
  const scheduledTopicIds = new Set(
    tasks
      .filter((t) => !t.isCompleted && t.date >= startDate && t.topicId)
      .map((t) => t.topicId)
  );

  const scoredTopics = topics
    .filter((topic) => !topic.isCompleted && !scheduledTopicIds.has(topic.id))
    .map((topic) => {
      const subject = subjectById.get(topic.subjectId);
      const perf = evaluateTopicPerformance(topic);
      const difficulty = topic.difficulty || 'medium';
      const topicPriority = topic.priority || 'medium';
      const subjectPriority = subject?.priority || 'medium';

      const daysLeft = subject?.examDate ? daysUntil(subject.examDate) : null;
      let examScore = 0;
      const reasons = [];

      if (daysLeft !== null && daysLeft >= 0) {
        if (daysLeft <= 7) {
          examScore = 50;
          reasons.push(`Exam in ${daysLeft}d`);
        } else if (daysLeft <= 14) {
          examScore = 30;
          reasons.push(`Exam in ${daysLeft}d`);
        } else if (daysLeft <= 30) {
          examScore = 15;
          reasons.push(`Exam in ${daysLeft}d`);
        }
      }

      if (subjectPriority === 'high' || topicPriority === 'high') {
        reasons.push('High priority');
      }
      if (difficulty === 'hard') {
        reasons.push('Hard topic');
      }
      if (perf.status === 'needs_revision') {
        reasons.push('Needs revision');
      } else if (perf.status === 'improving') {
        reasons.push('Improving');
      }

      const perfBoost =
        perf.status === 'needs_revision'
          ? 35
          : perf.status === 'improving'
          ? 18
          : perf.status === 'strong'
          ? -10
          : 0;

      const score =
        examScore +
        (PRIORITY_WEIGHT[subjectPriority] || 0) +
        (PRIORITY_WEIGHT[topicPriority] || 0) +
        (DIFFICULTY_WEIGHT[difficulty] || 0) +
        perfBoost;

      return {
        topic,
        subject,
        score,
        suggestedMinutes: DIFFICULTY_DURATION[difficulty] || 60,
        examDate: subject?.examDate || '',
        reasons: reasons.length > 0 ? reasons : ['Balanced syllabus progress'],
      };
    })
    .sort((a, b) => b.score - a.score);

  if (scoredTopics.length === 0) {
    return [];
  }

  // Track daily capacity and scheduled minutes to balance workload across the week
  const dayBuckets = [];
  for (let offset = 0; offset < daysCount; offset += 1) {
    const date = addDays(startDate, offset);
    const weekdayKey = getWeekdayKey(date);
    const budgetMinutes = Math.round(
      (Number(settings.hoursByWeekday?.[weekdayKey]) || 0) * 60
    );
    const existingForDay = tasks.filter((t) => t.date === date);
    const usedMinutes = existingForDay.reduce(
      (sum, t) => sum + (Number(t.durationMinutes) || 0),
      0
    );
    dayBuckets.push({
      date,
      weekdayKey,
      budgetMinutes,
      usedMinutes,
    });
  }

  const plannedTasks = [];

  for (const item of scoredTopics) {
    const allCurrentTasks = [...tasks, ...plannedTasks];

    // Prefer days before the topic's examDate (if any) with lowest current load ratio
    const eligibleDays = dayBuckets
      .filter((day) => {
        if (day.budgetMinutes < 30) return false;
        const remaining = day.budgetMinutes - day.usedMinutes;
        if (remaining < 30) return false;
        if (item.examDate && item.examDate >= startDate && day.date > item.examDate) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ratioA = a.usedMinutes / a.budgetMinutes;
        const ratioB = b.usedMinutes / b.budgetMinutes;
        if (Math.abs(ratioA - ratioB) > 0.05) return ratioA - ratioB;
        return a.date.localeCompare(b.date);
      });

    for (const chosenDay of eligibleDays) {
      const remaining = chosenDay.budgetMinutes - chosenDay.usedMinutes;
      const duration = Math.min(item.suggestedMinutes, remaining);
      if (duration < 30) continue;

      const startTime = findNextOpenTimeSlot(chosenDay.date, duration, allCurrentTasks);
      if (!startTime) continue;

      chosenDay.usedMinutes += duration;
      plannedTasks.push({
        previewId: `preview_${item.topic.id}_${chosenDay.date}`,
        subjectId: item.topic.subjectId,
        topicId: item.topic.id,
        date: chosenDay.date,
        startTime,
        durationMinutes: duration,
        description: `Suggested: ${item.reasons.join(' · ')}`,
        reasons: item.reasons,
        score: item.score,
        isCompleted: false,
      });
      break;
    }
  }

  return plannedTasks;
}

export function generateSmartStudyPlan(params) {
  return generateBalancedStudyPlan(params);
}

export function calculateStudyConsistency(tasks, todayStr = getTodayString()) {
  const completedTasks = tasks.filter((t) => t.isCompleted);
  const completedByDate = new Map();

  for (const task of completedTasks) {
    const prev = completedByDate.get(task.date) || 0;
    completedByDate.set(task.date, prev + (Number(task.durationMinutes) || 0));
  }

  let activeDaysLast7 = 0;
  let totalMinutesLast7 = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const d = addDays(todayStr, -offset);
    const mins = completedByDate.get(d) || 0;
    if (mins > 0) {
      activeDaysLast7 += 1;
      totalMinutesLast7 += mins;
    }
  }

  // Consecutive days streak ending today, or yesterday if today hasn't been logged yet
  let streakAnchor = todayStr;
  if (!completedByDate.has(todayStr) && completedByDate.has(addDays(todayStr, -1))) {
    streakAnchor = addDays(todayStr, -1);
  }

  let currentStreak = 0;
  while (completedByDate.has(addDays(streakAnchor, -currentStreak))) {
    currentStreak += 1;
    if (currentStreak > 365) break;
  }

  return {
    activeDaysLast7,
    consistencyPercentage: Math.round((activeDaysLast7 / 7) * 100),
    currentStreak,
    totalMinutesLast7,
    averageDailyMinutesLast7: Math.round(totalMinutesLast7 / 7),
  };
}

export function calculateSessionBreakdown(tasks, todayStr = getTodayString()) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.isCompleted).length;
  const missed = tasks.filter((t) => !t.isCompleted && t.date < todayStr).length;
  const pendingUpcoming = tasks.filter(
    (t) => !t.isCompleted && t.date >= todayStr
  ).length;

  return {
    total,
    completed,
    missed,
    pendingUpcoming,
    pendingTotal: total - completed,
    completedPct: total === 0 ? 0 : Math.round((completed / total) * 100),
    missedPct: total === 0 ? 0 : Math.round((missed / total) * 100),
    pendingUpcomingPct:
      total === 0 ? 0 : Math.round((pendingUpcoming / total) * 100),
  };
}
