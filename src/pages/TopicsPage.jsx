import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import TopicForm from '../components/topics/TopicForm';
import TopicList from '../components/topics/TopicList';
import TopicPerformanceModal from '../components/topics/TopicPerformanceModal';
import { useAppData } from '../context/AppDataContext';
import { evaluateTopicPerformance } from '../utils/progress';

export default function TopicsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSubject = searchParams.get('subject') || 'all';

  const {
    subjects,
    topics,
    addTopic,
    updateTopic,
    toggleTopicComplete,
    logTopicPerformance,
    clearTopicPerformance,
    deleteTopic,
  } = useAppData();

  const subjectFilter =
    requestedSubject !== 'all' && subjects.some((s) => s.id === requestedSubject)
      ? requestedSubject
      : 'all';
  const [statusFilter, setStatusFilter] = useState('all');
  const [performanceFilter, setPerformanceFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [practiceTopic, setPracticeTopic] = useState(null);
  const [topicToDelete, setTopicToDelete] = useState(null);

  const perfCounts = topics.reduce(
    (acc, topic) => {
      if (subjectFilter !== 'all' && topic.subjectId !== subjectFilter) return acc;
      const perf = evaluateTopicPerformance(topic);
      acc[perf.status] += 1;
      return acc;
    },
    { needs_revision: 0, improving: 0, strong: 0, not_evaluated: 0 }
  );

  const filteredTopics = topics
    .filter((topic) => {
      if (subjectFilter !== 'all' && topic.subjectId !== subjectFilter) {
        return false;
      }
      if (statusFilter === 'pending' && topic.isCompleted) return false;
      if (statusFilter === 'completed' && !topic.isCompleted) return false;
      if (performanceFilter !== 'all') {
        const perf = evaluateTopicPerformance(topic);
        if (perf.status !== performanceFilter) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        evaluateTopicPerformance(b).priorityRank -
        evaluateTopicPerformance(a).priorityRank
    );

  function handleSubjectFilterChange(nextValue) {
    if (nextValue === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ subject: nextValue });
    }
  }

  function handleSave(values) {
    if (editingTopic) {
      updateTopic(editingTopic.id, values);
    } else {
      addTopic(values);
    }
    setIsFormOpen(false);
    setEditingTopic(null);
  }

  function confirmDelete() {
    if (topicToDelete) {
      deleteTopic(topicToDelete.id);
      setTopicToDelete(null);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Syllabus Topics</h1>
          <p className="page-subtitle">
            Track topic completion, record practice results, and spot weak topics
          </p>
        </div>
        <div className="header-actions">
          <Link to="/topic-analysis" className="btn btn-secondary">
            Topic Analysis
          </Link>
          <Button
            disabled={subjects.length === 0}
            onClick={() => {
              setEditingTopic(null);
              setIsFormOpen(true);
            }}
          >
            + Add Topic
          </Button>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="card empty-state">
          <p>Add at least one subject before creating syllabus topics.</p>
          <Link to="/subjects" className="btn btn-primary">
            Go to Subjects
          </Link>
        </div>
      ) : (
        <>
          <div className="overview-metrics">
            <button
              type="button"
              className={`overview-metric perf-filter-card ${
                performanceFilter === 'needs_revision' ? 'active' : ''
              }`}
              onClick={() =>
                setPerformanceFilter((prev) =>
                  prev === 'needs_revision' ? 'all' : 'needs_revision'
                )
              }
            >
              <span className="overview-label">Needs Revision (&lt;50%)</span>
              <strong className="overview-value text-danger">
                {perfCounts.needs_revision}
              </strong>
            </button>
            <button
              type="button"
              className={`overview-metric perf-filter-card ${
                performanceFilter === 'improving' ? 'active' : ''
              }`}
              onClick={() =>
                setPerformanceFilter((prev) =>
                  prev === 'improving' ? 'all' : 'improving'
                )
              }
            >
              <span className="overview-label">Improving (50–79%)</span>
              <strong className="overview-value text-warning">
                {perfCounts.improving}
              </strong>
            </button>
            <button
              type="button"
              className={`overview-metric perf-filter-card ${
                performanceFilter === 'strong' ? 'active' : ''
              }`}
              onClick={() =>
                setPerformanceFilter((prev) => (prev === 'strong' ? 'all' : 'strong'))
              }
            >
              <span className="overview-label">Strong (80–100%)</span>
              <strong className="overview-value text-success">
                {perfCounts.strong}
              </strong>
            </button>
            <button
              type="button"
              className={`overview-metric perf-filter-card ${
                performanceFilter === 'not_evaluated' ? 'active' : ''
              }`}
              onClick={() =>
                setPerformanceFilter((prev) =>
                  prev === 'not_evaluated' ? 'all' : 'not_evaluated'
                )
              }
            >
              <span className="overview-label">Not Evaluated</span>
              <strong className="overview-value">{perfCounts.not_evaluated}</strong>
            </button>
          </div>

          <div className="card filter-bar">
            <select
              className="select"
              style={{ maxWidth: 240 }}
              aria-label="Filter topics by subject"
              value={subjectFilter}
              onChange={(e) => handleSubjectFilterChange(e.target.value)}
            >
              <option value="all">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>

            <div className="header-actions">
              {['all', 'pending', 'completed'].map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={statusFilter === status ? 'primary' : 'secondary'}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'all'
                    ? 'All'
                    : status === 'pending'
                    ? 'Pending'
                    : 'Completed'}
                </Button>
              ))}
              {performanceFilter !== 'all' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPerformanceFilter('all')}
                >
                  Clear Performance Filter
                </Button>
              )}
            </div>
          </div>

          <TopicList
            topics={filteredTopics}
            subjects={subjects}
            onToggleComplete={toggleTopicComplete}
            onLogPerformance={setPracticeTopic}
            onEdit={(topic) => {
              setEditingTopic(topic);
              setIsFormOpen(true);
            }}
            onDelete={setTopicToDelete}
          />
        </>
      )}

      <Modal
        isOpen={isFormOpen}
        title={editingTopic ? 'Edit Topic' : 'Add Topic'}
        onClose={() => {
          setIsFormOpen(false);
          setEditingTopic(null);
        }}
      >
        <TopicForm
          subjects={subjects}
          defaultSubjectId={subjectFilter !== 'all' ? subjectFilter : ''}
          initialValues={editingTopic}
          onSubmit={handleSave}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingTopic(null);
          }}
        />
      </Modal>

      <Modal
        isOpen={Boolean(practiceTopic)}
        title="Log Topic Practice Performance"
        onClose={() => setPracticeTopic(null)}
      >
        {practiceTopic && (
          <TopicPerformanceModal
            topic={practiceTopic}
            onSubmit={(perfPayload) => {
              logTopicPerformance(practiceTopic.id, perfPayload);
              setPracticeTopic(null);
            }}
            onClear={(topicId) => {
              clearTopicPerformance(topicId);
              setPracticeTopic(null);
            }}
            onCancel={() => setPracticeTopic(null)}
          />
        )}
      </Modal>

      <Modal
        isOpen={Boolean(topicToDelete)}
        title="Delete Topic?"
        onClose={() => setTopicToDelete(null)}
      >
        <div className="form-stack">
          <p>
            Are you sure you want to delete{' '}
            <strong>{topicToDelete?.name}</strong>? Any study sessions linked
            to this topic will also be deleted.
          </p>
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setTopicToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete Topic
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
