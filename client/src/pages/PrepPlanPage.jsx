import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import StudyCalendar from '../components/planner/StudyCalendar';
import { formatSeconds } from '../utils/aptitudeFormat';
import '../styles/dsa.css';
import '../styles/aptitude.css';
import '../styles/planner.css';

const TASK_TYPE_CONFIG = {
  diagnostic: { label: 'Diagnostic', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
  study: { label: 'Concept Study', color: '#818cf8', bg: 'rgba(129, 140, 248, 0.14)' },
  practice_mock: { label: 'Practice Mock', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' },
  coding: { label: 'Coding Practice', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)' },
  revision: { label: 'Spaced Revision', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.14)' },
  aptitude: { label: 'Aptitude Set', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.14)' }
};

const WEEKDAY_LABELS = [
  { day: 0, short: 'Sun' },
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' }
];

const formatHoursMins = (mins) => {
  const safe = Math.max(0, Math.round(mins || 0));
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

const formatDateShort = (val) => {
  const d = new Date(val);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
};

export default function PrepPlanPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState({ topics: [], goals: [], schedules: {} });
  const [planData, setPlanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('daily');
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [selectedStudyNotes, setSelectedStudyNotes] = useState(null);
  const [replanning, setReplanning] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState('');
  const [reschedulingMissed, setReschedulingMissed] = useState(false);

  // Per-task live study stopwatch
  const [runningTaskId, setRunningTaskId] = useState('');
  const [runningSeconds, setRunningSeconds] = useState(0);
  const timerRef = useRef(null);

  // Custom task form state
  const [showAddTask, setShowAddTask] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customType, setCustomType] = useState('study');
  const [customMinutes, setCustomMinutes] = useState(30);
  const [addingTask, setAddingTask] = useState(false);

  // Plan intake wizard state
  const [isCreating, setIsCreating] = useState(false);
  const [goal, setGoal] = useState('Product Company (SDE / FAANG)');
  const [targetRole, setTargetRole] = useState('Software Development Engineer (SDE-1)');
  const [level, setLevel] = useState('fresher');
  const [durationDays, setDurationDays] = useState(14);
  const [targetDate, setTargetDate] = useState('');
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [selectedTopics, setSelectedTopics] = useState(['dsa', 'sql', 'system-design']);
  const [preferredSchedule, setPreferredSchedule] = useState('daily');
  const [customStudyDays, setCustomStudyDays] = useState([1, 2, 3, 4, 5]);
  const [preferredSlot, setPreferredSlot] = useState('evening');

  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [catRes, curRes] = await Promise.all([
        api.get('/prep-plan/catalog'),
        api.get('/prep-plan/current')
      ]);

      if (catRes.data?.status === 'success') {
        setCatalog(catRes.data.data);
      }
      if (curRes.data?.status === 'success' && curRes.data.data?.plan) {
        setPlanData(curRes.data.data);
        setActiveDayIndex(Math.max(0, (curRes.data.data.currentDayNumber || 1) - 1));
        setIsCreating(false);
      } else {
        setPlanData(null);
        setIsCreating(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load study planner.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (!runningTaskId) {
      if (timerRef.current) clearInterval(timerRef.current);
      return undefined;
    }
    timerRef.current = setInterval(() => {
      setRunningSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [runningTaskId]);

  const handleToggleTopic = (topicId) => {
    setSelectedTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const handleToggleCustomDay = (dayIdx) => {
    setCustomStudyDays((prev) => {
      if (prev.includes(dayIdx)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev;
      }
      return [...prev, dayIdx].sort();
    });
  };

  const handleGeneratePlan = async (e) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      setError('');
      const payload = {
        goal,
        targetRole,
        level,
        durationDays,
        dailyMinutes: Number(dailyMinutes),
        selectedTopics,
        preferredSchedule,
        studyDays: preferredSchedule === 'custom' ? customStudyDays : null,
        preferredSlot,
        ...(targetDate ? { targetDate } : {})
      };
      const res = await api.post('/prep-plan/generate', payload);
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        setActiveDayIndex(Math.max(0, (res.data.data.currentDayNumber || 1) - 1));
        setIsCreating(false);
        setActiveTab('daily');
        showToast('Personalized study plan generated and saved.', 'success');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to generate study plan.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      const res = await api.put(`/prep-plan/tasks/${taskId}/toggle`);
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update task.', 'error');
    } finally {
      setBusyTaskId('');
    }
  };

  const handleLogTime = async (taskId, addMinutes) => {
    setBusyTaskId(taskId);
    try {
      const res = await api.patch(`/prep-plan/tasks/${taskId}/time`, { addMinutes });
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        showToast(`Logged +${addMinutes} min of study time.`, 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not log time.', 'error');
    } finally {
      setBusyTaskId('');
    }
  };

  const handleStopAndSaveTimer = async (taskId) => {
    const mins = Math.max(1, Math.round(runningSeconds / 60));
    setRunningTaskId('');
    setRunningSeconds(0);
    await handleLogTime(taskId, mins);
  };

  const handleRescheduleTask = async (taskId, targetDayNumber) => {
    setBusyTaskId(taskId);
    try {
      const res = await api.patch(`/prep-plan/tasks/${taskId}/reschedule`, {
        targetDayNumber: Number(targetDayNumber)
      });
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        showToast(`Task moved to Day ${targetDayNumber}.`, 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not reschedule task.', 'error');
    } finally {
      setBusyTaskId('');
    }
  };

  const handleRescheduleAllMissed = async () => {
    setReschedulingMissed(true);
    try {
      const res = await api.post('/prep-plan/reschedule-missed');
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        showToast(`Rescheduled ${res.data.data.movedCount || 0} missed task(s) into upcoming days.`, 'success');
        setActiveTab('daily');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not reschedule missed tasks.', 'error');
    } finally {
      setReschedulingMissed(false);
    }
  };

  const handleAddCustomTask = async (e) => {
    e.preventDefault();
    if (!customTitle.trim() || !activeDay) return;
    setAddingTask(true);
    try {
      const res = await api.post('/prep-plan/tasks', {
        dayNumber: activeDay.dayNumber,
        title: customTitle.trim(),
        type: customType,
        category: customType === 'coding' ? 'DSA' : customType === 'aptitude' ? 'Aptitude' : 'General',
        estimatedMinutes: Number(customMinutes) || 30
      });
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        setCustomTitle('');
        setCustomMinutes(30);
        setShowAddTask(false);
        showToast('Custom task added to your plan.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add task.', 'error');
    } finally {
      setAddingTask(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      const res = await api.delete(`/prep-plan/tasks/${taskId}`);
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        showToast('Task removed from plan.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete task.', 'error');
    } finally {
      setBusyTaskId('');
    }
  };

  const handleReplan = async () => {
    if (replanning) return;
    setReplanning(true);
    try {
      const res = await api.post('/prep-plan/replan');
      if (res.data?.status === 'success') {
        setPlanData(res.data.data);
        showToast('Remaining days re-planned around your latest skill gaps.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to adjust schedule.', 'error');
    } finally {
      setReplanning(false);
    }
  };

  const minDateStr = (() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 2);
    return d.toISOString().slice(0, 10);
  })();
  const maxDateStr = (() => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 89);
    return d.toISOString().slice(0, 10);
  })();

  const plan = planData?.plan;
  const days = plan?.days || [];
  const activeDay = days[activeDayIndex] || days[0];
  const summary = planData?.summary;
  const missedTasks = planData?.missedTasks || [];
  const weeklySprints = planData?.weeklySprints || [];

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="planner-nav-search">
      <div className="dsa-container">
        {loading && (
          <div className="dsa-section-card" style={{ alignItems: 'center', padding: '64px 20px' }}>
            <Loader2 size={30} className="animate-spin" style={{ color: 'var(--primary)' }} />
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Calibrating your personalized study schedule...
            </span>
          </div>
        )}

        {error && (
          <div className="dsa-runner-notice" role="alert" style={{ margin: 0 }}>
            <AlertCircle size={17} style={{ color: '#ef4444', flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* === INTAKE / GENERATOR WIZARD === */}
        {!loading && (isCreating || !plan) && (
          <section className="planner-form-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '22px', flexWrap: 'wrap' }}>
              <div>
                <span className="dsa-eyebrow">
                  <Sparkles size={14} /> Intelligent Study Planner
                </span>
                <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Build Your Personalized Study Plan
                </h1>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Tell us your goal, target date, daily hours, focus topics, and schedule. We generate daily tasks, weekly sprints, and a live calendar synced to MongoDB.
                </p>
              </div>
              {plan && (
                <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setIsCreating(false)}>
                  Cancel
                </Button>
              )}
            </div>

            <form onSubmit={handleGeneratePlan} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="planner-form-grid">
                <div className="planner-field">
                  <label htmlFor="planner-goal">Preparation Goal</label>
                  <select
                    id="planner-goal"
                    name="goal"
                    className="planner-select"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                  >
                    {(catalog.goals?.length ? catalog.goals : ['Product Company (SDE / FAANG)', 'Campus Placement Preparation']).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div className="planner-field">
                  <label htmlFor="planner-role">Target Role</label>
                  <select
                    id="planner-role"
                    name="targetRole"
                    className="planner-select"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  >
                    <option value="Software Development Engineer (SDE-1)">Software Development Engineer (SDE-1)</option>
                    <option value="Software Development Engineer (SDE-2)">Software Development Engineer (SDE-2)</option>
                    <option value="Backend Developer">Backend Developer</option>
                    <option value="Frontend Developer">Frontend Developer</option>
                    <option value="Full Stack Developer">Full Stack Developer</option>
                    <option value="Data Engineer">Data Engineer</option>
                    <option value="DevOps Engineer">DevOps Engineer</option>
                    <option value="AI Engineer">AI Engineer / GenAI Developer</option>
                  </select>
                </div>
              </div>

              <div className="planner-field">
                <label>Current Skill Level</label>
                <div className="planner-pill-row">
                  {[
                    { id: 'fresher', label: 'Beginner / Fresher' },
                    { id: 'mid', label: 'Intermediate (1–4 yrs)' },
                    { id: 'senior', label: 'Advanced / Senior (5+ yrs)' }
                  ].map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        aria-pressed={level === item.id}
                        className={`planner-select-chip ${level === item.id ? 'is-active' : ''}`}
                        onClick={() => setLevel(item.id)}
                      >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="planner-form-grid">
                <div className="planner-field">
                  <label htmlFor="planner-target-date">Target Interview Date (optional)</label>
                  <input
                    id="planner-target-date"
                    name="targetDate"
                    type="date"
                    min={minDateStr}
                    max={maxDateStr}
                    className="planner-input"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                  {!targetDate && (
                    <div className="planner-pill-row" style={{ marginTop: '6px' }}>
                      {[7, 14, 30].map((d) => (
                        <button
                          type="button"
                          key={d}
                          className={`planner-select-chip ${durationDays === d ? 'is-active' : ''}`}
                          onClick={() => setDurationDays(d)}
                        >
                          {d} Days
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="planner-field">
                  <label htmlFor="planner-daily-mins">Daily Available Study Hours ({formatHoursMins(dailyMinutes)}/day)</label>
                  <input
                    id="planner-daily-mins"
                    name="dailyMinutes"
                    type="range"
                    min={30}
                    max={360}
                    step={15}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                  <div className="planner-pill-row" style={{ marginTop: '6px' }}>
                    {[60, 90, 120, 180, 240].map((mins) => (
                      <button
                        type="button"
                        key={mins}
                        className={`planner-select-chip ${dailyMinutes === mins ? 'is-active' : ''}`}
                        onClick={() => setDailyMinutes(mins)}
                      >
                        {formatHoursMins(mins)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="planner-field">
                <label>Topics to Study</label>
                <div className="planner-pill-row">
                  {(catalog.topics || []).map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      aria-pressed={selectedTopics.includes(t.id)}
                      className={`planner-select-chip ${selectedTopics.includes(t.id) ? 'is-active' : ''}`}
                      onClick={() => handleToggleTopic(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="planner-form-grid">
                <div className="planner-field">
                  <label htmlFor="planner-schedule">Preferred Weekly Schedule</label>
                  <select
                    id="planner-schedule"
                    name="preferredSchedule"
                    className="planner-select"
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                  >
                    <option value="daily">Every Day (7 days/week)</option>
                    <option value="weekdays">Weekdays Focus (Mon–Fri)</option>
                    <option value="weekends">Weekend Intensive (Sat–Sun)</option>
                    <option value="custom">Custom Study Days</option>
                  </select>
                  {preferredSchedule === 'custom' && (
                    <div className="planner-pill-row" style={{ marginTop: '6px' }}>
                      {WEEKDAY_LABELS.map((wd) => (
                        <button
                          type="button"
                          key={wd.day}
                          className={`planner-select-chip ${customStudyDays.includes(wd.day) ? 'is-active' : ''}`}
                          onClick={() => handleToggleCustomDay(wd.day)}
                        >
                          {wd.short}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="planner-field">
                  <label htmlFor="planner-slot">Preferred Study Time Slot</label>
                  <select
                    id="planner-slot"
                    name="preferredSlot"
                    className="planner-select"
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                  >
                    <option value="morning">Morning (6 AM – 11 AM)</option>
                    <option value="afternoon">Afternoon (12 PM – 5 PM)</option>
                    <option value="evening">Evening (5 PM – 9 PM)</option>
                    <option value="night">Night (9 PM – 12 AM)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <Button type="submit" variant="primary" fullWidth={false}>
                  Generate My Study Plan <ArrowRight size={15} />
                </Button>
              </div>
            </form>
          </section>
        )}

        {/* === ACTIVE STUDY PLANNER DASHBOARD === */}
        {!loading && !isCreating && plan && (
          <>
            <section className="dsa-hero">
              <div className="dsa-hero-copy">
                <span className="dsa-eyebrow">
                  <CalendarIcon size={14} /> {plan.durationDays}-Day Personalized Plan
                </span>
                <h1>{plan.targetRole}</h1>
                <p>
                  {plan.goal || 'Interview Preparation'} • {formatHoursMins(plan.dailyMinutes)}/day •{' '}
                  {plan.preferredSchedule} ({plan.preferredSlot})
                  {plan.targetDate ? ` • Target: ${formatDateShort(plan.targetDate)}` : ''}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
                  <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setIsCreating(true)}>
                    <Sparkles size={14} /> Customize New Plan
                  </Button>
                  <Button variant="outline" size="sm" fullWidth={false} onClick={handleReplan} disabled={replanning}>
                    <RefreshCw size={13} className={replanning ? 'animate-spin' : ''} />
                    {replanning ? 'Re-planning...' : 'Re-plan Remaining'}
                  </Button>
                </div>
              </div>

              <div className="dsa-hero-stats">
                <div className="dsa-stats-head">
                  <strong>{plan.progressPercentage || 0}% Complete</strong>
                  <span>
                    {summary?.completedTasks || 0} / {summary?.totalTasks || 0} Tasks
                  </span>
                </div>
                <div className="dsa-progress-track">
                  <div className="dsa-progress-fill" style={{ width: `${plan.progressPercentage || 0}%` }} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#f97316', fontWeight: 700 }}>
                    <Flame size={15} /> {planData.streakCount || 0}-Day Streak
                  </span>
                  <span>Day {planData.currentDayNumber || 1} of {plan.durationDays}</span>
                </div>
              </div>
            </section>

            {/* KPI Strip */}
            {summary && (
              <section className="apt-metrics-grid" aria-label="Study planner summary">
                <div className="apt-metric-card">
                  <small>Tasks Completed</small>
                  <strong>{summary.completedTasks}/{summary.totalTasks}</strong>
                  <span>{summary.remainingTasks} remaining</span>
                </div>
                <div className="apt-metric-card">
                  <small>Time Logged</small>
                  <strong>{formatHoursMins(summary.totalLoggedMinutes)}</strong>
                  <span>of {formatHoursMins(summary.totalPlannedMinutes)} planned</span>
                </div>
                <div className="apt-metric-card">
                  <small>Weekly Sprints</small>
                  <strong>{weeklySprints.length}</strong>
                  <span>7-day focused milestones</span>
                </div>
                <div className="apt-metric-card">
                  <small>Missed Tasks</small>
                  <strong style={{ color: summary.missedCount > 0 ? '#f59e0b' : '#10b981' }}>
                    {summary.missedCount}
                  </strong>
                  <span>{summary.missedCount > 0 ? 'Ready to reschedule' : 'All caught up'}</span>
                </div>
              </section>
            )}

            {/* Planner View Tabs */}
            <div className="planner-tabs" role="tablist" aria-label="Planner views">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'daily'}
                className={`planner-tab-btn ${activeTab === 'daily' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('daily')}
              >
                <CheckCircle2 size={15} /> Daily Plan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sprints'}
                className={`planner-tab-btn ${activeTab === 'sprints' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('sprints')}
              >
                <Layers size={15} /> Weekly Sprints
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'calendar'}
                className={`planner-tab-btn ${activeTab === 'calendar' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('calendar')}
              >
                <CalendarDays size={15} /> Calendar View
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'missed'}
                className={`planner-tab-btn ${activeTab === 'missed' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('missed')}
              >
                <AlertTriangle size={15} /> Missed Tasks
                {missedTasks.length > 0 && <span className="planner-badge-warn">{missedTasks.length}</span>}
              </button>
            </div>

            {/* === TAB 1: DAILY PLAN === */}
            {activeTab === 'daily' && (
              <>
                <div className="planner-day-ribbon" aria-label="Plan days">
                  {days.map((day, idx) => {
                    const done = day.tasks.filter((t) => t.isCompleted).length;
                    const allDone = day.tasks.length > 0 && done === day.tasks.length;
                    const isMissed =
                      new Date(day.date).toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10) &&
                      done < day.tasks.length;
                    return (
                      <button
                        key={day.dayNumber}
                        type="button"
                        className={`planner-day-pill ${idx === activeDayIndex ? 'is-active' : ''} ${allDone ? 'is-done' : ''} ${isMissed ? 'is-missed' : ''}`}
                        onClick={() => setActiveDayIndex(idx)}
                      >
                        <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>Day {day.dayNumber}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{formatDateShort(day.date)}</div>
                        <div style={{ fontSize: '0.7rem', marginTop: '2px', fontWeight: 700, color: allDone ? '#10b981' : isMissed ? '#d97706' : 'var(--text-secondary)' }}>
                          {done}/{day.tasks.length} done
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeDay && (
                  <section className="dsa-section-card" style={{ gap: '16px' }}>
                    <div className="dsa-section-header">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                          Day {activeDay.dayNumber} • {formatDateShort(activeDay.date)}
                          {activeDay.isLightDay ? ' • Recovery Day' : ''}
                        </span>
                        <h2 style={{ fontSize: '1.15rem', margin: 0, display: 'block' }}>{activeDay.theme}</h2>
                      </div>
                      <div className="planner-inline-group">
                        <span className="dsa-mini-tag">
                          <Clock size={12} style={{ marginRight: '4px' }} />
                          Planned: {formatHoursMins(activeDay.tasks.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0))}
                        </span>
                        <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setShowAddTask((v) => !v)}>
                          <Plus size={14} /> Add Task
                        </Button>
                      </div>
                    </div>

                    {showAddTask && (
                      <form className="planner-custom-form" onSubmit={handleAddCustomTask}>
                        <input
                          id="custom-task-title"
                          name="customTaskTitle"
                          type="text"
                          className="planner-input"
                          placeholder="Add a custom study task..."
                          aria-label="Custom task title"
                          value={customTitle}
                          onChange={(e) => setCustomTitle(e.target.value)}
                          required
                        />
                        <select
                          id="custom-task-type"
                          name="customTaskType"
                          className="planner-select"
                          aria-label="Custom task type"
                          value={customType}
                          onChange={(e) => setCustomType(e.target.value)}
                        >
                          <option value="study">Concept Study</option>
                          <option value="coding">Coding Practice</option>
                          <option value="aptitude">Aptitude Set</option>
                          <option value="practice_mock">Practice Mock</option>
                          <option value="revision">Spaced Revision</option>
                        </select>
                        <input
                          id="custom-task-mins"
                          name="customTaskMinutes"
                          type="number"
                          min={5}
                          max={240}
                          className="planner-input"
                          value={customMinutes}
                          onChange={(e) => setCustomMinutes(e.target.value)}
                          aria-label="Estimated minutes"
                        />
                        <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={addingTask}>
                          {addingTask ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                          Save
                        </Button>
                      </form>
                    )}

                    {activeDay.tasks.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        All tasks on Day {activeDay.dayNumber} were moved or completed. Add a custom task if you want extra practice.
                      </div>
                    ) : (
                      activeDay.tasks.map((task) => {
                        const cfg = TASK_TYPE_CONFIG[task.type] || TASK_TYPE_CONFIG.study;
                        const isTimerRunning = runningTaskId === task.taskId;
                        return (
                          <article key={task.taskId} className={`planner-task-card ${task.isCompleted ? 'is-completed' : ''}`}>
                            <div className="planner-task-top">
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 280px' }}>
                                <button
                                  type="button"
                                  disabled={busyTaskId === task.taskId}
                                  onClick={() => handleToggleTask(task.taskId)}
                                  aria-label={task.isCompleted ? 'Mark task incomplete' : 'Mark task complete'}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: 0,
                                    cursor: 'pointer',
                                    color: task.isCompleted ? '#10b981' : 'var(--text-muted)',
                                    marginTop: '2px'
                                  }}
                                >
                                  {task.isCompleted ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                                </button>

                                <div>
                                  <div className="dsa-tag-row" style={{ marginBottom: '6px' }}>
                                    <span style={{ padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, background: cfg.bg, color: cfg.color }}>
                                      {cfg.label}
                                    </span>
                                    <span className="dsa-mini-tag">Est. {task.estimatedMinutes}m</span>
                                    {(task.actualMinutes || 0) > 0 && (
                                      <span className="dsa-runner-pill is-online" style={{ padding: '2px 8px', fontSize: '0.72rem' }}>
                                        Logged {task.actualMinutes}m
                                      </span>
                                    )}
                                    {task.rescheduledFromDay && (
                                      <span className="dsa-mini-tag">Moved from D{task.rescheduledFromDay}</span>
                                    )}
                                    {task.isCustom && <span className="dsa-mini-tag">Custom</span>}
                                  </div>
                                  <div style={{
                                    fontSize: '0.96rem',
                                    fontWeight: 700,
                                    color: task.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)',
                                    textDecoration: task.isCompleted ? 'line-through' : 'none'
                                  }}>
                                    {task.title}
                                  </div>
                                </div>
                              </div>

                              <div className="planner-inline-group">
                                {task.studyNotes && (
                                  <Button variant="outline" size="sm" fullWidth={false} onClick={() => setSelectedStudyNotes(task.studyNotes)}>
                                    <BookOpen size={14} /> Notes
                                  </Button>
                                )}
                                {task.deepLink && (
                                  <Button variant="primary" size="sm" fullWidth={false} onClick={() => navigate(task.deepLink)}>
                                    <Play size={13} /> Open
                                  </Button>
                                )}
                                {task.isCustom && (
                                  <button
                                    type="button"
                                    className="dsa-icon-btn"
                                    aria-label="Delete custom task"
                                    onClick={() => handleDeleteTask(task.taskId)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="planner-task-controls">
                              <div className="planner-inline-group">
                                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>Time:</span>
                                {isTimerRunning ? (
                                  <button
                                    type="button"
                                    className="planner-time-btn"
                                    style={{ borderColor: '#ef4444', color: '#ef4444' }}
                                    onClick={() => handleStopAndSaveTimer(task.taskId)}
                                  >
                                    <Pause size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                    Save {formatSeconds(runningSeconds)}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="planner-time-btn"
                                    onClick={() => {
                                      setRunningTaskId(task.taskId);
                                      setRunningSeconds(0);
                                    }}
                                  >
                                    <Play size={11} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                                    Focus Timer
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="planner-time-btn"
                                  disabled={busyTaskId === task.taskId}
                                  onClick={() => handleLogTime(task.taskId, 15)}
                                >
                                  +15m
                                </button>
                                <button
                                  type="button"
                                  className="planner-time-btn"
                                  disabled={busyTaskId === task.taskId}
                                  onClick={() => handleLogTime(task.taskId, 30)}
                                >
                                  +30m
                                </button>
                              </div>

                              <div className="planner-inline-group">
                                <label htmlFor={`move-${task.taskId}`} style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                                  Move to:
                                </label>
                                <select
                                  id={`move-${task.taskId}`}
                                  name={`move-${task.taskId}`}
                                  aria-label={`Move "${task.title}" to day`}
                                  className="planner-select"
                                  style={{ height: '30px', width: 'auto', fontSize: '0.78rem', padding: '0 8px' }}
                                  value={activeDay.dayNumber}
                                  disabled={busyTaskId === task.taskId}
                                  onChange={(e) => handleRescheduleTask(task.taskId, e.target.value)}
                                >
                                  {days.map((d) => (
                                    <option key={d.dayNumber} value={d.dayNumber}>
                                      Day {d.dayNumber} ({formatDateShort(d.date)})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </section>
                )}
              </>
            )}

            {/* === TAB 2: WEEKLY SPRINTS === */}
            {activeTab === 'sprints' && (
              <div className="planner-sprint-grid">
                {weeklySprints.map((sp) => (
                  <article key={sp.weekNumber} className="planner-sprint-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div>
                        <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{sp.label}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDateShort(sp.startDate)} – {formatDateShort(sp.endDate)} (Days {sp.startDay}–{sp.endDay})
                        </div>
                      </div>
                      <span className={`dsa-runner-pill ${sp.progressPercentage === 100 ? 'is-online' : sp.missedCount > 0 ? 'is-offline' : 'is-online'}`}>
                        {sp.progressPercentage}%
                      </span>
                    </div>

                    <div className="dsa-progress-track">
                      <div className="dsa-progress-fill" style={{ width: `${sp.progressPercentage}%` }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>{sp.completedTasks}/{sp.totalTasks} tasks done</span>
                      <span>{formatHoursMins(sp.loggedMinutes)} / {formatHoursMins(sp.plannedMinutes)}</span>
                    </div>

                    {sp.missedCount > 0 && (
                      <div style={{ fontSize: '0.78rem', color: '#d97706', fontWeight: 700 }}>
                        {sp.missedCount} missed task(s) in this sprint
                      </div>
                    )}

                    <div className="dsa-tag-row">
                      {sp.themes.map((th, i) => (
                        <span key={`${sp.weekNumber}-${i}`} className="dsa-mini-tag">{th}</span>
                      ))}
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth={false}
                      onClick={() => {
                        setActiveDayIndex(Math.max(0, sp.startDay - 1));
                        setActiveTab('daily');
                      }}
                    >
                      Open Week {sp.weekNumber}
                    </Button>
                  </article>
                ))}
              </div>
            )}

            {/* === TAB 3: CALENDAR VIEW === */}
            {activeTab === 'calendar' && (
              <StudyCalendar
                days={days}
                activeDayIndex={activeDayIndex}
                onSelectDay={(idx) => {
                  setActiveDayIndex(idx);
                  setActiveTab('daily');
                }}
              />
            )}

            {/* === TAB 4: MISSED TASKS === */}
            {activeTab === 'missed' && (
              <section className="dsa-section-card" style={{ gap: '14px' }}>
                <div className="dsa-section-header">
                  <div>
                    <h2>Missed & Overdue Tasks ({missedTasks.length})</h2>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      Incomplete tasks scheduled before today. Redistribute them cleanly without losing completed progress.
                    </span>
                  </div>
                  {missedTasks.length > 0 && (
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth={false}
                      disabled={reschedulingMissed}
                      onClick={handleRescheduleAllMissed}
                    >
                      {reschedulingMissed ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      Reschedule All Missed
                    </Button>
                  )}
                </div>

                {missedTasks.length === 0 ? (
                  <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={28} style={{ color: '#10b981', marginBottom: '8px' }} />
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>No missed tasks!</div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>You are right on track with your study schedule.</p>
                  </div>
                ) : (
                  missedTasks.map((mt) => (
                    <div key={mt.taskId} className="planner-task-card" style={{ borderColor: 'rgba(245, 158, 11, 0.45)' }}>
                      <div className="planner-task-top">
                        <div>
                          <div className="dsa-tag-row" style={{ marginBottom: '5px' }}>
                            <span className="dsa-runner-pill is-offline">Day {mt.dayNumber} ({formatDateShort(mt.date)})</span>
                            <span className="dsa-mini-tag">{mt.estimatedMinutes}m</span>
                          </div>
                          <strong style={{ color: 'var(--text-primary)' }}>{mt.title}</strong>
                        </div>
                        <div className="planner-inline-group">
                          <Button
                            variant="secondary"
                            size="sm"
                            fullWidth={false}
                            disabled={busyTaskId === mt.taskId}
                            onClick={() => handleRescheduleTask(mt.taskId, planData.currentDayNumber || 1)}
                          >
                            Move to Today
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            fullWidth={false}
                            disabled={busyTaskId === mt.taskId}
                            onClick={() => handleToggleTask(mt.taskId)}
                          >
                            Mark Done
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}
          </>
        )}
      </div>

      {/* Study Notes Modal */}
      {selectedStudyNotes && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 200,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '16px',
            maxWidth: '620px',
            width: '100%',
            padding: '26px',
            boxShadow: 'var(--shadow-card)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookMarked size={20} color="#818cf8" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                  Curated Study Notes & Key Concepts
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close study notes"
                onClick={() => setSelectedStudyNotes(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
              >
                <X size={20} />
              </button>
            </div>

            {selectedStudyNotes.keyPoints?.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <strong style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  Core Principles:
                </strong>
                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                  {selectedStudyNotes.keyPoints.map((kp, i) => <li key={i}>{kp}</li>)}
                </ul>
              </div>
            )}

            {selectedStudyNotes.idealAnswerSnippet && (
              <div style={{ marginBottom: '16px', background: 'var(--bg-card-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
                <strong style={{ fontSize: '0.82rem', color: 'var(--primary)', display: 'block', marginBottom: '6px' }}>
                  Model Explanation:
                </strong>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                  {selectedStudyNotes.idealAnswerSnippet}
                </p>
              </div>
            )}

            {selectedStudyNotes.suggestedResources?.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <strong style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                  Recommended References:
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {selectedStudyNotes.suggestedResources.map((res, i) => (
                    <div key={i} style={{ fontSize: '0.83rem', color: 'var(--text-primary)' }}>• {res}</div>
                  ))}
                </div>
              </div>
            )}

            <Button variant="primary" onClick={() => setSelectedStudyNotes(null)}>
              Close Notes
            </Button>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
