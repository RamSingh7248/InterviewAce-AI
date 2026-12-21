/**
 * Curated High-Value Questions for HR & Culture-Fit Interviews
 * Total Questions: 10
 */

const BASE_LEVELS = ['internship', 'fresher', 'junior', 'mid', 'senior'];
const BASE_MODES = ['mixed', 'role_specific'];

export const HR_QUESTIONS = [
  {
    category: 'HR',
    topic: 'Introduction & Background',
    subtopic: 'Elevator Pitch',
    question: 'Tell me about yourself and what led you to apply for this role.',
    questionText: 'Tell me about yourself and what led you to apply for this role.',
    idealAnswer: 'Keep it concise (60–90 seconds) using Present → Past → Future: your current focus/strengths, 1–2 relevant achievements or projects with concrete impact, and why this specific role/company is the natural next step.',
    referenceAnswer: 'Keep it concise (60–90 seconds) using Present → Past → Future: your current focus/strengths, 1–2 relevant achievements or projects with concrete impact, and why this specific role/company is the natural next step.',
    keyPoints: [
      'Structured concisely around relevant engineering experience (Present, Past, Future)',
      'Highlighted 1–2 concrete achievements or projects rather than reading the resume line by line',
      'Connected personal motivation clearly to the target role'
    ],
    expectedKeyPoints: [
      'Structured concisely around relevant engineering experience (Present, Past, Future)',
      'Highlighted 1–2 concrete achievements or projects rather than reading the resume line by line',
      'Connected personal motivation clearly to the target role'
    ],
    followUps: ['Which single project are you most proud of and why?'],
    suggestedFollowUps: ['Which single project are you most proud of and why?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 5,
    tags: ['hr', 'introduction', 'communication']
  },
  {
    category: 'HR',
    topic: 'Motivation & Role Alignment',
    subtopic: 'Company Interest',
    question: 'Why do you want to join our company, and what excites you most about this position?',
    questionText: 'Why do you want to join our company, and what excites you most about this position?',
    idealAnswer: 'Pair genuine research about the company’s product, engineering challenges, or mission with how your strengths add immediate value and the growth path you want to build there.',
    referenceAnswer: 'Pair genuine research about the company’s product, engineering challenges, or mission with how your strengths add immediate value and the growth path you want to build there.',
    keyPoints: [
      'Referenced specific company product, scale, or mission details rather than generic praise',
      'Matched own skills directly to role responsibilities',
      'Expressed authentic long-term enthusiasm'
    ],
    expectedKeyPoints: [
      'Referenced specific company product, scale, or mission details rather than generic praise',
      'Matched own skills directly to role responsibilities',
      'Expressed authentic long-term enthusiasm'
    ],
    followUps: ['What kind of team culture helps you do your best work?'],
    suggestedFollowUps: ['What kind of team culture helps you do your best work?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 5,
    tags: ['hr', 'motivation', 'culture-fit']
  },
  {
    category: 'HR',
    topic: 'Self-Awareness & Growth',
    subtopic: 'Strengths & Weaknesses',
    question: 'What are your greatest strengths and one real area of weakness you are actively working to improve?',
    questionText: 'What are your greatest strengths and one real area of weakness you are actively working to improve?',
    idealAnswer: 'Back each strength with brief evidence. For the weakness, pick a genuine, non-disqualifying skill gap (not a cliché like "I work too hard"), explain its impact, and describe concrete steps you are taking to improve it.',
    referenceAnswer: 'Back each strength with brief evidence. For the weakness, pick a genuine, non-disqualifying skill gap (not a cliché like "I work too hard"), explain its impact, and describe concrete steps you are taking to improve it.',
    keyPoints: [
      'Substantiated strengths with concrete examples',
      'Shared an authentic weakness without disguising a strength',
      'Described measurable habits or actions being taken to improve'
    ],
    expectedKeyPoints: [
      'Substantiated strengths with concrete examples',
      'Shared an authentic weakness without disguising a strength',
      'Described measurable habits or actions being taken to improve'
    ],
    followUps: ['How would a close teammate describe your working style?'],
    suggestedFollowUps: ['How would a close teammate describe your working style?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 5,
    tags: ['hr', 'self-awareness', 'strengths', 'weaknesses']
  },
  {
    category: 'HR',
    topic: 'Career Trajectory',
    subtopic: '3–5 Year Goals',
    question: 'Where do you see your career heading over the next three to five years?',
    questionText: 'Where do you see your career heading over the next three to five years?',
    idealAnswer: 'Balance ambition with realism: focus on mastering core craft and delivering impact in the first year, expanding ownership and mentorship in years two to three, and aligning your desired path with opportunities the company offers.',
    referenceAnswer: 'Balance ambition with realism: focus on mastering core craft and delivering impact in the first year, expanding ownership and mentorship in years two to three, and aligning your desired path with opportunities the company offers.',
    keyPoints: [
      'Outlines realistic near-term mastery before longer-term leadership or specialization',
      'Aligns personal growth with the role and company trajectory',
      'Demonstrates continuous learning orientation'
    ],
    expectedKeyPoints: [
      'Outlines realistic near-term mastery before longer-term leadership or specialization',
      'Aligns personal growth with the role and company trajectory',
      'Demonstrates continuous learning orientation'
    ],
    followUps: ['What skills do you want to build most in your first 6 months?'],
    suggestedFollowUps: ['What skills do you want to build most in your first 6 months?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 4,
    tags: ['hr', 'career-goals', 'ambition']
  },
  {
    category: 'HR',
    topic: 'Work Style & Communication',
    subtopic: 'Collaboration Preferences',
    question: 'How do you manage stress, changing priorities, and competing feedback during busy product cycles?',
    questionText: 'How do you manage stress, changing priorities, and competing feedback during busy product cycles?',
    idealAnswer: 'Mention calm triage: writing down tasks, confirming priorities with stakeholders, breaking work into small shippable checkpoints, protecting focused blocks, and communicating risks early rather than absorbing them silently.',
    referenceAnswer: 'Mention calm triage: writing down tasks, confirming priorities with stakeholders, breaking work into small shippable checkpoints, protecting focused blocks, and communicating risks early rather than absorbing them silently.',
    keyPoints: [
      'Uses structured organization and proactive communication under pressure',
      'Clarifies true priorities rather than rushing everything blindly',
      'Shares a concrete example of staying composed'
    ],
    expectedKeyPoints: [
      'Uses structured organization and proactive communication under pressure',
      'Clarifies true priorities rather than rushing everything blindly',
      'Shares a concrete example of staying composed'
    ],
    followUps: ['How do you spot early signs of burnout for yourself?'],
    suggestedFollowUps: ['How do you spot early signs of burnout for yourself?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 4,
    tags: ['hr', 'stress-management', 'communication']
  },
  {
    category: 'HR',
    topic: 'Role Transition',
    subtopic: 'Reason for Leaving / Next Step',
    question: 'What are you looking for in your next role, and why are you exploring opportunities now?',
    questionText: 'What are you looking for in your next role, and why are you exploring opportunities now?',
    idealAnswer: 'Stay positive and forward-looking. Avoid criticizing current/past employers or professors. Emphasize growth, broader technical ownership, stronger mentorship, or alignment with the problems this team solves.',
    referenceAnswer: 'Stay positive and forward-looking. Avoid criticizing current/past employers or professors. Emphasize growth, broader technical ownership, stronger mentorship, or alignment with the problems this team solves.',
    keyPoints: [
      'Remained respectful and professional about past teams/roles',
      'Framed the move around growth and alignment rather than frustration',
      'Connected criteria directly to what this role provides'
    ],
    expectedKeyPoints: [
      'Remained respectful and professional about past teams/roles',
      'Framed the move around growth and alignment rather than frustration',
      'Connected criteria directly to what this role provides'
    ],
    followUps: ['What would make you choose one offer over another?'],
    suggestedFollowUps: ['What would make you choose one offer over another?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 4,
    tags: ['hr', 'transition', 'professionalism']
  },
  {
    category: 'HR',
    topic: 'Compensation & Logistics',
    subtopic: 'Salary Expectations',
    question: 'What are your compensation expectations for this position?',
    questionText: 'What are your compensation expectations for this position?',
    idealAnswer: 'Stay grounded in market research for the role, level, and location. Provide a thoughtful range or express openness to discussing total compensation (base, bonus, equity, learning budget) once scope and fit are clear.',
    referenceAnswer: 'Stay grounded in market research for the role, level, and location. Provide a thoughtful range or express openness to discussing total compensation (base, bonus, equity, learning budget) once scope and fit are clear.',
    keyPoints: [
      'Anchored answer in market benchmarks for role/level/location',
      'Considered total compensation rather than only one number',
      'Maintained collaborative, flexible tone'
    ],
    expectedKeyPoints: [
      'Anchored answer in market benchmarks for role/level/location',
      'Considered total compensation rather than only one number',
      'Maintained collaborative, flexible tone'
    ],
    followUps: ['Are you evaluating total package including benefits and growth opportunities?'],
    suggestedFollowUps: ['Are you evaluating total package including benefits and growth opportunities?'],
    difficulty: 'Medium',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 4,
    tags: ['hr', 'compensation', 'negotiation']
  },
  {
    category: 'HR',
    topic: 'Workplace Flexibility',
    subtopic: 'Hybrid / Remote / Relocation',
    question: 'Are you comfortable with our work arrangement (onsite, hybrid, or remote) and potential relocation or timezone overlap?',
    questionText: 'Are you comfortable with our work arrangement (onsite, hybrid, or remote) and potential relocation or timezone overlap?',
    idealAnswer: 'Give a direct, honest answer about availability, relocation timeline, or remote collaboration habits (written updates, overlap hours, reliability). Flag genuine constraints respectfully upfront.',
    referenceAnswer: 'Give a direct, honest answer about availability, relocation timeline, or remote collaboration habits (written updates, overlap hours, reliability). Flag genuine constraints respectfully upfront.',
    keyPoints: [
      'Answered clearly and honestly without vague hedging',
      'Demonstrated thoughtful habits for effective hybrid/remote collaboration',
      'Stated practical timeline expectations transparently'
    ],
    expectedKeyPoints: [
      'Answered clearly and honestly without vague hedging',
      'Demonstrated thoughtful habits for effective hybrid/remote collaboration',
      'Stated practical timeline expectations transparently'
    ],
    followUps: ['What practices keep you productive across async communication?'],
    suggestedFollowUps: ['What practices keep you productive across async communication?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 3,
    tags: ['hr', 'logistics', 'remote-work']
  },
  {
    category: 'HR',
    topic: 'Ethics & Values',
    subtopic: 'Integrity & Respect',
    question: 'What would you do if you noticed a colleague cutting corners on security or misrepresenting progress in a status update?',
    questionText: 'What would you do if you noticed a colleague cutting corners on security or misrepresenting progress in a status update?',
    idealAnswer: 'Show integrity paired with empathy: verify facts calmly, speak privately with the colleague first to understand context and encourage correction, escalate appropriately if user safety or data security remains at risk, and document decisions objectively.',
    referenceAnswer: 'Show integrity paired with empathy: verify facts calmly, speak privately with the colleague first to understand context and encourage correction, escalate appropriately if user safety or data security remains at risk, and document decisions objectively.',
    keyPoints: [
      'Balanced professional empathy with firm ethical/security boundaries',
      'Gathered facts objectively before acting',
      'Escalated cleanly when user trust or security remained at risk'
    ],
    expectedKeyPoints: [
      'Balanced professional empathy with firm ethical/security boundaries',
      'Gathered facts objectively before acting',
      'Escalated cleanly when user trust or security remained at risk'
    ],
    followUps: ['How do you give tough feedback privately while keeping trust intact?'],
    suggestedFollowUps: ['How do you give tough feedback privately while keeping trust intact?'],
    difficulty: 'Hard',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'scenario',
    questionType: 'scenario',
    importance: 4,
    tags: ['hr', 'ethics', 'integrity']
  },
  {
    category: 'HR',
    topic: 'Candidate Engagement',
    subtopic: 'Questions for the Interviewer',
    question: 'What thoughtful questions would you ask the hiring manager or HR interviewer at the end of the interview?',
    questionText: 'What thoughtful questions would you ask the hiring manager or HR interviewer at the end of the interview?',
    idealAnswer: 'Ask 2–3 high-signal questions showing curiosity and ownership: e.g., what success looks like in the first 90 days, current technical or team challenges, how feedback/growth reviews work, and next steps in the interview timeline.',
    referenceAnswer: 'Ask 2–3 high-signal questions showing curiosity and ownership: e.g., what success looks like in the first 90 days, current technical or team challenges, how feedback/growth reviews work, and next steps in the interview timeline.',
    keyPoints: [
      'Prepared role-specific questions about impact, success metrics, and team challenges',
      'Asked about growth/feedback culture rather than only perks',
      'Confirmed clear next steps professionally'
    ],
    expectedKeyPoints: [
      'Prepared role-specific questions about impact, success metrics, and team challenges',
      'Asked about growth/feedback culture rather than only perks',
      'Confirmed clear next steps professionally'
    ],
    followUps: ['Which factor matters most to you when choosing your next team?'],
    suggestedFollowUps: ['Which factor matters most to you when choosing your next team?'],
    difficulty: 'Easy',
    levels: BASE_LEVELS,
    experienceLevels: BASE_LEVELS,
    modes: BASE_MODES,
    interviewModes: BASE_MODES,
    type: 'conceptual',
    questionType: 'conceptual',
    importance: 4,
    tags: ['hr', 'engagement', 'closing']
  }
];
