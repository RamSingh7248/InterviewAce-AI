import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronRight, Menu, Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import DashboardSidebar from './DashboardSidebar';
import UserMenu from './UserMenu';
import { DASHBOARD_NAV_ITEMS } from '../utils/dashboardNavigation';

/**
 * Shared authenticated workspace header, sidebar, mobile drawer, and section search shell.
 */
export default function WorkspaceShell({
  children,
  mainClassName = 'prephub-main',
  searchInputId = 'workspace-nav-search'
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const searchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return DASHBOARD_NAV_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [globalSearch]);

  const isDark = resolvedTheme === 'dark';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-page)',
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <header
        className="dashboard-header"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '0 24px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100
        }}
      >
        <div className="dashboard-header-brand" style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          <Link
            to="/dashboard"
            className="dashboard-brand-link"
            style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <Sparkles size={17} />
            </div>
            <span
              className="dashboard-brand-label"
              style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}
            >
              InterviewAce AI
            </span>
          </Link>
        </div>

        <div className="dashboard-global-search" ref={searchContainerRef}>
          <button
            type="button"
            className="dashboard-search-trigger"
            aria-label="Focus section search"
            onClick={() => {
              setSearchFocused(true);
              document.getElementById(searchInputId)?.focus();
            }}
          >
            <Search size={17} aria-hidden="true" />
          </button>
          <input
            id={searchInputId}
            name="workspaceNavSearch"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchMatches[0]) {
                navigate(searchMatches[0].to);
                setGlobalSearch('');
                setSearchFocused(false);
              }
              if (e.key === 'Escape') {
                setGlobalSearch('');
                setSearchFocused(false);
              }
            }}
            placeholder="Search sections"
            aria-label="Search InterviewAce sections"
          />
          {globalSearch && searchFocused && (
            <div className="dashboard-search-results" role="listbox" aria-label="Matching sections">
              {searchMatches.length ? (
                searchMatches.map((item) => (
                  <button
                    type="button"
                    key={item.feature}
                    role="option"
                    aria-selected="false"
                    onClick={() => {
                      navigate(item.to);
                      setGlobalSearch('');
                      setSearchFocused(false);
                    }}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={14} />
                  </button>
                ))
              ) : (
                <p>No matching sections.</p>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            className="dashboard-header-icon-button"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <UserMenu />
          <button
            type="button"
            className="mobile-menu-btn"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              padding: '6px'
            }}
            aria-label="Toggle Navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="dashboard-mobile-nav"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '12px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const isActive =
              item.to === '/dsa'
                ? location.pathname.startsWith('/dsa')
                : item.to === '/sql'
                ? location.pathname.startsWith('/sql')
                : item.to.startsWith('/aptitude/')
                ? location.pathname === item.to
                : item.to === '/community'
                ? location.pathname.startsWith('/community')
                : item.to === '/prep-hub'
                ? location.pathname.startsWith('/prep-hub')
                : item.to.startsWith('/my-space/')
                ? location.pathname === item.to
                : item.to === '/ide'
                ? location.pathname === '/ide'
                : item.to === '/blogs'
                ? location.pathname.startsWith('/blogs')
                : item.to === '/gamification'
                ? location.pathname === '/gamification'
                : item.to === '/settings'
                ? location.pathname === '/settings'
                : item.to === '/help-support'
                ? location.pathname === '/help-support'
                : location.pathname === item.to;
            return (
              <Link
                key={item.feature}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`dashboard-mobile-nav-link${isActive ? ' is-active' : ''}`}
              >
                <span>{item.label}</span>
                <ChevronRight size={14} />
              </Link>
            );
          })}
        </nav>
      )}

      <div className="dashboard-shell">
        <DashboardSidebar />
        <main className={mainClassName}>{children}</main>
      </div>
    </div>
  );
}
