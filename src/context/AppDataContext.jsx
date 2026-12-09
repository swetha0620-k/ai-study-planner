import { createContext, useContext, useEffect, useState } from 'react';
import { createSampleData } from '../data/sampleData';
import { DEFAULT_DATA, storageService } from '../services/storage';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const [data, setData] = useState(DEFAULT_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const loaded = storageService.loadAll();
      setData(loaded);
    } catch {
      setError('Could not load saved study data. Using empty defaults.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  function runStorageAction(actionFn) {
    try {
      setError('');
      const updated = actionFn();
      setData(updated);
      return true;
    } catch {
      setError('Could not save changes to browser storage.');
      return false;
    }
  }

  const addSubject = (subjectInput) =>
    runStorageAction(() => storageService.createSubject(subjectInput));

  const updateSubject = (subjectId, updates) =>
    runStorageAction(() => storageService.updateSubject(subjectId, updates));

  const deleteSubject = (subjectId) =>
    runStorageAction(() => storageService.deleteSubject(subjectId));

  const addTopic = (topicInput) =>
    runStorageAction(() => storageService.createTopic(topicInput));

  const updateTopic = (topicId, updates) =>
    runStorageAction(() => storageService.updateTopic(topicId, updates));

  const toggleTopicComplete = (topicId) => {
    const existing = data.topics.find((t) => t.id === topicId);
    if (!existing) return false;
    return updateTopic(topicId, { isCompleted: !existing.isCompleted });
  };

  const deleteTopic = (topicId) =>
    runStorageAction(() => storageService.deleteTopic(topicId));

  const logTopicPerformance = (topicId, performanceInput) =>
    runStorageAction(() =>
      storageService.logTopicPerformance(topicId, performanceInput)
    );

  const clearTopicPerformance = (topicId) =>
    runStorageAction(() => storageService.clearTopicPerformance(topicId));

  const addTask = (taskInput) =>
    runStorageAction(() => storageService.createTask(taskInput));

  const addTasksBulk = (taskInputs) =>
    runStorageAction(() => storageService.createTasksBulk(taskInputs));

  const updateTask = (taskId, updates) =>
    runStorageAction(() => storageService.updateTask(taskId, updates));

  // Completing a task never completes its topic (per app rules)
  const toggleTaskComplete = (taskId) => {
    const existing = data.tasks.find((t) => t.id === taskId);
    if (!existing) return false;
    return updateTask(taskId, { isCompleted: !existing.isCompleted });
  };

  const deleteTask = (taskId) =>
    runStorageAction(() => storageService.deleteTask(taskId));

  const updateSettings = (settingsUpdates) =>
    runStorageAction(() => storageService.updateSettings(settingsUpdates));

  const loadSampleData = () =>
    runStorageAction(() => storageService.replaceAll(createSampleData()));

  const clearAllData = () =>
    runStorageAction(() => storageService.clearAll());

  const value = {
    subjects: data.subjects,
    topics: data.topics,
    tasks: data.tasks,
    settings: data.settings,
    isLoading,
    error,
    clearError: () => setError(''),
    addSubject,
    updateSubject,
    deleteSubject,
    addTopic,
    updateTopic,
    toggleTopicComplete,
    logTopicPerformance,
    clearTopicPerformance,
    deleteTopic,
    addTask,
    addTasksBulk,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    updateSettings,
    loadSampleData,
    clearAllData,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
