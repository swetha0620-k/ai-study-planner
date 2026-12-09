import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import { AppDataProvider } from './context/AppDataContext';
import DashboardPage from './pages/DashboardPage';
import PlannerPage from './pages/PlannerPage';
import ProgressPage from './pages/ProgressPage';
import SettingsPage from './pages/SettingsPage';
import SubjectsPage from './pages/SubjectsPage';
import TopicAnalysisPage from './pages/TopicAnalysisPage';
import TopicsPage from './pages/TopicsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppDataProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/topics" element={<TopicsPage />} />
            <Route path="/topic-analysis" element={<TopicAnalysisPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </AppDataProvider>
    </BrowserRouter>
  );
}
