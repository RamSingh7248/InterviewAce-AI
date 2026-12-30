import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import '../styles/policy.css';

const POLICY_VERSION = 'v1.0';
const EFFECTIVE_DATE = 'December 30, 2026';

const policies = {
  terms: {
    title: 'Terms of Service',
    icon: FileText,
    introduction:
      'These Terms of Service govern your access to and use of InterviewAce AI, including mock interviews, DSA and SQL practice, aptitude tests, study planning, community features, My Space tools, and educational guides.',
    sections: [
      {
        heading: 'Accounts and eligibility',
        text: 'You are responsible for providing accurate registration details, verifying your email address, safeguarding your login credentials, and all activity performed under your account. Notify support through Help & Support if you suspect unauthorized access.'
      },
      {
        heading: 'Acceptable use',
        text: 'Use InterviewAce AI solely for lawful interview preparation and learning. Do not attempt to bypass authentication, probe or abuse sandboxed code runners, scrape private data, spam community feeds, or submit malicious code or harmful content.'
      },
      {
        heading: 'Learning tools and AI-generated feedback',
        text: 'InterviewAce AI provides AI-assisted mock interviews, automated evaluations, sample answers, and preparation roadmaps for educational practice. AI outputs may contain inaccuracies and do not guarantee hiring outcomes, scores, or employment offers.'
      },
      {
        heading: 'User content and submissions',
        text: 'You retain ownership of your notes, saved lists, code snippets, resume context, interview responses, and community posts. By using the platform, you grant InterviewAce AI permission to store and process this content solely to deliver and improve your workspace features. Community posts remain subject to moderation guidelines.'
      },
      {
        heading: 'Availability, updates, and termination',
        text: 'Features relying on third-party providers (such as remote code execution or AI evaluation APIs) may occasionally be rate-limited or unavailable. InterviewAce AI may update these terms or modify features over time and may suspend accounts that violate acceptable use rules.'
      }
    ],
    footerLabel: `Terms of Service · Version ${POLICY_VERSION}`
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    introduction:
      'This Privacy Policy explains what information InterviewAce AI collects, how it is used to power your interview preparation workspace, and the privacy controls available to your account.',
    sections: [
      {
        heading: 'Information you provide',
        text: 'Account data may include your name, email address, hashed password, optional profile photo, phone number, college, graduation year, learning preferences, and resume skills text. Activity records include mock interview sessions, transcripts, submitted code, DSA/SQL/aptitude progress, study plans, private notes, saved lists, code snippets, blog progress, community posts, and support tickets.'
      },
      {
        heading: 'How we use your information',
        text: 'We use your data to authenticate sessions, personalize mock interviews and study plans, evaluate submitted answers and queries, track streaks and XP progress, deliver optional notifications, respond to support requests, and keep the community safe from abuse.'
      },
      {
        heading: 'Third-party service providers',
        text: 'When you use AI mock interview features, prompts and submitted responses may be sent to Google Gemini for question generation and evaluation. When you execute code in DSA Practice or Online IDE/CodeSpace, code and stdin are sent to the configured remote sandbox provider (such as Codapi). Transactional verification and password-reset emails are sent through Resend when configured. Optional microphone and camera permissions stay controlled by your browser.'
      },
      {
        heading: 'Privacy controls and public visibility',
        text: 'Your email address, private notes, saved lists, code snippets, bookmarks, and support tickets are never shared publicly. You can control leaderboard visibility, public community profile visibility, and college display anytime inside Settings under Privacy Controls.'
      },
      {
        heading: 'Security and support requests',
        text: 'Passwords are stored using salted bcrypt hashes, sessions use HTTP-only cookies and rotating refresh tokens, and user-specific records are strictly scoped to your authenticated account. For account or privacy questions, submit a request through the Help & Support page while signed in.'
      }
    ],
    footerLabel: `Privacy Policy · Version ${POLICY_VERSION}`
  }
};

const PolicyDraft = () => {
  const { pathname } = useLocation();
  const isPrivacy = pathname === '/privacy';
  const policy = isPrivacy ? policies.privacy : policies.terms;
  const Icon = policy.icon;

  return (
    <main className="policy-page">
      <article className="policy-card" aria-labelledby="policy-title">
        <Link to="/signup" className="policy-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to sign up
        </Link>

        <div className="policy-heading-row">
          <span className="policy-icon" aria-hidden="true"><Icon size={22} /></span>
          <div>
            <span className="policy-draft-label">Version {POLICY_VERSION} · Effective {EFFECTIVE_DATE}</span>
            <h1 id="policy-title">{policy.title}</h1>
          </div>
        </div>

        <p className="policy-introduction">{policy.introduction}</p>

        <div className="policy-sections">
          {policy.sections.map((section) => (
            <section key={section.heading} className="policy-section">
              <h2>{section.heading}</h2>
              <p>{section.text}</p>
            </section>
          ))}
        </div>

        <footer className="policy-footer">
          <span>{policy.footerLabel}</span>
          <Link to="/signup" className="policy-return-link">Return to create account</Link>
        </footer>
      </article>
    </main>
  );
};

export default PolicyDraft;
