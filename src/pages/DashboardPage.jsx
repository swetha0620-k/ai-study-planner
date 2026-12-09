import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
} from 'lucide-react';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import StatCard from '../components/dashboard/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import TaskForm from '../components/planner/TaskForm';
import TaskList from '../components/planner/TaskList';
import { useAppData } from '../context/AppDataContext';
import {
  daysUntil,
  formatDisplayDate,
  formatDuration,
  getTodayString,
  getWeekDates,
  timeToMinutes,
} from '../utils/dates';
import {
  calculateOverallProgress,
  calculateSubjectProgress,
  calculateTaskStats,
  evaluateTopicPerformance,
  generateRevisionRecommendations,
  getMissedTasks,
  getWeeklyStudyMinutes,
} from '../utils/progress';

export default function DashboardPage() {
  const {
    subjects,
    topics,
    tasks,
    settings,
    addTask,
    toggleTaskComplete,
    loadSampleData,
  } = useAppData();

  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [dashboardNotice, setDashboardNotice] = useState('');

  const todayStr = getTodayString();
  const weekDates = getWeekDates(todayStr);
  const weeklyData = getWeeklyStudyMinutes(tasks, weekDates);
  const overall = calculateOverallProgress(topics);
  const taskStats = calculateTaskStats(tasks, todayStr);
  const missedTasks = getMissedTasks(tasks, todayStr);

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  const todayTasks = tasks
    .filter((t) => t.date === todayStr)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const upcomingExams = subjects
    .filter((s) => s.examDate && daysUntil(s.examDate) >= 0)
    .sort((a, b) => daysUntil(a.examDate) - daysUntil(b.examDate));

  const weeklyMinutesCompleted = weeklyData.reduce(
    (sum, d) => sum + d.completedMinutes,
    0
  );
  const weeklyMinutesPlanned = weeklyData.reduce(
    (sum, d) => sum + d.plannedMinutes,
    0
  );

  const weakTopicsCount = topics.filter(
    (t) => evaluateTopicPerformance(t).status === 'needs_revision'
  ).length;

  const attentionTopics = generateRevisionRecommendations({
    subjects,
    topics,
    tasks,
    todayStr,
    limit: 3,
  });

  function handleQuickAddSession(values) {
    const ok = addTask(values);
    if (ok) {
      setIsAddSessionOpen(false);
      setDashboardNotice('Study session added to your planner.');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {settings.studentName
              ? `Welcome back, ${settings.studentName}`
              : 'Study Dashboard'}
          </h1>
          <p className="page-subtitle">
            Today is {formatDisplayDate(todayStr)}
          </p>
        </div>

        <div className="header-actions">
          {subjects.length > 0 && (
            <Button onClick={() => setIsAddSessionOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Study Session</span>
            </Button>
          )}
          <Link to="/planner" className="btn btn-secondary">
            Open Planner
          </Link>
        </div>
      </div>

      {dashboardNotice && (
        <div className="alert-banner" role="status">
          <span>{dashboardNotice}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDashboardNotice('')}
          >
            Dismiss
          </Button>
        </div>
      )}

      {subjects.length === 0 ? (
        <div className="card empty-state empty-state-rich">
          <div className="empty-icon-circle" aria-hidden="true">
            <BookOpen size={32} />
          </div>
          <h2>Start your study plan</h2>
          <p className="empty-state-copy">
            Add your first academic subject and syllabus topics, or load sample
            B.Tech CSE data to explore how planning, recovery, and analytics work.
          </p>
          <div className="header-actions">
            <Link to="/subjects" className="btn btn-primary">
              <Plus size={16} aria-hidden="true" />
              <span>Add First Subject</span>
            </Link>
            <Button variant="secondary" onClick={loadSampleData}>
              <Sparkles size={16} aria-hidden="true" />
              <span>Load Sample CSE Data</span>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              title="Today's Sessions"
              value={`${taskStats.todayCompleted}/${taskStats.todayTasks}`}
              hint={
                taskStats.todayTasks === 0
                  ? 'No sessions scheduled today'
                  : 'Completed today'
              }
              accentColor="var(--primary)"
            />
            <StatCard
              title="Overall Completion"
              value={`${overall.percentage}%`}
              hint={`${overall.completed} of ${overall.total} syllabus topics done`}
              accentColor="var(--success)"
            />
            <StatCard
              title="Weekly Study Hours"
              value={formatDuration(weeklyMinutesCompleted)}
              hint={`${formatDuration(weeklyMinutesPlanned)} planned this week`}
              accentColor="var(--warning)"
            />
            <StatCard
              title="Missed Sessions"
              value={missedTasks.length}
              hint={
                missedTasks.length === 0
                  ? 'All past sessions on track'
                  : 'Need rescheduling in Planner'
              }
              accentColor={
                missedTasks.length > 0 ? 'var(--danger)' : 'var(--success)'
              }
            />
          </div>

          {missedTasks.length > 0 && (
            <section
              className="card recovery-section"
              aria-label="Missed study sessions"
            >
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertCircle
                    size={20}
                    className="text-danger"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="card-title">
                      Missed Sessions ({missedTasks.length})
                    </h2>
                    <p className="page-subtitle">
                      Reschedule missed sessions to stay balanced this week
                    </p>
                  </div>
                </div>
                <Link to="/planner" className="btn btn-danger btn-sm">
                  Recover in Planner
                </Link>
              </div>
              <div className="item-list">
                {missedTasks.slice(0, 3).map((task) => {
                  const sub = subjectById.get(task.subjectId);
                  const top = task.topicId ? topicById.get(task.topicId) : null;
                  return (
                    <div key={task.id} className="list-row session-missed">
                      <div className="list-row-left">
                        <span
                          className="color-dot"
                          style={{ backgroundColor: sub?.color || 'var(--danger)' }}
                          aria-hidden="true"
                        />
                        <div className="list-row-text">
                          <span className="list-row-title">
                            {top?.name || `${sub?.name || 'Study'} — General Revision`}
                          </span>
                          <span className="list-row-meta">
                            Missed on {formatDisplayDate(task.date)} · {task.startTime} ·{' '}
                            {formatDuration(task.durationMinutes)}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => toggleTaskComplete(task.id)}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>Mark Done</span>
                      </Button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="grid-2">
            <WeeklyChart data={weeklyData} />

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Today&apos;s Study Sessions</h2>
                  <p className="page-subtitle">
                    Check off sessions as you complete them
                  </p>
                </div>
                <div className="header-actions">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setIsAddSessionOpen(true)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Add</span>
                  </Button>
                  <Link to="/planner" className="btn btn-ghost btn-sm">
                    View all
                  </Link>
                </div>
              </div>
              <TaskList
                tasks={todayTasks}
                subjects={subjects}
                topics={topics}
                onToggleComplete={toggleTaskComplete}
              />
            </div>
          </div>

          <div className="grid-2">
            {/* Subject-wise Progress */}
            <section className="card" aria-label="Subject-wise progress">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Subject-wise Progress</h2>
                  <p className="page-subtitle">Syllabus completion per course</p>
                </div>
                <Link to="/progress" className="btn btn-ghost btn-sm">
                  Full analytics
                </Link>
              </div>
              <div className="form-stack">
                {subjects.map((subject) => {
                  const prog = calculateSubjectProgress(subject.id, topics);
                  return (
                    <div key={subject.id} className="subject-progress-item">
                      <div className="subject-progress-top">
                        <Link
                          to={`/topics?subject=${subject.id}`}
                          className="subject-progress-name"
                        >
                          <span
                            className="color-dot"
                            style={{ backgroundColor: subject.color }}
                            aria-hidden="true"
                          />
                          <span>{subject.name}</span>
                        </Link>
                        <span className="page-subtitle">
                          {prog.completed}/{prog.total} topics ({prog.percentage}%)
                        </span>
                      </div>
                      <ProgressBar
                        value={prog.percentage}
                        color={subject.color}
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Topics Requiring Attention + Upcoming Deadlines */}
            <div className="form-stack">
              <section className="card" aria-label="Topics requiring attention">
                <div className="card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h2 className="card-title">Topics Requiring Attention</h2>
                      {weakTopicsCount > 0 && (
                        <span className="badge badge-danger">
                          {weakTopicsCount} weak
                        </span>
                      )}
                    </div>
                    <p className="page-subtitle">
                      Highest-priority topics from your recorded practice results
                    </p>
                  </div>
                  <Link to="/topic-analysis" className="btn btn-secondary btn-sm">
                    Open Topic Analysis
                  </Link>
                </div>

                {attentionTopics.length === 0 ? (
                  <p className="page-subtitle">
                    No weak or improving topics flagged yet. Record practice
                    results in{' '}
                    <Link to="/topic-analysis" className="inline-link">
                      Topic Analysis
                    </Link>{' '}
                    to see personalized priorities.
                  </p>
                ) : (
                  <div className="item-list">
                    {attentionTopics.map(({ topic, subject, evalResult }) => (
                      <div key={topic.id} className="list-row">
                        <div className="list-row-left">
                          <span
                            className="color-dot"
                            style={{
                              backgroundColor: subject?.color || 'var(--warning)',
                            }}
                            aria-hidden="true"
                          />
                          <div className="list-row-text">
                            <span className="list-row-title">{topic.name}</span>
                            <span className="list-row-meta">
                              {subject?.name} · {evalResult.reason}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`badge ${
                            evalResult.status === 'needs_revision'
                              ? 'badge-danger'
                              : 'badge-warning'
                          }`}
                        >
                          {evalResult.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="card" aria-label="Upcoming deadlines">
                <div className="card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CalendarClock size={18} aria-hidden="true" />
                    <h2 className="card-title">Upcoming Exam Deadlines</h2>
                  </div>
                  <Link to="/subjects" className="btn btn-ghost btn-sm">
                    Edit dates
                  </Link>
                </div>

                {upcomingExams.length === 0 ? (
                  <p className="page-subtitle">
                    No upcoming exam dates set. Add exam dates in{' '}
                    <Link to="/subjects" className="inline-link">
                      Subjects
                    </Link>{' '}
                    to prioritize deadlines.
                  </p>
                ) : (
                  <div className="item-list">
                    {upcomingExams.map((sub) => {
                      const days = daysUntil(sub.examDate);
                      return (
                        <div key={sub.id} className="list-row">
                          <div className="list-row-left">
                            <span
                              className="color-dot"
                              style={{ backgroundColor: sub.color }}
                              aria-hidden="true"
                            />
                            <div className="list-row-text">
                              <span className="list-row-title">{sub.name}</span>
                              <span className="list-row-meta">
                                {formatDisplayDate(sub.examDate)}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`badge ${
                              days === 0
                                ? 'badge-danger'
                                : days <= 7
                                ? 'badge-warning'
                                : ''
                            }`}
                          >
                            {days === 0 ? 'Today' : `${days}d left`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={isAddSessionOpen}
        title="Add Study Session"
        onClose={() => setIsAddSessionOpen(false)}
      >
        <TaskForm
          subjects={subjects}
          topics={topics}
          existingTasks={tasks}
          defaultDate={todayStr}
          onSubmit={handleQuickAddSession}
          onCancel={() => setIsAddSessionOpen(false)}
        />
      </Modal>
    </>
  );
}
