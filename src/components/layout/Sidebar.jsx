import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Settings,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/topics', label: 'Topics', icon: ListChecks },
  { to: '/topic-analysis', label: 'Topic Analysis', icon: Target },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { settings, subjects, topics } = useAppData();

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="brand-icon" aria-hidden="true">
          <GraduationCap size={20} />
        </div>
        <div>
          <div className="brand-title">Study Planner</div>
          <div className="brand-subtitle">Progress Tracker</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <strong>{settings.studentName ? `Hi, ${settings.studentName}` : 'Student Mode'}</strong>
        <span>
          {subjects.length} subjects · {topics.length} topics
        </span>
      </div>
    </aside>
  );
}
