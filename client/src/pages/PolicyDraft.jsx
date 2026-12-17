import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import '../styles/policy.css';

const policyDrafts = {
  terms: {
    title: 'Terms of Service',
    icon: FileText,
    introduction: 'This outline identifies the terms InterviewAce AI needs to publish before accepting public signups. It describes product areas that need an operator-approved policy; it is not a contract.',
    sections: [
      {
        heading: 'Operator and contact',
        text: 'Add the legal name and contact details of the organization that operates InterviewAce AI, the effective date, and the governing jurisdiction.'
      },
      {
        heading: 'Account and service rules',
        text: 'Define account eligibility, account security responsibilities, acceptable use, and how account suspension or closure works.'
      },
      {
        heading: 'Learning tools and AI output',
        text: 'Describe the interview practice, learning, planning, and evaluation features. Explain the limits of AI-generated questions and feedback, and that interview outcomes are not guaranteed.'
      },
      {
        heading: 'User submissions and content',
        text: 'Specify how users may use learning content and how their interview answers, code, profile information, and other submissions may be processed to provide the service.'
      },
      {
        heading: 'Availability and disputes',
        text: 'Complete the service-change, warranty, liability, dispute-resolution, and termination terms with language reviewed for the operator’s jurisdiction.'
      }
    ],
    iconLabel: 'Terms outline'
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    introduction: 'This outline is based on the current application schema and integrations. The operator must confirm deployment details, retention periods, and user request processes before publishing a final privacy notice.',
    sections: [
      {
        heading: 'Information in the current application',
        text: 'The account profile can contain name, email, optional phone, college, graduation year, preferences, and resume skills text. Interview records can contain questions, typed or transcribed answers, submitted code, evaluation results, and timing. Preparation plans store tasks and progress.'
      },
      {
        heading: 'How information is used',
        text: 'The application uses account and session data for sign-in, interview practice, feedback, profile features, dashboards, and preparation-plan progress.'
      },
      {
        heading: 'Service providers and media features',
        text: 'The backend can send prompts and submitted answers to Google Gemini for AI features. Resend is used for verification and password-reset messages when email delivery is configured. Optional browser microphone and camera features require a separate review of capture, transcription, browser-provider processing, and retention details.'
      },
      {
        heading: 'Storage, retention, and user requests',
        text: 'Fill in the production database and hosting providers, storage regions, retention periods, account-deletion process, privacy-request contact, and the user rights that apply in each service region.'
      }
    ],
    iconLabel: 'Privacy outline'
  }
};

const PolicyDraft = () => {
  const { pathname } = useLocation();
  const isPrivacy = pathname === '/privacy';
  const draft = isPrivacy ? policyDrafts.privacy : policyDrafts.terms;
  const Icon = draft.icon;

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
            <span className="policy-draft-label">Draft for owner review</span>
            <h1 id="policy-title">{draft.title}</h1>
          </div>
        </div>

        <p className="policy-introduction">{draft.introduction}</p>

        <aside className="policy-draft-notice" role="note">
          <AlertTriangle size={19} aria-hidden="true" />
          <p><strong>This is not final legal text.</strong> Complete and approve this policy before enabling production signup. The production API stays closed to new registrations until that is done.</p>
        </aside>

        <div className="policy-sections">
          {draft.sections.map((section) => (
            <section key={section.heading} className="policy-section">
              <h2>{section.heading}</h2>
              <p>{section.text}</p>
            </section>
          ))}
        </div>

        <footer className="policy-footer">
          <span>{draft.iconLabel} · Owner approval required</span>
          <Link to="/signup" className="policy-return-link">Return to create account</Link>
        </footer>
      </article>
    </main>
  );
};

export default PolicyDraft;
