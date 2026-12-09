import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarPlus,
  Info,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import TaskForm from '../components/planner/TaskForm';
import TopicPerformanceModal from '../components/topics/TopicPerformanceModal';
import { useAppData } from '../context/AppDataContext';
import {
  addDays,
  findNextOpenTimeSlot,
  formatDisplayDate,
  getTodayString,
} from '../utils/dates';
import {
  evaluateTopicPerformance,
  generateRevisionRecommendations,
} from '../utils/progress';

const STATUS_BADGE_CLASS = {
  strong: 'badge badge-success',
  improving: 'badge badge-warning',
  needs_revision: 'badge badge-danger',
  not_evaluated: 'badge',
};

const FILTER_TABS = [
  { key: 'all', label: 'All Topics' },
  { key: 'needs_revision', label: 'Needs Revision' },
  { key: 'improving', label: 'Improving' },
  { key: 'strong', label: 'Strong' },
  { key: 'not_evaluated', label: 'Not Evaluated' },
];

export default function TopicAnalysisPage() {
  const {
    subjects,
    topics,
    tasks,
    addTask,
    logTopicPerformance,
    clearTopicPerformance,
  } = useAppData();

  const todayStr = getTodayString();
  const [statusFilter, setStatusFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [practiceTopic, setPracticeTopic] = useState(null);
  const [sessionPrefill, setSessionPrefill] = useState(null);
  const [notice, setNotice] = useState('');

  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const evaluatedItems = topics.map((topic) => ({
    topic,
    subject: subjectById.get(topic.subjectId),
    evalResult: evaluateTopicPerformance(topic),
  }));

  const counts = evaluatedItems.reduce(
    (acc, item) => {
      acc[item.evalResult.status] += 1;
      return acc;
    },
    { strong: 0, improving: 0, needs_revision: 0, not_evaluated: 0 }
  );

  const recommendations = generateRevisionRecommendations({
    subjects,
    topics,
    tasks,
    todayStr,
    limit: 4,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = evaluatedItems
    .filter(({ topic, subject, evalResult }) => {
      if (statusFilter !== 'all' && evalResult.status !== statusFilter) {
        return false;
      }
      if (subjectFilter !== 'all' && topic.subjectId !== subjectFilter) {
        return false;
      }
      if (normalizedQuery) {
        const matchesTopic = topic.name.toLowerCase().includes(normalizedQuery);
        const matchesSubject = (subject?.name || '')
          .toLowerCase()
          .includes(normalizedQuery);
        if (!matchesTopic && !matchesSubject) return false;
      }
      return true;
    })
    .sort(
      (a, b) => b.evalResult.priorityRank - a.evalResult.priorityRank
    );

  function openScheduleFromRecommendation(rec) {
    // Find first open 60-minute slot today or in the next 7 days
    let chosenDate = todayStr;
    let chosenTime = null;
    for (let offset = 0; offset < 7; offset += 1) {
      const candidateDate = addDays(todayStr, offset);
      const slot = findNextOpenTimeSlot(candidateDate, 60, tasks);
      if (slot) {
        chosenDate = candidateDate;
        chosenTime = slot;
        break;
      }
    }

    setSessionPrefill({
      subjectId: rec.topic.subjectId,
      topicId: rec.topic.id,
      date: chosenDate,
      startTime: chosenTime || '17:00',
      durationMinutes: 60,
      description: `Revision: ${rec.explanation}`,
    });
  }

  function handleSaveSession(values) {
    const ok = addTask(values);
    if (ok) {
      setSessionPrefill(null);
      setNotice(
        `Study session scheduled for ${formatDisplayDate(values.date)} at ${
          values.startTime
        }.`
      );
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Topic Analysis</h1>
          <p className="page-subtitle">
            Identify weak topics from practice records and review personalized
            revision recommendations
          </p>
        </div>
        <div className="header-actions">
          <Link to="/topics" className="btn btn-secondary">
            Manage Topics
          </Link>
          <Link to="/planner" className="btn btn-primary">
            Open Planner
          </Link>
        </div>
      </div>

      {notice && (
        <div className="alert-banner" role="status">
          <span>{notice}</span>
          <Button variant="ghost" size="sm" onClick={() => setNotice('')}>
            Dismiss
          </Button>
        </div>
      )}

      {subjects.length === 0 || topics.length === 0 ? (
        <div className="card empty-state empty-state-rich">
          <div className="empty-icon-circle" aria-hidden="true">
            <Target size={32} />
          </div>
          <h2>No topics available to analyze yet</h2>
          <p className="empty-state-copy">
            Add subjects and syllabus topics first, then record your practice
            questions and understanding level to identify weak topics.
          </p>
          <div className="header-actions">
            <Link
              to={subjects.length === 0 ? '/subjects' : '/topics'}
              className="btn btn-primary"
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>
                {subjects.length === 0 ? 'Add Subjects' : 'Add Topics'}
              </span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Classification Guide Banner */}
          <div className="card analysis-guide">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={16} className="text-primary" aria-hidden="true" />
              <strong>How Topic Status is Calculated</strong>
            </div>
            <div className="reason-tags" style={{ marginTop: 8 }}>
              <span className="badge badge-success">
                Strong: 80–100% &amp; Good/Excellent ({counts.strong})
              </span>
              <span className="badge badge-warning">
                Improving: 50–79% or Average ({counts.improving})
              </span>
              <span className="badge badge-danger">
                Needs Revision: Below 50% or Poor ({counts.needs_revision})
              </span>
              <span className="badge">
                Not Evaluated: No practice data ({counts.not_evaluated})
              </span>
            </div>
          </div>

          {/* Recommended Next Topics */}
          <section
            className="card"
            aria-label="Recommended next topics"
          >
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} className="text-primary" aria-hidden="true" />
                <div>
                  <h2 className="card-title">Recommended Next Topics</h2>
                  <p className="page-subtitle">
                    Rule-based revision suggestions ranked by accuracy,
                    understanding level, practice recency, and exam deadlines
                  </p>
                </div>
              </div>
            </div>

            {recommendations.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 12px' }}>
                <p>
                  {counts.strong > 0 &&
                  counts.needs_revision === 0 &&
                  counts.improving === 0
                    ? 'All evaluated topics are currently Strong! Log practice on Not Evaluated topics to expand your analysis.'
                    : 'No practice records logged yet. Click Log Practice on any topic below to generate revision recommendations.'}
                </p>
              </div>
            ) : (
              <div className="cards-grid">
                {recommendations.map((rec) => (
                  <article
                    key={rec.topic.id}
                    className="recommendation-card"
                    style={{
                      borderTopColor: rec.subject?.color || 'var(--primary)',
                    }}
                  >
                    <div className="recommendation-top">
                      <div className="detail-subject-pill">
                        <span
                          className="color-dot"
                          style={{
                            backgroundColor:
                              rec.subject?.color || 'var(--primary)',
                          }}
                          aria-hidden="true"
                        />
                        <span className="schedule-subject">
                          {rec.subject?.name || 'Subject'}
                        </span>
                      </div>
                      <span className={STATUS_BADGE_CLASS[rec.evalResult.status]}>
                        {rec.evalResult.label}
                      </span>
                    </div>

                    <h3 className="card-title">{rec.topic.name}</h3>
                    <p className="recommendation-reason">{rec.explanation}</p>

                    <div className="list-row-meta">
                      <span>Accuracy: {rec.evalResult.accuracy}%</span>
                      <span>·</span>
                      <span>
                        Understanding: {rec.evalResult.understandingLabel}
                      </span>
                      {rec.evalResult.lastPracticedDate && (
                        <>
                          <span>·</span>
                          <span>
                            Last:{' '}
                            {formatDisplayDate(rec.evalResult.lastPracticedDate)}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="recommendation-actions">
                      <Button
                        size="sm"
                        onClick={() => openScheduleFromRecommendation(rec)}
                      >
                        <CalendarPlus size={14} aria-hidden="true" />
                        <span>Create Study Session</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setPracticeTopic(rec.topic)}
                      >
                        <BarChart3 size={14} aria-hidden="true" />
                        <span>Update Practice</span>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Filters & Search */}
          <div className="card filter-bar" style={{ justifyContent: 'space-between' }}>
            <div className="header-actions">
              {FILTER_TABS.map((tab) => (
                <Button
                  key={tab.key}
                  size="sm"
                  variant={statusFilter === tab.key ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>

            <div className="header-actions">
              <select
                className="select"
                style={{ maxWidth: 210 }}
                aria-label="Filter analysis by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              >
                <option value="all">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>

              <div className="search-input-wrap">
                <Search size={15} className="search-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="input search-input"
                  placeholder="Search topic or subject..."
                  aria-label="Search topic or subject"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* All Topics Analysis Table */}
          <section className="card" aria-label="Topic performance details">
            {filteredItems.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                <p>No topics match the current filters or search query.</p>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="analysis-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Topic</th>
                      <th>Attempted</th>
                      <th>Correct</th>
                      <th>Accuracy</th>
                      <th>Understanding</th>
                      <th>Status</th>
                      <th>Last Practiced</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map(({ topic, subject, evalResult }) => (
                      <tr key={topic.id}>
                        <td>
                          <div className="detail-subject-pill">
                            <span
                              className="color-dot"
                              style={{
                                backgroundColor:
                                  subject?.color || 'var(--primary)',
                              }}
                              aria-hidden="true"
                            />
                            <span>{subject?.name || '—'}</span>
                          </div>
                        </td>
                        <td>
                          <strong>{topic.name}</strong>
                          {topic.performance?.notes && (
                            <div className="table-note">
                              {topic.performance.notes}
                            </div>
                          )}
                        </td>
                        <td>
                          {evalResult.status === 'not_evaluated'
                            ? '—'
                            : evalResult.attempted}
                        </td>
                        <td>
                          {evalResult.status === 'not_evaluated'
                            ? '—'
                            : evalResult.correct}
                        </td>
                        <td>
                          {evalResult.accuracy === null
                            ? '—'
                            : `${evalResult.accuracy}%`}
                        </td>
                        <td>{evalResult.understandingLabel}</td>
                        <td>
                          <span className={STATUS_BADGE_CLASS[evalResult.status]}>
                            {evalResult.label}
                          </span>
                        </td>
                        <td>
                          {evalResult.lastPracticedDate
                            ? formatDisplayDate(evalResult.lastPracticedDate)
                            : '—'}
                        </td>
                        <td>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setPracticeTopic(topic)}
                          >
                            {evalResult.status === 'not_evaluated'
                              ? 'Log Practice'
                              : 'Edit Practice'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Log / Edit Practice Modal */}
      <Modal
        isOpen={Boolean(practiceTopic)}
        title="Record Topic Practice Performance"
        onClose={() => setPracticeTopic(null)}
      >
        {practiceTopic && (
          <TopicPerformanceModal
            topic={practiceTopic}
            onSubmit={(perfPayload) => {
              logTopicPerformance(practiceTopic.id, perfPayload);
              setPracticeTopic(null);
              setNotice(`Practice performance saved for "${practiceTopic.name}".`);
            }}
            onClear={(topicId) => {
              clearTopicPerformance(topicId);
              setPracticeTopic(null);
              setNotice(`Practice record cleared for "${practiceTopic.name}".`);
            }}
            onCancel={() => setPracticeTopic(null)}
          />
        )}
      </Modal>

      {/* Create Study Session from Recommendation Modal */}
      <Modal
        isOpen={Boolean(sessionPrefill)}
        title="Schedule Revision Session"
        onClose={() => setSessionPrefill(null)}
      >
        {sessionPrefill && (
          <TaskForm
            subjects={subjects}
            topics={topics}
            existingTasks={tasks}
            prefillValues={sessionPrefill}
            onSubmit={handleSaveSession}
            onCancel={() => setSessionPrefill(null)}
          />
        )}
      </Modal>
    </>
  );
}
