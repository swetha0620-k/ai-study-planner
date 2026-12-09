import { useState } from 'react';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import SubjectCard from '../components/subjects/SubjectCard';
import SubjectForm from '../components/subjects/SubjectForm';
import { useAppData } from '../context/AppDataContext';
import { calculateSubjectProgress } from '../utils/progress';

export default function SubjectsPage() {
  const {
    subjects,
    topics,
    addSubject,
    updateSubject,
    deleteSubject,
  } = useAppData();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectToDelete, setSubjectToDelete] = useState(null);

  function openAddModal() {
    setEditingSubject(null);
    setIsFormOpen(true);
  }

  function openEditModal(subject) {
    setEditingSubject(subject);
    setIsFormOpen(true);
  }

  function handleSave(values) {
    if (editingSubject) {
      updateSubject(editingSubject.id, values);
    } else {
      addSubject(values);
    }
    setIsFormOpen(false);
    setEditingSubject(null);
  }

  function confirmDelete() {
    if (subjectToDelete) {
      deleteSubject(subjectToDelete.id);
      setSubjectToDelete(null);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="page-subtitle">
            Organize your courses, color tags, and upcoming exam dates
          </p>
        </div>
        <Button onClick={openAddModal}>+ Add Subject</Button>
      </div>

      {subjects.length === 0 ? (
        <div className="card empty-state">
          <p>No subjects added yet. Add your first course to get started.</p>
          <Button onClick={openAddModal}>+ Add Subject</Button>
        </div>
      ) : (
        <div className="cards-grid">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              progress={calculateSubjectProgress(subject.id, topics)}
              onEdit={openEditModal}
              onDelete={setSubjectToDelete}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={isFormOpen}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
        onClose={() => {
          setIsFormOpen(false);
          setEditingSubject(null);
        }}
      >
        <SubjectForm
          initialValues={editingSubject}
          onSubmit={handleSave}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingSubject(null);
          }}
        />
      </Modal>

      <Modal
        isOpen={Boolean(subjectToDelete)}
        title="Delete Subject?"
        onClose={() => setSubjectToDelete(null)}
      >
        <div className="form-stack">
          <p>
            Are you sure you want to delete{' '}
            <strong>{subjectToDelete?.name}</strong>? This will also delete all
            topics and scheduled tasks belonging to this subject.
          </p>
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => setSubjectToDelete(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete Subject
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
