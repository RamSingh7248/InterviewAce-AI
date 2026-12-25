import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap
} from 'lucide-react';
import api from '../services/api';
import WorkspaceShell from '../components/WorkspaceShell';
import '../styles/dsa.css';
import '../styles/myspace.css';
import '../styles/gamification.css';

export default function GamificationPage() {
  const [tab, setTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [leaderboard, setLeaderboard] = useState({ leaders: [], totalParticipants: 0, currentUserEntry: null });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [sumRes, lbRes] = await Promise.all([
        api.get('/gamification/summary'),
        api.get('/gamification/leaderboard')
      ]);
      setSummary(sumRes.data?.data || null);
      setLeaderboard(lbRes.data?.data || { leaders: [], totalParticipants: 0, currentUserEntry: null });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load gamification data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const maxWeeklyXp = Math.max(
    50,
    ...(summary?.weeklyProgress || []).map((d) => d.xp)
  );

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="gamification-nav-search">
      <div className="dsa-container">
        <section className="gam-hero">
          <div className="gam-hero-copy">
            <span className="dsa-eyebrow">
              <Sparkles size={13} /> Activity-Based Progress
            </span>
            <h1>Gamification &amp; Achievements</h1>
            <p>
              Every XP point, streak day, badge, and leaderboard rank is computed strictly from your verified
              activity across DSA, SQL, AI Mock Interviews, Aptitude, Prep Hub, Study Planner, Community, and Blogs.
            </p>
          </div>
          {summary && (
            <div className="gam-level-box">
              <div className="gam-level-head">
                <strong>Level {summary.level} · {summary.rankTitle}</strong>
                <span>{summary.totalXp} XP</span>
              </div>
              <div className="gam-track" aria-label={`Level progress ${summary.levelProgressPct}%`}>
                <div className="gam-fill" style={{ width: `${summary.levelProgressPct}%` }} />
              </div>
              <div className="ms-small" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{summary.xpInLevel} / {summary.nextLevelXp} XP to Level {summary.level + 1}</span>
                <span>{summary.levelProgressPct}%</span>
              </div>
            </div>
          )}
        </section>

        {errorMsg && (
          <div className="ms-alert-error" role="alert">
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading || !summary ? (
          <div className="ms-empty">
            <Loader2 size={24} className="animate-spin" />
            <p>Computing your streaks, XP, badges, and leaderboard rank...</p>
          </div>
        ) : (
          <>
            <section className="gam-stats-grid" aria-label="Gamification highlights">
              <div className="gam-stat-card">
                <div className="gam-stat-top">
                  <span>Current Streak</span>
                  <Flame size={16} style={{ color: '#f59e0b' }} />
                </div>
                <strong>{summary.currentStreak} day{summary.currentStreak === 1 ? '' : 's'}</strong>
                <span>Longest streak: {summary.longestStreak} day{summary.longestStreak === 1 ? '' : 's'}</span>
              </div>
              <div className="gam-stat-card">
                <div className="gam-stat-top">
                  <span>Daily Goal</span>
                  <Target size={16} style={{ color: 'var(--primary)' }} />
                </div>
                <strong>{summary.dailyGoal.todayXp} / {summary.dailyGoal.targetXp} XP</strong>
                <div className="gam-track" style={{ height: '7px' }}>
                  <div className="gam-fill gam-fill-amber" style={{ width: `${summary.dailyGoal.progressPct}%` }} />
                </div>
                <span>
                  {summary.dailyGoal.completed
                    ? 'Daily goal reached today!'
                    : `${summary.dailyGoal.targetXp - summary.dailyGoal.todayXp} XP left today`}
                </span>
              </div>
              <div className="gam-stat-card">
                <div className="gam-stat-top">
                  <span>Badges Unlocked</span>
                  <Award size={16} style={{ color: '#10b981' }} />
                </div>
                <strong>{summary.unlockedBadgesCount} / {summary.badges.length}</strong>
                <span>{summary.activeDays} active learning day{summary.activeDays === 1 ? '' : 's'}</span>
              </div>
              <div className="gam-stat-card">
                <div className="gam-stat-top">
                  <span>Leaderboard Rank</span>
                  <Trophy size={16} style={{ color: '#a855f7' }} />
                </div>
                <strong>
                  {leaderboard.currentUserEntry ? `#${leaderboard.currentUserEntry.rank}` : 'Unranked'}
                </strong>
                <span>Out of {leaderboard.totalParticipants} learners</span>
              </div>
            </section>

            <div className="ms-tabs" role="tablist" aria-label="Gamification views">
              {[
                { id: 'overview', label: 'Overview & Weekly Progress', icon: TrendingUp },
                { id: 'badges', label: `Badges (${summary.unlockedBadgesCount}/${summary.badges.length})`, icon: Award },
                { id: 'leaderboard', label: 'Leaderboard', icon: Trophy }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={`ms-tab${tab === t.id ? ' is-active' : ''}`}
                    onClick={() => setTab(t.id)}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === 'overview' && (
              <>
                <div className="gam-two-col">
                  <section className="gam-card">
                    <div className="ms-card-head">
                      <h2>Last 7 Days Activity</h2>
                      <span className="ms-small">UTC daily XP</span>
                    </div>
                    <div className="gam-bars" role="img" aria-label="Weekly XP bar chart">
                      {summary.weeklyProgress.map((day) => {
                        const heightPct = day.xp > 0 ? Math.max(10, Math.round((day.xp / maxWeeklyXp) * 100)) : 4;
                        return (
                          <div key={day.date} className="gam-bar-col" title={`${day.date}: ${day.xp} XP (${day.actions} actions)`}>
                            <span className="gam-bar-xp">{day.xp}</span>
                            <div className="gam-bar-track">
                              <div
                                className="gam-bar-fill"
                                style={{ height: `${heightPct}%`, opacity: day.xp > 0 ? 1 : 0.25 }}
                              />
                            </div>
                            <span className="gam-bar-label">{day.label}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="gam-breakdown-row">
                      <span>7-day XP total</span>
                      <strong>
                        {summary.weeklyProgress.reduce((sum, d) => sum + d.xp, 0)} XP ·{' '}
                        {summary.weeklyProgress.filter((d) => d.actions > 0).length} active day
                        {summary.weeklyProgress.filter((d) => d.actions > 0).length === 1 ? '' : 's'}
                      </strong>
                    </div>
                  </section>

                  <section className="gam-card">
                    <div className="ms-card-head">
                      <h2>XP Breakdown</h2>
                      <span className="ms-badge ms-badge-primary">
                        <Zap size={12} /> {summary.totalXp} Total XP
                      </span>
                    </div>
                    <div className="gam-breakdown-list">
                      {summary.breakdown.map((row) => (
                        <div key={row.key} className="gam-breakdown-row">
                          <div style={{ minWidth: 0 }}>
                            <strong>{row.label}</strong>
                            <div className="ms-small">
                              {row.count} completed · {row.detail}
                            </div>
                          </div>
                          <span className="ms-badge ms-badge-primary">+{row.xp} XP</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <section className="gam-card">
                  <h2>Problem &amp; Practice Milestones</h2>
                  <div className="gam-milestone-grid">
                    {summary.milestones.map((m) => (
                      <Link key={m.id} to={m.link} className="gam-milestone-card">
                        <div className="ms-card-head">
                          <strong style={{ color: 'var(--text-primary)', fontSize: '0.94rem' }}>{m.label}</strong>
                          <span className="ms-badge ms-badge-primary">
                            {m.current} / {m.nextTarget}
                          </span>
                        </div>
                        <div className="gam-track" style={{ height: '8px' }}>
                          <div className="gam-fill" style={{ width: `${m.progressPct}%` }} />
                        </div>
                        <div className="ms-badge-row">
                          {m.targets.map((target) => (
                            <span
                              key={target}
                              className={`ms-badge ${m.current >= target ? 'ms-badge-success' : ''}`}
                            >
                              {m.current >= target && <CheckCircle2 size={10} />} {target}
                            </span>
                          ))}
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === 'badges' && (
              <section className="gam-card">
                <div className="ms-card-head">
                  <h2>Achievement Badges</h2>
                  <span className="ms-small">
                    {summary.unlockedBadgesCount} of {summary.badges.length} unlocked
                  </span>
                </div>
                <div className="gam-badges-grid">
                  {summary.badges.map((b) => (
                    <article key={b.id} className={`gam-badge-card${b.unlocked ? ' is-unlocked' : ''}`}>
                      <div className="gam-badge-head">
                        <span className="gam-badge-icon">
                          {b.unlocked ? <Award size={17} /> : <Lock size={15} />}
                        </span>
                        <span className={`ms-badge ${b.unlocked ? 'ms-badge-success' : ''}`}>
                          {b.unlocked ? 'Unlocked' : b.category}
                        </span>
                      </div>
                      <h3>{b.title}</h3>
                      <p>{b.description}</p>
                      <div className="gam-track" style={{ height: '6px' }}>
                        <div className="gam-fill" style={{ width: `${b.progressPct}%` }} />
                      </div>
                      <span className="ms-small">
                        {Math.min(b.current, b.target)} / {b.target} ({b.progressPct}%)
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {tab === 'leaderboard' && (
              <section className="gam-card">
                <div className="ms-card-head">
                  <h2>Top Learners Leaderboard</h2>
                  <span className="ms-small">Public display names &amp; XP only — emails are never shared.</span>
                </div>
                <div className="ms-table-wrap">
                  <table className="ms-table gam-leaderboard-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Learner</th>
                        <th>Level</th>
                        <th>XP</th>
                        <th>Streak</th>
                        <th>DSA</th>
                        <th>SQL</th>
                        <th>Interviews</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.leaders.map((row) => (
                        <tr key={row.userId} className={row.isCurrentUser ? 'gam-leaderboard-row-me' : undefined}>
                          <td>
                            <span className={`ms-badge ${row.rank <= 3 ? 'ms-badge-warn' : ''}`}>
                              #{row.rank}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span className="gam-avatar">{row.initials}</span>
                              <span>
                                {row.name}
                                {row.isCurrentUser ? ' (You)' : ''}
                              </span>
                            </div>
                          </td>
                          <td>Lv. {row.level}</td>
                          <td>
                            <strong>{row.xp}</strong>
                          </td>
                          <td>{row.currentStreak}d</td>
                          <td>{row.dsaSolved}</td>
                          <td>{row.sqlSolved}</td>
                          <td>{row.interviewsCompleted}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
