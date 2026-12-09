import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  Plus,
  Sparkles,
} from 'lucide-react';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import ProgressBar from '../components/common/ProgressBar';
import MissedRecoverySection from '../components/planner/MissedRecoverySection';
import TaskForm from '../components/planner/TaskForm';
import TaskList from '../components/planner/TaskList';
import WeeklySchedule from '../components/planner/WeeklySchedule';
import WorkloadBalanceModal from '../components/planner/WorkloadBalanceModal';
import { useAppData } from '../context/AppDataContext';
import {
  addDays,
  formatDisplayDate,
  formatDuration,
  formatShortDate,
  formatTimeRange,
  getTodayString,
  getWeekDates,
  timeToMinutes,
} from '../utils/dates';
import {
  calculateWeekOverview,
  generateBalancedStudyPlan,
  getMissedTasks,
  getTaskStatus,
} from '../utils/progress';

export default function PlannerPage() {
  const {
    subjects,
    topics,
    tasks,
    settings,
    addTask,
    addTasksBulk,
    updateTask,
    toggleTaskComplete,
    deleteTask,
  } = useAppData();

  const todayStr = getTodayString();
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'list'
  const [weekAnchor, setWeekAnchor] = useState(todayStr);
  const [listFilter, setListFilter] = useState('week');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [plannerNotice, setPlannerNotice] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [defaultFormDate, setDefaultFormDate] = useState(todayStr);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingTaskId, setViewingTaskId] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);

  const viewingTask = viewingTaskId
    ? tasks.find((t) => t.id === viewingTaskId) || null
    : null;
  const [suggestedPlan, setSuggestedPlan] = useState(null);

  const weekDates = getWeekDates(weekAnchor);
  const weekOverview = calculateWeekOverview(tasks, weekDates, todayStr);
  const missedTasks = getMissedTasks(tasks, todayStr);

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const topicById = new Map(topics.map((t) => [t.id, t]));

  const visibleListTasks = tasks
    .filter((task) => {
      if (listFilter === 'today') return task.date === todayStr;
      if (listFilter === 'week') {
        return task.date >= weekDates[0] && task.date <= weekDates[6];
      }
      if (listFilter === 'date') return task.date === selectedDate;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });

  function openAddModal(dateStr = todayStr) {
    setEditingTask(null);
    setDefaultFormDate(dateStr);
    setIsFormOpen(true);
  }

  function openEditModal(task) {
    setViewingTaskId(null);
    setEditingTask(task);
    setIsFormOpen(true);
  }

  function handleSmartGenerate() {
    const generated = generateBalancedStudyPlan({
      subjects,
      topics,
      tasks,
      settings,
      startDate: todayStr,
      daysCount: 7,
    });
    setSuggestedPlan(generated);
  }

  function handleApplySuggestedPlan(chosenSessions) {
    if (chosenSessions.length === 0) {
      setSuggestedPlan(null);
      return;
    }
    const ok = addTasksBulk(chosenSessions);
    if (ok) {
      setPlannerNotice(
        `Applied ${chosenSessions.length} balanced study session(s) to your schedule.`
      );
      setSuggestedPlan(null);
    }
  }

  function handleRescheduleToSlot(task, nextDate, nextStartTime) {
    const ok = updateTask(task.id, {
      date: nextDate,
      startTime: nextStartTime,
      isCompleted: false,
    });
    if (ok) {
      setPlannerNotice(
        `Rescheduled session to ${formatDisplayDate(nextDate)} at ${nextStartTime}.`
      );
    }
  }

  function handleSave(values) {
    let ok = false;
    if (editingTask) {
      ok = updateTask(editingTask.id, values);
      if (ok) setPlannerNotice('Study session updated.');
    } else {
      ok = addTask(values);
      if (ok) setPlannerNotice('Study session added to your schedule.');
    }
    if (ok) {
      setIsFormOpen(false);
      setEditingTask(null);
    }
  }

  function confirmDelete() {
    if (taskToDelete) {
      const ok = deleteTask(taskToDelete.id);
      if (ok) {
        setPlannerNotice('Study session deleted.');
        if (viewingTaskId === taskToDelete.id) {
          setViewingTaskId(null);
        }
      }
      setTaskToDelete(null);
    }
  }

  const viewingSubject = viewingTask ? subjectById.get(viewingTask.subjectId) : null;
  const viewingTopic =
    viewingTask && viewingTask.topicId ? topicById.get(viewingTask.topicId) : null;
  const viewingStatus = viewingTask ? getTaskStatus(viewingTask, todayStr) : 'pending';

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Study Planner</h1>
          <p className="page-subtitle">
            Organize your weekly schedule, track sessions, and avoid time overlaps
          </p>
        </div>

        <div className="header-actions">
          <Button
            variant="secondary"
            disabled={subjects.length === 0}
            onClick={handleSmartGenerate}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Smart Balance Week</span>
          </Button>
          <Button
            disabled={subjects.length === 0}
            onClick={() => openAddModal(todayStr)}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Session</span>
          </Button>
        </div>
      </div>

      {plannerNotice && (
        <div className="alert-banner" role="status">
          <span>{plannerNotice}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPlannerNotice('')}
          >
            Dismiss
          </Button>
        </div>
      )}

      {subjects.length === 0 ? (
        <div className="card empty-state empty-state-rich">
          <div className="empty-icon-circle" aria-hidden="true">
            <CalendarPlus size={32} />
          </div>
          <h2>Create a subject before planning sessions</h2>
          <p className="empty-state-copy">
            Every study session links to an academic subject so your planner can
            track hours, color-code your week, and organize syllabus topics.
          </p>
          <ol className="next-steps-list">
            <li>Add your subjects and optional exam dates.</li>
            <li>Break each subject into syllabus topics.</li>
            <li>Schedule daily study blocks in your weekly planner.</li>
          </ol>
          <Link to="/subjects" className="btn btn-primary">
            <BookOpen size={16} aria-hidden="true" />
            <span>Create Your First Subject</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Weekly Study Overview */}
          <section className="card overview-card" aria-label="Weekly study overview">
            <div className="overview-header">
              <div>
                <h2 className="card-title">Weekly Study Overview</h2>
                <p className="page-subtitle">
                  {formatShortDate(weekDates[0])} – {formatDisplayDate(weekDates[6])}
                </p>
              </div>
              <div className="overview-progress-pill">
                <span>Completion</span>
                <strong>{weekOverview.completionPercentage}%</strong>
              </div>
            </div>

            <div className="overview-metrics">
              <div className="overview-metric">
                <span className="overview-label">Planned Sessions</span>
                <strong className="overview-value">{weekOverview.totalSessions}</strong>
              </div>
              <div className="overview-metric">
                <span className="overview-label">Completed</span>
                <strong className="overview-value text-success">
                  {weekOverview.completedSessions}
                </strong>
              </div>
              <div className="overview-metric">
                <span className="overview-label">Pending</span>
                <strong className="overview-value">
                  {weekOverview.pendingSessions}
                  {weekOverview.missedSessions > 0 && (
                    <span className="overview-subnote">
                      {' '}
                      ({weekOverview.missedSessions} missed)
                    </span>
                  )}
                </strong>
              </div>
              <div className="overview-metric">
                <span className="overview-label">Planned Study Time</span>
                <strong className="overview-value">
                  {formatDuration(weekOverview.totalPlannedMinutes)}
                </strong>
              </div>
            </div>

            <ProgressBar value={weekOverview.completionPercentage} />
          </section>

          <MissedRecoverySection
            missedTasks={missedTasks}
            allTasks={tasks}
            subjects={subjects}
            topics={topics}
            settings={settings}
            todayStr={todayStr}
            onRescheduleToSlot={handleRescheduleToSlot}
            onOpenCustomReschedule={openEditModal}
            onMarkCompleted={toggleTaskComplete}
          />

          {/* Controls: View Switcher & Week / Filter Controls */}
          <div className="card filter-bar planner-toolbar">
            <div className="header-actions">
              <Button
                size="sm"
                variant={viewMode === 'weekly' ? 'primary' : 'secondary'}
                onClick={() => setViewMode('weekly')}
              >
                <LayoutGrid size={15} aria-hidden="true" />
                <span>Weekly Schedule</span>
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'primary' : 'secondary'}
                onClick={() => setViewMode('list')}
              >
                <List size={15} aria-hidden="true" />
                <span>List View</span>
              </Button>
            </div>

            {viewMode === 'weekly' ? (
              <div className="header-actions">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setWeekAnchor(addDays(weekAnchor, -7))}
                  aria-label="Previous week"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>Prev</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setWeekAnchor(todayStr)}
                >
                  This Week
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setWeekAnchor(addDays(weekAnchor, 7))}
                  aria-label="Next week"
                >
                  <span>Next</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <div className="header-actions">
                {[
                  { key: 'today', label: 'Today' },
                  { key: 'week', label: 'This Week' },
                  { key: 'all', label: 'All Sessions' },
                  { key: 'date', label: 'Pick Date' },
                ].map((tab) => (
                  <Button
                    key={tab.key}
                    size="sm"
                    variant={listFilter === tab.key ? 'primary' : 'secondary'}
                    onClick={() => setListFilter(tab.key)}
                  >
                    {tab.label}
                  </Button>
                ))}
                {listFilter === 'date' && (
                  <input
                    type="date"
                    className="input"
                    style={{ maxWidth: 165 }}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                )}
              </div>
            )}
          </div>

          {tasks.length === 0 ? (
            <div className="card empty-state empty-state-rich">
              <div className="empty-icon-circle" aria-hidden="true">
                <CalendarDays size={32} />
              </div>
              <h2>No study sessions scheduled yet</h2>
              <p className="empty-state-copy">
                Create your first study session to block time on your weekly
                calendar, or click Auto-Plan Week to generate suggestions.
              </p>
              <Button onClick={() => openAddModal(todayStr)}>
                <Plus size={16} aria-hidden="true" />
                <span>Create First Study Session</span>
              </Button>
            </div>
          ) : viewMode === 'weekly' ? (
            <WeeklySchedule
              weekDates={weekDates}
              tasks={tasks}
              subjects={subjects}
              topics={topics}
              hoursByWeekday={settings.hoursByWeekday}
              onToggleComplete={toggleTaskComplete}
              onViewDetails={(task) => setViewingTaskId(task.id)}
              onEdit={openEditModal}
              onDelete={setTaskToDelete}
              onAddForDate={openAddModal}
            />
          ) : (
            <TaskList
              tasks={visibleListTasks}
              subjects={subjects}
              topics={topics}
              onToggleComplete={toggleTaskComplete}
              onViewDetails={(task) => setViewingTaskId(task.id)}
              onEdit={openEditModal}
              onDelete={setTaskToDelete}
            />
          )}
        </>
      )}

      {/* Add / Edit Session Modal */}
      <Modal
        isOpen={isFormOpen}
        title={editingTask ? 'Edit Study Session' : 'Add Study Session'}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTask(null);
        }}
      >
        <TaskForm
          subjects={subjects}
          topics={topics}
          existingTasks={tasks}
          defaultDate={defaultFormDate}
          initialValues={editingTask}
          onSubmit={handleSave}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingTask(null);
          }}
        />
      </Modal>

      {/* Session Details Modal */}
      <Modal
        isOpen={Boolean(viewingTask)}
        title="Session Details"
        onClose={() => setViewingTaskId(null)}
      >
        {viewingTask && (
          <div className="form-stack">
            <div className="detail-header">
              <div className="detail-subject-pill">
                <span
                  className="color-dot"
                  style={{ backgroundColor: viewingSubject?.color || 'var(--primary)' }}
                  aria-hidden="true"
                />
                <strong>{viewingSubject?.name || 'Subject'}</strong>
              </div>
              <span
                className={`badge ${
                  viewingStatus === 'completed'
                    ? 'badge-success'
                    : viewingStatus === 'missed'
                    ? 'badge-danger'
                    : ''
                }`}
              >
                {viewingStatus === 'completed' && <CheckCircle2 size={12} />}
                {viewingStatus === 'missed' && <AlertCircle size={12} />}
                {viewingStatus === 'pending' && <Clock size={12} />}
                <span>
                  {viewingStatus === 'completed'
                    ? 'Completed'
                    : viewingStatus === 'missed'
                    ? 'Missed'
                    : 'Pending'}
                </span>
              </span>
            </div>

            <div>
              <div className="field-label">Topic</div>
              <p className="detail-value">
                {viewingTopic ? viewingTopic.name : 'General Subject Revision'}
              </p>
            </div>

            <div className="form-row form-row-2">
              <div>
                <div className="field-label">Date</div>
                <p className="detail-value">{formatDisplayDate(viewingTask.date)}</p>
              </div>
              <div>
                <div className="field-label">Time &amp; Duration</div>
                <p className="detail-value">
                  {formatTimeRange(viewingTask.startTime, viewingTask.durationMinutes)} (
                  {formatDuration(viewingTask.durationMinutes)})
                </p>
              </div>
            </div>

            <div>
              <div className="field-label">Description</div>
              <p className="detail-value">
                {viewingTask.description || 'No description added for this session.'}
              </p>
            </div>

            <div className="form-actions">
              <Button
                variant="secondary"
                onClick={() => toggleTaskComplete(viewingTask.id)}
              >
                {viewingTask.isCompleted ? 'Mark Pending' : 'Mark Completed'}
              </Button>
              <Button variant="secondary" onClick={() => openEditModal(viewingTask)}>
                Edit
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setTaskToDelete(viewingTask);
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Review Balanced Workload Plan Modal */}
      <Modal
        isOpen={suggestedPlan !== null}
        title="Review Suggested Study Plan"
        onClose={() => setSuggestedPlan(null)}
      >
        {suggestedPlan !== null && (
          <WorkloadBalanceModal
            suggestions={suggestedPlan}
            subjects={subjects}
            topics={topics}
            onApply={handleApplySuggestedPlan}
            onCancel={() => setSuggestedPlan(null)}
          />
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(taskToDelete)}
        title="Delete Study Session?"
        onClose={() => setTaskToDelete(null)}
      >
        <div className="form-stack">
          <p>Are you sure you want to remove this scheduled study session?</p>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setTaskToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete Session
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
