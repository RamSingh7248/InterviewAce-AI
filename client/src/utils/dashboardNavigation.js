export const DASHBOARD_NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', group: 'Learn', feature: 'dashboard' },
  { label: 'Prep Hub', to: '/features/prep-hub', group: 'Learn', feature: 'prep-hub' },
  { label: 'DSA Practice', to: '/features/dsa-practice', group: 'Practice', feature: 'dsa-practice' },
  { label: 'SQL Practice', to: '/features/sql-practice', group: 'Practice', feature: 'sql-practice' },
  { label: 'Quantitative Aptitude', to: '/features/quantitative-aptitude', group: 'Practice', feature: 'quantitative-aptitude' },
  { label: 'Logical Reasoning', to: '/features/logical-reasoning', group: 'Practice', feature: 'logical-reasoning' },
  { label: 'Verbal Ability', to: '/features/verbal-ability', group: 'Practice', feature: 'verbal-ability' },
  { label: 'Study Planner', to: '/plan', group: 'Learn', feature: 'study-planner' },
  { label: 'Community', to: '/features/community', group: 'Explore', feature: 'community' },
  { label: 'Blogs', to: '/features/blogs', group: 'Explore', feature: 'blogs' },
  { label: 'Gamification', to: '/features/gamification', group: 'Explore', feature: 'gamification' },
  { label: 'Online IDE', to: '/features/online-ide', group: 'Tools', feature: 'online-ide' },
  { label: 'My Notes', to: '/features/my-notes', group: 'My Space', feature: 'my-notes' },
  { label: 'Saved Lists', to: '/features/saved-lists', group: 'My Space', feature: 'saved-lists' },
  { label: 'CodeSpace', to: '/features/codespace', group: 'My Space', feature: 'codespace' },
  { label: 'Interview Experiences', to: '/features/interview-experiences', group: 'Explore', feature: 'interview-experiences' },
  { label: 'Profile', to: '/profile', group: 'Account', feature: 'profile' },
  { label: 'Settings', to: '/profile', group: 'Account', feature: 'settings' },
  { label: 'Help & Support', to: '/features/help-support', group: 'Account', feature: 'help-support' }
];

export const FEATURE_DETAILS = {
  'prep-hub': { title: 'Prep Hub', description: 'Learning roadmaps, topic resources, and progress tracking.' },
  'dsa-practice': { title: 'DSA Practice', description: 'A searchable problem set with secure code execution, submissions, and progress.' },
  'sql-practice': { title: 'SQL Practice', description: 'SQL lessons and queries evaluated in an isolated practice database.' },
  'quantitative-aptitude': { title: 'Quantitative Aptitude', description: 'Timed quantitative practice with explanations and accuracy tracking.' },
  'logical-reasoning': { title: 'Logical Reasoning', description: 'Reasoning topics, timed sets, and answer explanations.' },
  'verbal-ability': { title: 'Verbal Ability', description: 'Reading, grammar, and vocabulary practice with progress tracking.' },
  community: { title: 'Community', description: 'A moderated feed for questions, interview stories, and peer discussion.' },
  blogs: { title: 'Blogs', description: 'Original interview preparation articles and learning guides.' },
  gamification: { title: 'Gamification', description: 'Activity-based goals, streaks, XP, badges, and progress.' },
  'online-ide': { title: 'Online IDE', description: 'A code editor backed by an isolated, resource-limited execution service.' },
  'my-notes': { title: 'My Notes', description: 'Private notes tied to your topics and practice sessions.' },
  'saved-lists': { title: 'Saved Lists', description: 'Personal problem lists and bookmarks.' },
  codespace: { title: 'CodeSpace', description: 'Saved code snippets and personal coding workspaces.' },
  'interview-experiences': { title: 'Interview Experiences', description: 'Candidate stories with search and community moderation.' },
  'help-support': { title: 'Help & Support', description: 'Product help and a way to contact the InterviewAce team.' }
};
