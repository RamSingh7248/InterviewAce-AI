import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Save,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserRound
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/myspace.css';
import '../styles/settings.css';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'IA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [savingAvatar, setSavingAvatar] = useState(false);

  const [notifications, setNotifications] = useState({
    emailUpdates: true,
    studyReminders: true,
    weeklyDigest: false,
    communityReplies: true
  });
  const [savingNotif, setSavingNotif] = useState(false);

  const [privacy, setPrivacy] = useState({
    showOnLeaderboard: true,
    publicProfile: true,
    showCollege: false
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!user) return;
    setAvatarUrlInput(user.avatarUrl?.startsWith('data:') ? '' : user.avatarUrl || '');
    setNotifications({
      emailUpdates: user.notificationSettings?.emailUpdates !== false,
      studyReminders: user.notificationSettings?.studyReminders !== false,
      weeklyDigest: Boolean(user.notificationSettings?.weeklyDigest),
      communityReplies: user.notificationSettings?.communityReplies !== false
    });
    setPrivacy({
      showOnLeaderboard: user.privacySettings?.showOnLeaderboard !== false,
      publicProfile: user.privacySettings?.publicProfile !== false,
      showCollege: Boolean(user.privacySettings?.showCollege)
    });
  }, [user]);

  const saveAvatarValue = async (value, successMsg) => {
    setSavingAvatar(true);
    try {
      const res = await api.patch('/auth/profile', { avatarUrl: value });
      if (res.data?.user) updateUser(res.data.user);
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update profile photo.', 'error');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Please upload a PNG, JPEG, or WebP image.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 140 * 1024) {
      showToast('Image must be 140 KB or smaller.', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result || '');
      await saveAvatarValue(result, 'Profile photo updated.');
      e.target.value = '';
    };
    reader.onerror = () => {
      showToast('Could not read the selected image file.', 'error');
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleSaveNotifications = async () => {
    setSavingNotif(true);
    try {
      const res = await api.patch('/auth/profile', { notificationSettings: notifications });
      if (res.data?.user) updateUser(res.data.user);
      showToast('Notification settings saved.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save notification settings.', 'error');
    } finally {
      setSavingNotif(false);
    }
  };

  const handleSavePrivacy = async () => {
    setSavingPrivacy(true);
    try {
      const res = await api.patch('/auth/profile', { privacySettings: privacy });
      if (res.data?.user) updateUser(res.data.user);
      showToast('Privacy settings saved.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save privacy settings.', 'error');
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please fill in all password fields.', 'error');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      showToast('New password must be 8+ chars with at least one letter and one number.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password changed and previous sessions revoked.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not change password.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true, state: { logoutMessage: 'Signed out successfully.' } });
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'Active Account';

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="settings-nav-search">
      <div className="dsa-container">
        <section className="ms-hero">
          <div className="ms-hero-copy">
            <span className="dsa-eyebrow">
              <Sparkles size={13} /> Account &amp; Preferences
            </span>
            <h1>Settings</h1>
            <p>
              Manage your profile photo, appearance, notifications, privacy visibility, password security, and plan
              details. For personal info &amp; interview role preferences, visit{' '}
              <Link to="/profile" style={{ color: 'var(--primary-text)', fontWeight: 700 }}>
                Profile
              </Link>
              .
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            fullWidth={false}
            icon={<LogOut size={14} />}
            onClick={handleLogout}
          >
            Sign Out
          </Button>
        </section>

        <div className="set-grid">
          {/* Profile Photo & Account */}
          <section className="set-card">
            <h2>
              <UserRound size={18} style={{ color: 'var(--primary)' }} /> Profile Photo &amp; Account
            </h2>
            <div className="set-avatar-row">
              <div className="set-avatar-preview">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={`${user.name || 'User'} avatar`} />
                ) : (
                  getInitials(user?.name)
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0, flex: 1 }}>
                <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>
                <span className="ms-small">{user?.email}</span>
                <div className="ms-badge-row">
                  <span className={`ms-badge ${user?.emailVerified !== false ? 'ms-badge-success' : 'ms-badge-warn'}`}>
                    <CheckCircle2 size={11} /> {user?.emailVerified !== false ? 'Email Verified' : 'Unverified'}
                  </span>
                  <span className="ms-small">Joined {memberSince}</span>
                </div>
              </div>
            </div>

            <div className="ms-btn-group">
              <input
                ref={fileInputRef}
                id="settings-avatar-file"
                name="avatarFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth={false}
                icon={<Upload size={14} />}
                loading={savingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload Photo
              </Button>
              {user?.avatarUrl && (
                <button
                  type="button"
                  className="ms-icon-btn is-danger"
                  disabled={savingAvatar}
                  onClick={() => {
                    setAvatarUrlInput('');
                    saveAvatarValue('', 'Profile photo removed.');
                  }}
                >
                  <Trash2 size={13} /> Remove Photo
                </button>
              )}
            </div>

            <div className="ms-field">
              <label htmlFor="settings-avatar-url">Or paste an https:// image URL</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  id="settings-avatar-url"
                  name="avatarUrl"
                  className="ms-input ms-input-grow"
                  value={avatarUrlInput}
                  onChange={(e) => setAvatarUrlInput(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth={false}
                  loading={savingAvatar}
                  onClick={() => saveAvatarValue(avatarUrlInput.trim(), 'Profile photo URL saved.')}
                >
                  Save URL
                </Button>
              </div>
              <span className="ms-small">PNG, JPEG, or WebP up to 140 KB (SVG uploads are disabled for security).</span>
            </div>
          </section>

          {/* Appearance & Subscription */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            <section className="set-card">
              <h2>
                <Sun size={18} style={{ color: '#f59e0b' }} /> Appearance
              </h2>
              <div className="ms-btn-group" role="radiogroup" aria-label="Theme preference">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor }
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={theme === id}
                    className={`ms-tab${theme === id ? ' is-active' : ''}`}
                    onClick={() => setTheme(id)}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>
            </section>

            <section className="set-card">
              <h2>
                <CreditCard size={18} style={{ color: '#10b981' }} /> Subscription &amp; Plan
              </h2>
              <div className="set-plan-box">
                <div className="ms-card-head">
                  <strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>Free Tier · Active</strong>
                  <span className="ms-badge ms-badge-success">No Billing Required</span>
                </div>
                <span className="ms-muted">
                  All InterviewAce AI study tools are currently unlocked on the Free Tier with zero payment card stored.
                </span>
                <ul>
                  <li>Full Prep Hub roadmaps, DSA Practice, SQL Studio &amp; Aptitude</li>
                  <li>AI Mock Interviews, Study Planner, Community &amp; Blogs</li>
                  <li>Private My Space (Notes, Saved Lists, Online IDE) &amp; Gamification</li>
                </ul>
              </div>
            </section>
          </div>

          {/* Notification Settings */}
          <section className="set-card">
            <h2>
              <Bell size={18} style={{ color: 'var(--primary)' }} /> Notification Preferences
            </h2>
            {[
              {
                key: 'emailUpdates',
                title: 'Product & Feature Updates',
                desc: 'Important InterviewAce AI updates and new question packs.'
              },
              {
                key: 'studyReminders',
                title: 'Daily Study Reminders',
                desc: 'Reminders aligned with your Study Planner schedule.'
              },
              {
                key: 'weeklyDigest',
                title: 'Weekly Progress Digest',
                desc: 'Summary of solved problems, mock interviews, and streak status.'
              },
              {
                key: 'communityReplies',
                title: 'Community Replies',
                desc: 'Alerts when someone replies to your posts or comments.'
              }
            ].map((item) => (
              <label key={item.key} htmlFor={`notif-${item.key}`} className="set-toggle-row">
                <div className="set-toggle-copy">
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
                <input
                  id={`notif-${item.key}`}
                  name={`notif_${item.key}`}
                  type="checkbox"
                  className="set-switch"
                  checked={notifications[item.key]}
                  onChange={(e) =>
                    setNotifications((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                />
              </label>
            ))}
            <div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth={false}
                icon={<Save size={14} />}
                loading={savingNotif}
                onClick={handleSaveNotifications}
              >
                {savingNotif ? 'Saving...' : 'Save Notifications'}
              </Button>
            </div>
          </section>

          {/* Privacy Settings */}
          <section className="set-card">
            <h2>
              <Shield size={18} style={{ color: '#10b981' }} /> Privacy Controls
            </h2>
            {[
              {
                key: 'showOnLeaderboard',
                title: 'Show Me on Leaderboard',
                desc: 'When turned off, your account is hidden from other learners on Gamification.'
              },
              {
                key: 'publicProfile',
                title: 'Public Community Profile',
                desc: 'Allow other signed-in learners to view your community activity summary.'
              },
              {
                key: 'showCollege',
                title: 'Display College on Public Profile',
                desc: 'Your email address is never shown publicly regardless of this setting.'
              }
            ].map((item) => (
              <label key={item.key} htmlFor={`priv-${item.key}`} className="set-toggle-row">
                <div className="set-toggle-copy">
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
                <input
                  id={`priv-${item.key}`}
                  name={`priv_${item.key}`}
                  type="checkbox"
                  className="set-switch"
                  checked={privacy[item.key]}
                  onChange={(e) => setPrivacy((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                />
              </label>
            ))}
            <div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth={false}
                icon={<Save size={14} />}
                loading={savingPrivacy}
                onClick={handleSavePrivacy}
              >
                {savingPrivacy ? 'Saving...' : 'Save Privacy Settings'}
              </Button>
            </div>
          </section>
        </div>

        {/* Security / Change Password */}
        <section className="set-card">
          <h2>
            <KeyRound size={18} style={{ color: '#f59e0b' }} /> Security &amp; Change Password
          </h2>
          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="ms-form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="ms-field">
                <label htmlFor="settings-current-pw">Current password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    id="settings-current-pw"
                    name="currentPassword"
                    type={showCurrentPw ? 'text' : 'password'}
                    className="ms-input"
                    style={{ width: '100%', paddingRight: '38px' }}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                    onClick={() => setShowCurrentPw((v) => !v)}
                    style={{ position: 'absolute', right: '10px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                  >
                    {showCurrentPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div className="ms-field">
                <label htmlFor="settings-new-pw">New password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    id="settings-new-pw"
                    name="newPassword"
                    type={showNewPw ? 'text' : 'password'}
                    className="ms-input"
                    style={{ width: '100%', paddingRight: '38px' }}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="8+ chars, letter & number"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                    onClick={() => setShowNewPw((v) => !v)}
                    style={{ position: 'absolute', right: '10px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                  >
                    {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div className="ms-field">
                <label htmlFor="settings-confirm-pw">Confirm new password</label>
                <input
                  id="settings-confirm-pw"
                  name="confirmPassword"
                  type={showNewPw ? 'text' : 'password'}
                  className="ms-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                />
              </div>
            </div>
            <div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                fullWidth={false}
                loading={savingPw}
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </WorkspaceShell>
  );
}
