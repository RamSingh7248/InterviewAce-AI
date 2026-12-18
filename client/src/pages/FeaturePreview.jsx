import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Construction } from 'lucide-react';
import { FEATURE_DETAILS } from '../utils/dashboardNavigation';

const FeaturePreview = () => {
  const { feature } = useParams();
  const details = FEATURE_DETAILS[feature];
  if (!details) return <main className="feature-preview"><h1>Section not found</h1><Link to="/dashboard">Return to dashboard</Link></main>;

  return (
    <main className="feature-preview">
      <Link className="feature-preview-back" to="/dashboard"><ArrowLeft size={16} /> Dashboard</Link>
      <section className="feature-preview-card">
        <span className="feature-preview-icon"><Construction size={24} /></span>
        <p className="feature-preview-eyebrow">InterviewAce AI</p>
        <h1>{details.title}</h1>
        <p>{details.description}</p>
        <div className="feature-preview-status">This section has not been built yet. It will appear here as its phase is completed.</div>
        <Link className="feature-preview-cta" to="/interview/setup">Practice a mock interview <ArrowRight size={16} /></Link>
      </section>
    </main>
  );
};

export default FeaturePreview;
