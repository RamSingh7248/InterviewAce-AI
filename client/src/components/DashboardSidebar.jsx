import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity, BookOpen, CalendarDays, Code2, Database, FileText, GraduationCap,
  HelpCircle, LayoutDashboard, ListChecks, MessageSquare, NotebookPen, Settings,
  Sparkles, Trophy, UserRound, Users, Brain, Compass
} from 'lucide-react';
import { DASHBOARD_NAV_ITEMS } from '../utils/dashboardNavigation';

const ICONS = {
  dashboard: LayoutDashboard,
  'prep-hub': BookOpen,
  'dsa-practice': Code2,
  'sql-practice': Database,
  'quantitative-aptitude': Activity,
  'logical-reasoning': Brain,
  'verbal-ability': FileText,
  'study-planner': CalendarDays,
  community: Users,
  blogs: GraduationCap,
  gamification: Trophy,
  'online-ide': Code2,
  'my-notes': NotebookPen,
  'saved-lists': ListChecks,
  codespace: Code2,
  'interview-experiences': MessageSquare,
  profile: UserRound,
  settings: Settings,
  'help-support': HelpCircle
};

const DashboardSidebar = ({ onNavigate }) => {
  const groups = [...new Set(DASHBOARD_NAV_ITEMS.map((item) => item.group))];

  return (
    <aside className="dashboard-sidebar" aria-label="Main navigation">
      <div className="dashboard-sidebar-heading">
        <span className="dashboard-sidebar-mark"><Sparkles size={15} /></span>
        <span>Workspace</span>
      </div>
      {groups.map((group) => (
        <div className="dashboard-sidebar-group" key={group}>
          <h2>{group}</h2>
          <nav>
            {DASHBOARD_NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = ICONS[item.feature] || Compass;
              return (
                <NavLink
                  key={item.feature}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) => `dashboard-sidebar-link${isActive ? ' is-active' : ''}`}
                  end={item.to === '/dashboard'}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      ))}
    </aside>
  );
};

export default DashboardSidebar;
