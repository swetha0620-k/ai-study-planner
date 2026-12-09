import { Link } from 'react-router-dom';
import { Flame, TrendingUp } from 'lucide-react';
import ProgressBar from '../components/common/ProgressBar';
import StatCard from '../components/dashboard/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import ProgressRing from '../components/progress/ProgressRing';
import { useAppData } from '../context/AppDataContext';
import { formatDisplayDate, formatDuration, getTodayString, getWeekDates } from '../utils/dates';
import {
  calculateOverallPracticeAccuracy,
  calculateOverallProgress,
  calculateSessionBreakdown,
  calculateStudyConsistency,
  calculateSubjectProgress,
  calculateSubjectTopicPerformance,
  calculateTaskStats,
  evaluateTopicPerformance,
  getWeeklyStudyMinutes,
} from '../utils/progress';

const PERF_BADGE_CLASS = {
  strong: 'badge badge-success',
  improving: 'badge badge-warning',
  needs_revision: 'badge badge-danger',
  not_evaluated: 'badge',
};

export default function ProgressPage() {
  const { subjects, topics, tasks } = useAppData();
  const todayStr = getTodayString();
  const weekDates = getWeekDates(todayStr);

  const overall = calculateOverallProgress(topics);
  const taskStats = calculateTaskStats(tasks, todayStr);
  const weeklyData = getWeeklyStudyMinutes(tasks, weekDates);
  const consistency = calculateStudyConsistency(tasks, todayStr);
  const sessionBreakdown = calculateSessionBreakdown(tasks, todayStr);

  const todayCompletedMinutes = tasks
    .filter((t) => t.date === todayStr && t.isCompleted)
    .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);

  const weeklyCompletedMinutes = weeklyData.reduce(
    (sum, d) => sum + d.completedMinutes,
    0
  );
  const weeklyPlannedMinutes = weeklyData.reduce(
    (sum, d) => sum + d.plannedMinutes,
    0
  );

  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const topicPerfItems = topics.map((topic) => ({
    topic,
    subject: subjectById.get(topic.subjectId),
    evalResult: evaluateTopicPerformance(topic),
  }));

  const perfSummary = topicPerfItems.reduce(
    (acc, item) => {
      acc[item.evalResult.status] += 1;
      return acc;
    },
    { strong: 0, improving: 0, needs_revision: 0, not_evaluated: 0 }
  );

  const overallPractice = calculateOverallPracticeAccuracy(topics);

  const assessedTopics = topicPerfItems
    .filter((item) => item.evalResult.status !== 'not_evaluated')
    .sort((a, b) => b.evalResult.priorityRank - a.evalResult.priorityRank);

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Progress Analytics</h1>
          <p className="page-subtitle">
            Monitor daily and weekly study time, session completion, consistency,
            and topic performance
          </p>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="card empty-state">
          <TrendingUp size={32} className="empty-icon" aria-hidden="true" />
          <p>No subjects yet. Add subjects and topics to see your analytics.</p>
          <Link to="/subjects" className="btn btn-primary">
            Go to Subjects
          </Link>
        </div>
      ) : (
        <>
          {/* Top Summary Stats */}
          <div className="stats-grid">
            <StatCard
              title="Daily Study Time (Today)"
              value={formatDuration(todayCompletedMinutes)}
              hint={`7-day avg: ${formatDuration(
                consistency.averageDailyMinutesLast7
              )} / day`}
              accentColor="var(--primary)"
            />
            <StatCard
              title="Weekly Study Time"
              value={formatDuration(weeklyCompletedMinutes)}
              hint={`${formatDuration(weeklyPlannedMinutes)} planned this week`}
              accentColor="var(--warning)"
            />
            <StatCard
              title="Study Consistency (7d)"
              value={`${consistency.activeDaysLast7}/7 days`}
              hint={`${consistency.consistencyPercentage}% active days`}
              accentColor="var(--success)"
            />
            <StatCard
              title="Current Study Streak"
              value={`${consistency.currentStreak}d`}
              hint={
                consistency.currentStreak === 0
                  ? 'Complete a session to start a streak'
                  : 'Consecutive study days'
              }
              accentColor="#f97316"
            />
          </div>

          {/* Syllabus Ring + Completed vs Pending Sessions */}
          <div className="grid-2">
            <div
              className="card"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 24,
              }}
            >
              <ProgressRing
                value={overall.percentage}
                size={136}
                label="Syllabus"
              />
              <div className="form-stack" style={{ gap: 8, flex: 1 }}>
                <h2 className="card-title">Overall Syllabus &amp; Practice Mastery</h2>
                <p className="page-subtitle">
                  {overall.completed} of {overall.total} topics completed · Overall
                  practice accuracy:{' '}
                  <strong>
                    {overallPractice.accuracy === null
                      ? '—'
                      : `${overallPractice.accuracy}% (${overallPractice.totalCorrect}/${overallPractice.totalAttempted})`}
                  </strong>
                </p>
                <div className="reason-tags">
                  <span className="badge badge-success">
                    Strong: {perfSummary.strong}
                  </span>
                  <span className="badge badge-warning">
                    Improving: {perfSummary.improving}
                  </span>
                  <span className="badge badge-danger">
                    Needs Revision: {perfSummary.needs_revision}
                  </span>
                  <span className="badge">
                    Not Evaluated: {perfSummary.not_evaluated}
                  </span>
                </div>
              </div>
            </div>

            <section className="card" aria-label="Completed versus pending sessions">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Completed vs. Pending Sessions</h2>
                  <p className="page-subtitle">
                    {sessionBreakdown.total} total session(s) recorded
                  </p>
                </div>
                <span className="badge">
                  <Flame size={13} aria-hidden="true" />
                  {formatDuration(taskStats.completedMinutes)} total logged
                </span>
              </div>

              {sessionBreakdown.total === 0 ? (
                <p className="page-subtitle">
                  No study sessions scheduled yet. Add sessions in the Planner.
                </p>
              ) : (
                <div className="form-stack" style={{ gap: 14 }}>
                  <div
                    className="segmented-bar"
                    role="img"
                    aria-label={`${sessionBreakdown.completedPct}% completed, ${sessionBreakdown.pendingUpcomingPct}% upcoming, ${sessionBreakdown.missedPct}% missed`}
                  >
                    {sessionBreakdown.completedPct > 0 && (
                      <div
                        className="seg-completed"
                        style={{ width: `${sessionBreakdown.completedPct}%` }}
                      />
                    )}
                    {sessionBreakdown.pendingUpcomingPct > 0 && (
                      <div
                        className="seg-pending"
                        style={{
                          width: `${sessionBreakdown.pendingUpcomingPct}%`,
                        }}
                      />
                    )}
                    {sessionBreakdown.missedPct > 0 && (
                      <div
                        className="seg-missed"
                        style={{ width: `${sessionBreakdown.missedPct}%` }}
                      />
                    )}
                  </div>

                  <div className="overview-metrics overview-metrics-3">
                    <div className="overview-metric">
                      <span className="overview-label">Completed</span>
                      <strong className="overview-value text-success">
                        {sessionBreakdown.completed} ({sessionBreakdown.completedPct}%)
                      </strong>
                    </div>
                    <div className="overview-metric">
                      <span className="overview-label">Pending</span>
                      <strong className="overview-value">
                        {sessionBreakdown.pendingUpcoming} (
                        {sessionBreakdown.pendingUpcomingPct}%)
                      </strong>
                    </div>
                    <div className="overview-metric">
                      <span className="overview-label">Missed</span>
                      <strong className="overview-value text-danger">
                        {sessionBreakdown.missed} ({sessionBreakdown.missedPct}%)
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Weekly Study Chart + Daily Breakdown */}
          <div className="grid-2">
            <WeeklyChart
              data={weeklyData}
              title="Weekly Study Time"
              subtitle="Completed vs planned hours (Mon–Sun)"
            />

            <section className="card" aria-label="Daily study time breakdown">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Daily Study Time (This Week)</h2>
                  <p className="page-subtitle">Day-by-day logged minutes</p>
                </div>
              </div>
              <div className="form-stack" style={{ gap: 10 }}>
                {weeklyData.map((day) => {
                  const pct =
                    day.plannedMinutes === 0
                      ? 0
                      : Math.round(
                          (day.completedMinutes / day.plannedMinutes) * 100
                        );
                  return (
                    <div key={day.date} className="subject-progress-item">
                      <div className="subject-progress-top">
                        <strong>{day.label}</strong>
                        <span className="page-subtitle">
                          {formatDuration(day.completedMinutes)} done /{' '}
                          {formatDuration(day.plannedMinutes)} planned
                        </span>
                      </div>
                      <ProgressBar value={pct} />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Subject-wise Completion */}
          <section className="form-stack" aria-label="Subject-wise completion">
            <h2 className="card-title">Subject-wise Completion</h2>
            <div className="cards-grid">
              {subjects.map((subject) => {
                const prog = calculateSubjectProgress(subject.id, topics);
                const subPerf = calculateSubjectTopicPerformance(
                  subject.id,
                  topics
                );
                const subjectTasks = tasks.filter(
                  (t) => t.subjectId === subject.id
                );
                const doneMinutes = subjectTasks
                  .filter((t) => t.isCompleted)
                  .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);
                const plannedMinutes = subjectTasks.reduce(
                  (sum, t) => sum + (Number(t.durationMinutes) || 0),
                  0
                );

                return (
                  <div
                    key={subject.id}
                    className="card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      borderTop: `4px solid ${subject.color}`,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <h3 className="card-title">{subject.name}</h3>
                      <strong>{prog.percentage}%</strong>
                    </div>

                    <ProgressBar value={prog.percentage} color={subject.color} />

                    <div
                      className="list-row-meta"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <span>
                        {prog.completed}/{prog.total} topics done
                      </span>
                      <span>
                        {formatDuration(doneMinutes)} /{' '}
                        {formatDuration(plannedMinutes)} studied
                      </span>
                    </div>

                    <div className="reason-tags">
                      <span className="badge">
                        Practice:{' '}
                        {subPerf.accuracy === null ? '—' : `${subPerf.accuracy}%`}
                      </span>
                      <span className="badge badge-success">
                        {subPerf.strong} Strong
                      </span>
                      <span className="badge badge-warning">
                        {subPerf.improving} Improving
                      </span>
                      <span className="badge badge-danger">
                        {subPerf.needs_revision} Revision
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Topic-wise Performance */}
          <section className="card" aria-label="Topic-wise performance">
            <div className="card-header">
              <div>
                <h2 className="card-title">Topic-wise Performance</h2>
                <p className="page-subtitle">
                  Evaluated strictly from your recorded practice accuracy and
                  confidence
                </p>
              </div>
              <Link to="/topic-analysis" className="btn btn-secondary btn-sm">
                Open Topic Analysis
              </Link>
            </div>

            {assessedTopics.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                <p>
                  No topic practice data recorded yet. Open{' '}
                  <Link to="/topic-analysis" className="inline-link">
                    Topic Analysis
                  </Link>{' '}
                  and click <strong>Log Practice</strong> to evaluate your topics.
                </p>
              </div>
            ) : (
              <div className="item-list">
                {assessedTopics.map(({ topic, subject, evalResult }) => (
                  <div key={topic.id} className="list-row session-row">
                    <div className="list-row-left">
                      <span
                        className="color-dot"
                        style={{
                          backgroundColor: subject?.color || 'var(--primary)',
                        }}
                        aria-hidden="true"
                      />
                      <div className="list-row-text">
                        <span className="list-row-title">{topic.name}</span>
                        <span className="list-row-meta">
                          {subject?.name} · {evalResult.reason}
                          {evalResult.lastPracticedDate &&
                            ` · Last practiced ${formatDisplayDate(
                              evalResult.lastPracticedDate
                            )}`}
                        </span>
                      </div>
                    </div>
                    <div className="header-actions">
                      <span className="badge">
                        Revision: {evalResult.revisionPriority}
                      </span>
                      <span className={PERF_BADGE_CLASS[evalResult.status]}>
                        {evalResult.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
