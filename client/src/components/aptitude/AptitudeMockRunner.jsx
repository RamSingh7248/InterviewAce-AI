import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  RotateCcw,
  Send,
  XCircle
} from 'lucide-react';
import Button from '../ui/Button';
import { formatSeconds } from '../../utils/aptitudeFormat';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export default function AptitudeMockRunner({
  attempt,
  questions,
  onSubmitMock,
  onExit,
  submitting
}) {
  const isReview = attempt.status === 'completed';
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selections, setSelections] = useState({});
  const [flagged, setFlagged] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(attempt.remainingSeconds ?? attempt.durationSeconds);
  const timePerQuestionRef = useRef({});
  const autoSubmittedRef = useRef(false);

  const handleSubmit = useCallback(
    (autoSubmitted = false) => {
      if (isReview || submitting) return;
      const answers = questions.map((q) => ({
        questionSlug: q.slug,
        selectedIndex: Number.isInteger(selections[q.slug]) ? selections[q.slug] : null,
        timeSpentSeconds: timePerQuestionRef.current[q.slug] || 0
      }));
      onSubmitMock(attempt.id, answers, autoSubmitted);
    },
    [attempt.id, isReview, onSubmitMock, questions, selections, submitting]
  );

  // Countdown timer derived cleanly for in-progress tests
  useEffect(() => {
    if (isReview) return undefined;
    const interval = setInterval(() => {
      const currentQ = questions[currentIdx];
      if (currentQ) {
        timePerQuestionRef.current[currentQ.slug] = (timePerQuestionRef.current[currentQ.slug] || 0) + 1;
      }
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            handleSubmit(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [currentIdx, handleSubmit, isReview, questions]);

  const currentQ = questions[currentIdx];
  const answeredCount = questions.filter((q) => Number.isInteger(selections[q.slug])).length;
  const isWarning = !isReview && remainingSeconds <= 60;

  if (!currentQ) {
    return null;
  }

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Summary Header */}
      <div className="dsa-section-card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Button variant="secondary" size="sm" fullWidth={false} onClick={onExit}>
              <ArrowLeft size={15} /> Back
            </Button>
            <strong style={{ color: 'var(--text-primary)' }}>
              {isReview ? 'Mock Test Review' : 'Timed Mock Test'}
            </strong>
            <span className="dsa-mini-tag">
              {attempt.topicFilter || 'All'} • {attempt.difficultyFilter || 'All'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {isReview ? (
              <>
                <span className="dsa-runner-pill is-online">
                  <CheckCircle2 size={14} /> Score: {attempt.score}/{attempt.totalQuestions} ({attempt.accuracy}%)
                </span>
                <span className="apt-timer-pill">
                  <Clock size={14} /> {formatSeconds(attempt.elapsedSeconds)}
                </span>
              </>
            ) : (
              <>
                <span className="dsa-mini-tag">
                  Answered {answeredCount}/{questions.length}
                </span>
                <span className={`apt-timer-pill ${isWarning ? 'is-warning' : 'is-running'}`} aria-live="polite">
                  <Clock size={14} /> {formatSeconds(remainingSeconds)}
                </span>
                <Button variant="primary" size="sm" fullWidth={false} onClick={() => handleSubmit(false)} disabled={submitting}>
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Submit Test
                </Button>
              </>
            )}
          </div>
        </div>

        {isReview && (
          <div className="apt-metrics-grid" style={{ marginTop: '6px' }}>
            <div className="apt-metric-card">
              <small>Correct</small>
              <strong style={{ color: '#10b981' }}>{attempt.correctCount}</strong>
              <span>Out of {attempt.totalQuestions} questions</span>
            </div>
            <div className="apt-metric-card">
              <small>Incorrect</small>
              <strong style={{ color: '#ef4444' }}>{attempt.incorrectCount}</strong>
              <span>Review explanations below</span>
            </div>
            <div className="apt-metric-card">
              <small>Unanswered</small>
              <strong>{attempt.unansweredCount}</strong>
              <span>{attempt.autoSubmitted ? 'Auto-submitted on timer' : 'Submitted manually'}</span>
            </div>
            <div className="apt-metric-card">
              <small>Accuracy</small>
              <strong>{attempt.accuracy}%</strong>
              <span>Time used: {formatSeconds(attempt.elapsedSeconds)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Runner Layout */}
      <div className="apt-mock-layout">
        <article className="apt-q-card">
          <div className="apt-q-header">
            <div className="apt-q-badges">
              <span className="dsa-mini-tag">Question {currentIdx + 1} of {questions.length}</span>
              <span className="dsa-mini-tag">{currentQ.topic}</span>
              <span className={getDiffClass(currentQ.difficulty)}>{currentQ.difficulty}</span>
            </div>

            {!isReview && (
              <button
                type="button"
                className={`dsa-chip ${flagged[currentQ.slug] ? 'is-active' : ''}`}
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [currentQ.slug]: !prev[currentQ.slug] }))
                }
              >
                <Flag size={13} /> {flagged[currentQ.slug] ? 'Flagged' : 'Flag'}
              </button>
            )}
          </div>

          {currentQ.passage && (
            <div className="apt-passage-box">
              <span className="apt-passage-label">Reading Passage</span>
              {currentQ.passage}
            </div>
          )}

          <p className="apt-q-text">{currentQ.question}</p>

          <div className="apt-options-grid">
            {currentQ.options.map((opt, idx) => {
              const selected = isReview ? currentQ.selectedIndex === idx : selections[currentQ.slug] === idx;
              const isCorrectOption = isReview && currentQ.correctIndex === idx;
              const isWrongSelection = isReview && selected && idx !== currentQ.correctIndex;

              const cls = [
                'apt-option-btn',
                selected && !isReview ? 'is-selected' : '',
                isCorrectOption ? 'is-correct' : '',
                isWrongSelection ? 'is-wrong' : ''
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={`${currentQ.slug}-${idx}`}
                  type="button"
                  disabled={isReview}
                  className={cls}
                  onClick={() => setSelections((prev) => ({ ...prev, [currentQ.slug]: idx }))}
                >
                  <span className="apt-option-key">{OPTION_KEYS[idx]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {isReview && (
            <div className={`apt-explanation-box ${currentQ.isCorrect ? 'is-correct' : 'is-wrong'}`}>
              <div className="apt-explanation-head" style={{ color: currentQ.isCorrect ? '#10b981' : '#ef4444' }}>
                {currentQ.isCorrect ? (
                  <>
                    <CheckCircle2 size={16} /> Correct Answer
                  </>
                ) : (
                  <>
                    <XCircle size={16} />{' '}
                    {currentQ.selectedIndex === null ? 'Unanswered' : 'Incorrect Answer'} — Correct option:{' '}
                    {OPTION_KEYS[currentQ.correctIndex]}
                  </>
                )}
              </div>
              <div>{currentQ.explanation}</div>
            </div>
          )}

          <div className="apt-q-footer">
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button
                variant="secondary"
                size="sm"
                fullWidth={false}
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={14} /> Previous
              </Button>
              {!isReview && Number.isInteger(selections[currentQ.slug]) && (
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth={false}
                  onClick={() =>
                    setSelections((prev) => {
                      const next = { ...prev };
                      delete next[currentQ.slug];
                      return next;
                    })
                  }
                >
                  <RotateCcw size={14} /> Clear
                </Button>
              )}
            </div>

            {currentIdx < questions.length - 1 ? (
              <Button
                variant="primary"
                size="sm"
                fullWidth={false}
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              >
                Next <ArrowRight size={14} />
              </Button>
            ) : !isReview ? (
              <Button variant="primary" size="sm" fullWidth={false} onClick={() => handleSubmit(false)} disabled={submitting}>
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Finish & Grade
              </Button>
            ) : null}
          </div>
        </article>

        {/* Question Palette */}
        <aside className="apt-palette-card" aria-label="Question navigator">
          <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>Question Palette</strong>
          <div className="apt-palette-grid">
            {questions.map((q, idx) => {
              let cls = 'apt-palette-btn';
              if (idx === currentIdx) cls += ' is-current';
              if (isReview) {
                cls += q.isCorrect ? ' is-answered' : q.selectedIndex !== null ? ' is-flagged' : '';
              } else if (flagged[q.slug]) {
                cls += ' is-flagged';
              } else if (Number.isInteger(selections[q.slug])) {
                cls += ' is-answered';
              }
              return (
                <button
                  key={q.slug}
                  type="button"
                  className={cls}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {isReview
              ? 'Green = correct, amber = incorrect, neutral = skipped.'
              : 'Green = answered, amber = flagged for review, neutral = unanswered.'}
          </div>
        </aside>
      </div>
    </div>
  );
}
