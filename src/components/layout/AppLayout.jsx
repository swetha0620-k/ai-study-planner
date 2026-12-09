import { useAppData } from '../../context/AppDataContext';
import Button from '../common/Button';
import BottomNav from './BottomNav';
import Sidebar from './Sidebar';

export default function AppLayout({ children }) {
  const { isLoading, error, clearError } = useAppData();

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <div className="main-container">
          {error && (
            <div className="alert-banner error" role="alert">
              <span>{error}</span>
              <Button variant="ghost" size="sm" onClick={clearError}>
                Dismiss
              </Button>
            </div>
          )}
          {isLoading ? (
            <div className="card">Loading your study planner...</div>
          ) : (
            children
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
