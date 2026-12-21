/**
 * Curated High-Value Questions for Behavioral Interviews (STAR Framework)
 * Total Questions: 10
 */

const BASE_LEVELS = ['internship', 'fresher', 'junior', 'mid', 'senior'];
const BASE_MODES = ['mixed', 'scenario', 'role_specific'];

export const BEHAVIORAL_QUESTIONS = [
  {
    category: 'Behavioral',
    topic: 'Conflict Resolution & Collaboration',
    subtopic: 'Disagreeing Constructively',
    question: 'Tell me about a time you disagreed with a teammate or manager on a technical decision. How did you handle it and what was the outcome?',
    questionText: 'Tell me about a time you disagreed with a teammate or manager on a technical decision. How did you handle it and what was the outcome?',
    idealAnswer: 'Use the STAR format. Briefly set the context (Situation) and your responsibility (Task). Focus on Actions: listening first to understand the other perspective, framing the debate around objective metrics/trade-offs (latency, maintainability, delivery risk), proposing a small experiment or prototype, and committing cleanly to the team decision. Quantify the Outcome and state what you learned about collaborative decision-making.',
    referenceAnswer: 'Use the STAR format. Briefly set the context (Situation) and your responsibility (Task). Focus on Actions: listening first to understand the other perspective, framing the debate around objective metrics/trade-offs (latency, maintainability, delivery risk), proposing a small experiment or prototype, and committing cleanly to the team decision. Quantify the Outcome and state what you learned about collaborative decision-making.',
    keyPoints: [
      'Framed clearly with Situation, Task, Action, and Result (STAR)',
      'Grounded the disagreement in objective criteria and user/business impact rather than ego',
      'Demonstrated active listening and willingness to align once a decision was made',
      'Shared a concrete outcome and personal reflection'
    ],
    expectedKeyPoints: [
      'Framed clearly with Situation, Task, Action, and Result (STAR)',
      'Grounded the disagreement in objective criteria and user/business impact rather than ego',
      'Demonstrated active listening and willingness to align once a decision was made',
      'Shared a concrete outcome and personal reflection'
    ],
    followUps: ['What would you do differently if that disagreement happened again under a tighter deadline?'],
    suggestedFollowUps: ['What would you do differently if that disagreement happened again under a tighter deadline?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 5,
    tags: ['behavioral', 'star', 'conflict-resolution', 'collaboration']
  },
  {
    category: 'Behavioral',
    topic: 'Ownership & Accountability',
    subtopic: 'Mistakes & Failure Recovery',
    question: 'Describe a time you made a mistake that affected users, a release, or your team. How did you take ownership and prevent it from happening again?',
    questionText: 'Describe a time you made a mistake that affected users, a release, or your team. How did you take ownership and prevent it from happening again?',
    idealAnswer: 'Choose a genuine, non-trivial mistake. Own it directly without blaming others. Detail how you mitigated immediate impact, communicated transparently with stakeholders, ran a blameless root-cause review, and built a concrete safeguard (automated test, feature flag, alerting, or checklist) that eliminated that failure class.',
    referenceAnswer: 'Choose a genuine, non-trivial mistake. Own it directly without blaming others. Detail how you mitigated immediate impact, communicated transparently with stakeholders, ran a blameless root-cause review, and built a concrete safeguard (automated test, feature flag, alerting, or checklist) that eliminated that failure class.',
    keyPoints: [
      'Took direct accountability without shifting blame',
      'Prioritized rapid mitigation and clear stakeholder communication',
      'Identified root cause rather than just patching symptoms',
      'Introduced systemic prevention (tests, monitoring, process guardrails)'
    ],
    expectedKeyPoints: [
      'Took direct accountability without shifting blame',
      'Prioritized rapid mitigation and clear stakeholder communication',
      'Identified root cause rather than just patching symptoms',
      'Introduced systemic prevention (tests, monitoring, process guardrails)'
    ],
    followUps: ['How did your team respond when you surfaced the issue?'],
    suggestedFollowUps: ['How did your team respond when you surfaced the issue?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 5,
    tags: ['behavioral', 'ownership', 'accountability', 'failure']
  },
  {
    category: 'Behavioral',
    topic: 'Ambiguity & Prioritization',
    subtopic: 'Competing Deadlines',
    question: 'Give an example of a time you had multiple urgent priorities with limited time. How did you decide what to work on first and communicate trade-offs?',
    questionText: 'Give an example of a time you had multiple urgent priorities with limited time. How did you decide what to work on first and communicate trade-offs?',
    idealAnswer: 'Explain how you evaluated tasks by impact, urgency, dependencies, and risk. Highlight proactive alignment with stakeholders before slipping any deadline, negotiating scope cleanly (MVP vs follow-up), and delivering measurably on the highest-impact items.',
    referenceAnswer: 'Explain how you evaluated tasks by impact, urgency, dependencies, and risk. Highlight proactive alignment with stakeholders before slipping any deadline, negotiating scope cleanly (MVP vs follow-up), and delivering measurably on the highest-impact items.',
    keyPoints: [
      'Used explicit prioritization criteria (impact, risk, dependencies, effort)',
      'Communicated trade-offs early instead of waiting until deadlines passed',
      'Negotiated scope pragmatically to protect quality and core outcomes',
      'Quantified the delivery result'
    ],
    expectedKeyPoints: [
      'Used explicit prioritization criteria (impact, risk, dependencies, effort)',
      'Communicated trade-offs early instead of waiting until deadlines passed',
      'Negotiated scope pragmatically to protect quality and core outcomes',
      'Quantified the delivery result'
    ],
    followUps: ['Which task did you push back on or defer, and how did stakeholders react?'],
    suggestedFollowUps: ['Which task did you push back on or defer, and how did stakeholders react?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'prioritization', 'ambiguity', 'time-management']
  },
  {
    category: 'Behavioral',
    topic: 'Leadership & Influence',
    subtopic: 'Driving Alignment Without Authority',
    question: 'Tell me about a time you influenced a team or stakeholder to adopt a better approach even though you were not the formal decision-maker.',
    questionText: 'Tell me about a time you influenced a team or stakeholder to adopt a better approach even though you were not the formal decision-maker.',
    idealAnswer: 'Show how you diagnosed pain points, gathered evidence (metrics, customer quotes, prototypes), tailored your message to stakeholder goals, addressed objections collaboratively, and measured adoption/impact afterward.',
    referenceAnswer: 'Show how you diagnosed pain points, gathered evidence (metrics, customer quotes, prototypes), tailored your message to stakeholder goals, addressed objections collaboratively, and measured adoption/impact afterward.',
    keyPoints: [
      'Built credibility through evidence, data, or a small proof-of-concept',
      'Addressed stakeholder concerns instead of pushing blindly',
      'Demonstrated measurable adoption or team improvement'
    ],
    expectedKeyPoints: [
      'Built credibility through evidence, data, or a small proof-of-concept',
      'Addressed stakeholder concerns instead of pushing blindly',
      'Demonstrated measurable adoption or team improvement'
    ],
    followUps: ['What resistance did you encounter and how did you address it?'],
    suggestedFollowUps: ['What resistance did you encounter and how did you address it?'],
    difficulty: 'Hard',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'leadership', 'influence']
  },
  {
    category: 'Behavioral',
    topic: 'Receiving Feedback & Growth',
    subtopic: 'Constructive Criticism',
    question: 'Share a time you received critical feedback that was difficult to hear. How did you respond and what changed as a result?',
    questionText: 'Share a time you received critical feedback that was difficult to hear. How did you respond and what changed as a result?',
    idealAnswer: 'Show emotional maturity: pausing defensive reactions, asking clarifying questions with concrete examples, creating an action plan, seeking follow-up feedback, and demonstrating lasting behavioral improvement.',
    referenceAnswer: 'Show emotional maturity: pausing defensive reactions, asking clarifying questions with concrete examples, creating an action plan, seeking follow-up feedback, and demonstrating lasting behavioral improvement.',
    keyPoints: [
      'Listened non-defensively and asked clarifying follow-up questions',
      'Translated feedback into concrete repeatable actions',
      'Followed up to confirm visible improvement'
    ],
    expectedKeyPoints: [
      'Listened non-defensively and asked clarifying follow-up questions',
      'Translated feedback into concrete repeatable actions',
      'Followed up to confirm visible improvement'
    ],
    followUps: ['How do you actively seek feedback today?'],
    suggestedFollowUps: ['How do you actively seek feedback today?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'feedback', 'growth-mindset']
  },
  {
    category: 'Behavioral',
    topic: 'Customer Focus & Impact',
    subtopic: 'Going Beyond Requirements',
    question: 'Tell me about a project where you went beyond the written specification to solve a deeper user or business problem.',
    questionText: 'Tell me about a project where you went beyond the written specification to solve a deeper user or business problem.',
    idealAnswer: 'Describe how you observed user friction, quantified the issue, proposed a lightweight high-leverage solution, balanced scope carefully so core delivery stayed on schedule, and measured real user outcomes.',
    referenceAnswer: 'Describe how you observed user friction, quantified the issue, proposed a lightweight high-leverage solution, balanced scope carefully so core delivery stayed on schedule, and measured real user outcomes.',
    keyPoints: [
      'Connected engineering effort directly to user pain or business metrics',
      'Maintained discipline around scope and delivery timelines',
      'Quantified before/after impact'
    ],
    expectedKeyPoints: [
      'Connected engineering effort directly to user pain or business metrics',
      'Maintained discipline around scope and delivery timelines',
      'Quantified before/after impact'
    ],
    followUps: ['How did you validate that the extra work actually helped users?'],
    suggestedFollowUps: ['How did you validate that the extra work actually helped users?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'customer-focus', 'impact']
  },
  {
    category: 'Behavioral',
    topic: 'Tight Deadlines & Execution',
    subtopic: 'Delivering Under Pressure',
    question: 'Describe the most challenging deadline you faced and how you managed execution quality without burning out the team.',
    questionText: 'Describe the most challenging deadline you faced and how you managed execution quality without burning out the team.',
    idealAnswer: 'Explain how you broke down work into milestones, cut non-essential scope collaboratively, de-risked critical paths early, communicated daily blockers, and protected essential testing/rollout safety.',
    referenceAnswer: 'Explain how you broke down work into milestones, cut non-essential scope collaboratively, de-risked critical paths early, communicated daily blockers, and protected essential testing/rollout safety.',
    keyPoints: [
      'Decomposed work and tracked critical-path risks early',
      'Negotiated scope instead of dropping core quality safeguards',
      'Delivered on time with sustainable collaboration'
    ],
    expectedKeyPoints: [
      'Decomposed work and tracked critical-path risks early',
      'Negotiated scope instead of dropping core quality safeguards',
      'Delivered on time with sustainable collaboration'
    ],
    followUps: ['If you noticed slippage halfway through, how did you recalibrate?'],
    suggestedFollowUps: ['If you noticed slippage halfway through, how did you recalibrate?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'execution', 'deadlines']
  },
  {
    category: 'Behavioral',
    topic: 'Mentoring & Teamwork',
    subtopic: 'Helping Others Succeed',
    question: 'Tell me about a time you helped a teammate or junior peer get unstuck or grow a key skill.',
    questionText: 'Tell me about a time you helped a teammate or junior peer get unstuck or grow a key skill.',
    idealAnswer: 'Focus on coaching rather than taking over: pairing, asking guiding questions, sharing clear documentation or mental models, creating a safe environment to ask questions, and noting how they became independent afterward.',
    referenceAnswer: 'Focus on coaching rather than taking over: pairing, asking guiding questions, sharing clear documentation or mental models, creating a safe environment to ask questions, and noting how they became independent afterward.',
    keyPoints: [
      'Coached for long-term autonomy instead of simply rewriting their work',
      'Adapted explanation style to the peer’s context',
      'Shared outcome showing growth or faster team velocity'
    ],
    expectedKeyPoints: [
      'Coached for long-term autonomy instead of simply rewriting their work',
      'Adapted explanation style to the peer’s context',
      'Shared outcome showing growth or faster team velocity'
    ],
    followUps: ['What did teaching them reveal about your own understanding?'],
    suggestedFollowUps: ['What did teaching them reveal about your own understanding?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 3,
    tags: ['behavioral', 'mentoring', 'teamwork']
  },
  {
    category: 'Behavioral',
    topic: 'Working Through Ambiguity',
    subtopic: 'Unclear Requirements',
    question: 'Tell me about a time you had to start building something when requirements were incomplete or kept changing.',
    questionText: 'Tell me about a time you had to start building something when requirements were incomplete or kept changing.',
    idealAnswer: 'Detail how you separated confirmed constraints from assumptions, asked targeted clarifying questions, designed modular seams that could flex cleanly, delivered an early demo to surface hidden expectations, and iterated safely.',
    referenceAnswer: 'Detail how you separated confirmed constraints from assumptions, asked targeted clarifying questions, designed modular seams that could flex cleanly, delivered an early demo to surface hidden expectations, and iterated safely.',
    keyPoints: [
      'Made assumptions explicit and validated them with stakeholders quickly',
      'Used iterative demos to reduce rework from changing specs',
      'Maintained clean boundaries without over-engineering'
    ],
    expectedKeyPoints: [
      'Made assumptions explicit and validated them with stakeholders quickly',
      'Used iterative demos to reduce rework from changing specs',
      'Maintained clean boundaries without over-engineering'
    ],
    followUps: ['How did you prevent scope creep while staying flexible?'],
    suggestedFollowUps: ['How did you prevent scope creep while staying flexible?'],
    difficulty: 'Hard',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'ambiguity', 'adaptability']
  },
  {
    category: 'Behavioral',
    topic: 'Learning Quickly',
    subtopic: 'Ramp-Up on Unfamiliar Tech',
    question: 'Describe a situation where you had to learn an unfamiliar technology, domain, or codebase quickly to deliver a result.',
    questionText: 'Describe a situation where you had to learn an unfamiliar technology, domain, or codebase quickly to deliver a result.',
    idealAnswer: 'Highlight a deliberate learning strategy: reading core docs/architecture tests, building a tiny working vertical slice, asking high-signal questions to domain experts, documenting gotchas for the next engineer, and delivering the task on time.',
    referenceAnswer: 'Highlight a deliberate learning strategy: reading core docs/architecture tests, building a tiny working vertical slice, asking high-signal questions to domain experts, documenting gotchas for the next engineer, and delivering the task on time.',
    keyPoints: [
      'Structured rapid learning around the critical path instead of reading aimlessly',
      'Verified understanding early with a working slice or tests',
      'Shared documentation back with the team'
    ],
    expectedKeyPoints: [
      'Structured rapid learning around the critical path instead of reading aimlessly',
      'Verified understanding early with a working slice or tests',
      'Shared documentation back with the team'
    ],
    followUps: ['What mistake did you catch early while ramping up?'],
    suggestedFollowUps: ['What mistake did you catch early while ramping up?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['behavioral', 'learning-agility', 'ramp-up']
  }
];
