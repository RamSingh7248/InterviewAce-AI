export const VERBAL_QUESTIONS = [
  // === 1. Reading Comprehension ===
  {
    slug: 'verbal-rc-caching',
    section: 'verbal',
    topic: 'Reading Comprehension',
    difficulty: 'Easy',
    order: 1,
    passage: 'Caching keeps frequently requested data in fast memory so applications avoid repeating expensive database queries. While caching cuts latency dramatically, serving stale entries can confuse users when underlying records change rapidly.',
    question: 'According to the passage, what is the main trade-off of using caching?',
    options: [
      'Higher disk usage in exchange for simpler code',
      'Lower latency at the risk of returning outdated data',
      'Stronger security at the cost of slower reads',
      'Unlimited memory usage with zero query savings'
    ],
    correctIndex: 1,
    explanation: 'The passage explicitly contrasts cutting latency dramatically against the risk of serving stale entries.'
  },
  {
    slug: 'verbal-rc-async-work',
    section: 'verbal',
    topic: 'Reading Comprehension',
    difficulty: 'Medium',
    order: 2,
    passage: 'Distributed engineering teams often favor concise written design notes over impromptu calls. Written documents create a searchable record across time zones and force authors to clarify assumptions before consensus is sought. However, high-stakes conflicts usually still resolve faster through a brief synchronous conversation.',
    question: 'What does the author imply about synchronous conversations?',
    options: [
      'They should replace all written documentation',
      'They are never useful for distributed teams',
      'They remain valuable specifically when resolving urgent disagreements',
      'They automatically create searchable archives across time zones'
    ],
    correctIndex: 2,
    explanation: 'The final sentence says high-stakes conflicts usually still resolve faster via a brief synchronous conversation.'
  },
  {
    slug: 'verbal-rc-technical-debt',
    section: 'verbal',
    topic: 'Reading Comprehension',
    difficulty: 'Hard',
    order: 3,
    passage: 'Technical debt is not inherently a failure of discipline; deliberate shortcuts can validate a product hypothesis weeks earlier than a polished architecture. Trouble begins only when teams treat temporary compromises as permanent foundations without budgeting time to repay the complexity interest they accrue.',
    question: 'Which statement best captures the central idea of the passage?',
    options: [
      'Every shortcut indicates careless engineering',
      'Technical debt can be strategic if tracked and intentionally paid down',
      'Teams should always build final architecture before validating ideas',
      'Complexity decreases naturally over time without refactoring'
    ],
    correctIndex: 1,
    explanation: 'The author calls deliberate shortcuts useful for validation and warns that problems arise only when repayment is neglected.'
  },

  // === 2. Grammar ===
  {
    slug: 'verbal-gram-subject-verb',
    section: 'verbal',
    topic: 'Grammar',
    difficulty: 'Easy',
    order: 4,
    question: 'Choose the grammatically correct sentence:',
    options: [
      'The list of deployed services are outdated.',
      'The list of deployed services is outdated.',
      'The list of deployed services were outdated.',
      'The list of deployed services have been outdated.'
    ],
    correctIndex: 1,
    explanation: 'The singular subject is "list" (not "services"), so it requires the singular verb "is".'
  },
  {
    slug: 'verbal-gram-neither-nor',
    section: 'verbal',
    topic: 'Grammar',
    difficulty: 'Medium',
    order: 5,
    question: 'Fill in the blank: Neither the manager nor the engineers ___ notified about the outage.',
    options: ['was', 'were', 'has been', 'is'],
    correctIndex: 1,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("engineers", plural), so "were" is correct.'
  },
  {
    slug: 'verbal-gram-subjunctive',
    section: 'verbal',
    topic: 'Grammar',
    difficulty: 'Hard',
    order: 6,
    question: 'Choose the option that correctly completes the sentence: The security reviewer insisted that every token ___ rotated immediately.',
    options: ['is', 'was', 'be', 'being'],
    correctIndex: 2,
    explanation: 'Verbs of demand/insistence ("insisted that") trigger the bare subjunctive form: "be rotated".'
  },

  // === 3. Vocabulary ===
  {
    slug: 'verbal-vocab-ephemeral',
    section: 'verbal',
    topic: 'Vocabulary',
    difficulty: 'Easy',
    order: 7,
    question: 'Choose the closest synonym for "ephemeral":',
    options: ['Permanent', 'Short-lived', 'Massive', 'Predictable'],
    correctIndex: 1,
    explanation: '"Ephemeral" means lasting for a very short time — synonymous with "short-lived".'
  },
  {
    slug: 'verbal-vocab-pragmatic',
    section: 'verbal',
    topic: 'Vocabulary',
    difficulty: 'Medium',
    order: 8,
    question: 'Choose the best antonym for "pragmatic":',
    options: ['Practical', 'Realistic', 'Idealistic', 'Efficient'],
    correctIndex: 2,
    explanation: '"Pragmatic" focuses on practical outcomes; its opposite among the choices is "idealistic".'
  },
  {
    slug: 'verbal-vocab-mitigate',
    section: 'verbal',
    topic: 'Vocabulary',
    difficulty: 'Hard',
    order: 9,
    question: 'In "The patch helped mitigate the latency spike," the word "mitigate" most nearly means:',
    options: ['Eliminate completely', 'Measure accurately', 'Make less severe', 'Reproduce deliberately'],
    correctIndex: 2,
    explanation: '"Mitigate" means to reduce the severity or impact of something, without necessarily eliminating it completely.'
  },

  // === 4. Sentence Correction ===
  {
    slug: 'verbal-sc-parallelism',
    section: 'verbal',
    topic: 'Sentence Correction',
    difficulty: 'Easy',
    order: 10,
    question: 'Select the best version of the sentence:',
    options: [
      'The role involves designing APIs, writing tests, and to monitor latency.',
      'The role involves designing APIs, writing tests, and monitoring latency.',
      'The role involves to design APIs, writing tests, and monitoring latency.',
      'The role involves designing APIs, write tests, and monitoring latency.'
    ],
    correctIndex: 1,
    explanation: 'Parallel structure requires matching gerund forms: "designing", "writing", and "monitoring".'
  },
  {
    slug: 'verbal-sc-fewer-less',
    section: 'verbal',
    topic: 'Sentence Correction',
    difficulty: 'Medium',
    order: 11,
    question: 'Which sentence uses countable quantifiers properly?',
    options: [
      'The refactor introduced less bugs and fewer downtime.',
      'The refactor introduced fewer bugs and less downtime.',
      'The refactor introduced lesser bugs and fewer downtime.',
      'The refactor introduced less bugs and less downtime.'
    ],
    correctIndex: 1,
    explanation: '"Bugs" is countable ("fewer bugs"), while "downtime" is uncountable ("less downtime").'
  },
  {
    slug: 'verbal-sc-dangling-modifier',
    section: 'verbal',
    topic: 'Sentence Correction',
    difficulty: 'Hard',
    order: 12,
    question: 'Choose the sentence that eliminates the dangling modifier:',
    options: [
      'Running out of memory, the server restart was triggered automatically.',
      'Running out of memory, the report showed that the container failed.',
      'Running out of memory, the container triggered an automatic restart.',
      'Running out of memory, an alert email reached the team.'
    ],
    correctIndex: 2,
    explanation: 'The container is what runs out of memory, so "the container" must immediately follow the introductory participial phrase.'
  },

  // === 5. Para Jumbles ===
  {
    slug: 'verbal-pj-release-cycle',
    section: 'verbal',
    topic: 'Para Jumbles',
    difficulty: 'Easy',
    order: 13,
    question: 'Arrange sentences P–S into the most logical sequence:\nP. Finally, the team rolled out the update to all users.\nQ. First, engineers reproduced the bug locally.\nR. Next, they pushed a fix behind a staging flag.\nS. After staging tests passed, a canary group tried it.',
    options: ['Q-R-S-P', 'R-Q-S-P', 'Q-S-R-P', 'S-Q-R-P'],
    correctIndex: 0,
    explanation: 'Chronological connectors guide the order: First (Q) → Next (R) → After staging tests passed (S) → Finally (P).'
  },
  {
    slug: 'verbal-pj-problem-solution',
    section: 'verbal',
    topic: 'Para Jumbles',
    difficulty: 'Medium',
    order: 14,
    question: 'Arrange sentences P–S into a coherent paragraph:\nP. Consequently, checkout abandonment climbed by 12%.\nQ. During peak sales, unindexed queries slowed product search.\nR. Adding a composite index cut response times by 80%.\nS. Within a week, conversion rates returned to normal.',
    options: ['Q-P-R-S', 'P-Q-R-S', 'Q-R-P-S', 'R-Q-P-S'],
    correctIndex: 0,
    explanation: 'Cause (Q) → negative effect (P) → fix (R) → recovery (S): Q-P-R-S.'
  },
  {
    slug: 'verbal-pj-argument-flow',
    section: 'verbal',
    topic: 'Para Jumbles',
    difficulty: 'Hard',
    order: 15,
    question: 'Arrange sentences P–S into a coherent argument:\nP. Yet even fast hardware cannot rescue an O(n²) loop on huge inputs.\nQ. Upgrading servers is a tempting quick fix for slow jobs.\nR. Replacing the nested loop with a hash map solved the bottleneck permanently.\nS. Doubling CPU cores shaved only seconds off a ten-minute batch run.',
    options: ['Q-P-S-R', 'P-Q-S-R', 'Q-S-P-R', 'S-Q-P-R'],
    correctIndex: 2,
    explanation: 'Introduce tempting idea (Q) → empirical result showing it barely helped (S) → general takeaway (P) → algorithmic solution (R): Q-S-P-R.'
  }
];
