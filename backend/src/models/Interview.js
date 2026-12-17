import mongoose from 'mongoose';

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    output: { type: String, default: '' },
    explanation: { type: String, default: '' }
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    overallScore: { type: Number, min: 0, max: 10 },
    score: { type: Number, min: 0, max: 10 },
    score100: { type: Number, min: 0, max: 100 },
    evaluationStatus: {
      type: String,
      enum: ['pending', 'evaluating', 'evaluated', 'empty', 'skipped', 'too_short', 'failed']
    },
    verdict: {
      type: String,
      enum: ['correct', 'partially_correct', 'incorrect', 'unclear', 'empty']
    }
  },
  { _id: false, strict: false }
);

const dimensionScoresSchema = new mongoose.Schema(
  {
    technicalAccuracy: { type: Number, min: 0, max: 10 },
    completeness: { type: Number, min: 0, max: 10 },
    depth: { type: Number, min: 0, max: 10 },
    clarity: { type: Number, min: 0, max: 10 },
    communication: { type: Number, min: 0, max: 10 }
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
      trim: true,
      default: () => new mongoose.Types.ObjectId().toString()
    },
    questionText: {
      type: String,
      required: true,
      trim: true
    },
    normalizedText: {
      type: String,
      default: '',
      trim: true
    },
    order: {
      type: Number,
      default: 0
    },
    category: {
      type: String,
      required: true
    },
    topic: {
      type: String,
      default: '',
      trim: true
    },
    subtopic: {
      type: String,
      default: '',
      trim: true
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    questionType: {
      type: String,
      enum: ['conceptual', 'coding', 'sql', 'debugging', 'scenario', 'output_prediction', 'system_design'],
      default: 'conceptual'
    },
    sequenceOrder: {
      type: Number,
      default: 1
    },
    learningStage: {
      type: String,
      default: 'Core Concepts'
    },
    interviewRelevanceLabel: {
      type: String,
      default: 'Common interview topic'
    },
    stepByStepExplanation: {
      type: String,
      default: '',
      trim: true
    },
    practicalExample: {
      type: String,
      default: '',
      trim: true
    },
    commonMistakes: [{
      type: String,
      trim: true
    }],
    timeComplexity: {
      type: String,
      default: '',
      trim: true
    },
    spaceComplexity: {
      type: String,
      default: '',
      trim: true
    },
    suggestedFollowUps: [{
      type: String,
      trim: true
    }],
    followUpQuestionIds: [{
      type: String,
      trim: true
    }],
    expectedKeyPoints: [{
      type: String,
      trim: true
    }],
    referenceAnswer: {
      type: String,
      default: '',
      trim: true
    },
    hints: [{
      type: String,
      trim: true
    }],
    codingDetails: {
      slug: { type: String, default: '' },
      problemTitle: { type: String, default: '' },
      constraints: [{ type: String }],
      examples: [exampleSchema],
      sampleTestCases: [{ input: { type: String, default: '' }, expectedOutput: { type: String, default: '' } }],
      hiddenTestCases: [{ input: { type: String, default: '' }, expectedOutput: { type: String, default: '' } }],
      starterCode: {
        javascript: { type: String, default: '' },
        python: { type: String, default: '' },
        java: { type: String, default: '' },
        cpp: { type: String, default: '' }
      },
      hintsRevealed: { type: Number, default: 0 }
    },
    userAnswer: {
      type: String,
      default: '',
      trim: true
    },
    isAnswered: {
      type: Boolean,
      default: false
    },
    isAdaptiveFollowUp: {
      type: Boolean,
      default: false
    },
    isFollowUp: {
      type: Boolean,
      default: false
    },
    interviewerReaction: {
      type: String,
      default: '',
      trim: true
    },
    adaptiveReason: {
      type: String,
      default: '',
      trim: true
    },
    parentQuestionId: {
      type: String,
      default: null,
      trim: true
    },
    followUpStrategy: {
      type: String,
      enum: ['deepen', 'probe_gap', 'diagnostic', 'clarify', 'scaffold', 'none'],
      default: 'none'
    },
    startedAt: {
      type: Date
    },
    submittedAt: {
      type: Date
    },
    timeSpentSeconds: {
      type: Number,
      default: 0
    },
    evaluation: { type: evaluationSchema, default: undefined },
    voiceMetrics: {
      wpm: { type: Number, default: 0 },
      wordsCount: { type: Number, default: 0 },
      durationSeconds: { type: Number, default: 0 },
      fillerWordsCount: { type: Number, default: 0 },
      fillerWords: [{ type: String }],
      pauseCount: { type: Number, default: 0 },
      paceAssessment: { type: String, default: '' },
      clarityTip: { type: String, default: '' }
    }
  },
  { _id: true }
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    voiceMode: {
      type: Boolean,
      default: false
    },
    category: {
      type: String,
      required: [true, 'Interview category is required'],
      trim: true
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    adaptiveMode: {
      type: Boolean,
      default: true
    },
    focusWeakAreas: {
      type: Boolean,
      default: false
    },
    currentDifficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    consecutiveStrongAnswers: {
      type: Number,
      default: 0
    },
    consecutiveWeakAnswers: {
      type: Number,
      default: 0
    },
    interviewerReactions: [{
      questionIndex: { type: Number },
      reactionText: { type: String, default: '' },
      tone: { type: String, default: 'General Tech' },
      timestamp: { type: Date, default: Date.now }
    }],
    topic: {
      type: String,
      default: '',
      trim: true
    },
    targetRole: {
      type: String,
      default: 'Software Engineer',
      trim: true
    },
    interviewMode: {
      type: String,
      default: 'mixed',
      trim: true
    },
    companyStyle: {
      type: String,
      default: 'General Tech',
      trim: true
    },
    experienceLevel: {
      type: String,
      default: 'fresher',
      trim: true
    },
    language: {
      type: String,
      default: 'en-US',
      trim: true
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: [1, 'At least 1 question is required'],
      max: [10, 'Maximum 10 questions per session']
    },
    currentQuestionIndex: {
      type: Number,
      default: 0
    },
    mode: {
      type: String,
      enum: ['ai', 'demo', 'hybrid', 'coding'],
      default: 'demo'
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
      index: true
    },
    sessionState: {
      type: String,
      enum: ['active', 'evaluating', 'awaiting_answer', 'completed', 'failed'],
      default: 'awaiting_answer',
      index: true
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    timedMode: {
      type: Boolean,
      default: false
    },
    timeLimitPerQuestion: {
      type: Number,
      default: 0 // 0 = untimed mode, >0 = seconds per question
    },
    currentQuestionStartedAt: {
      type: Date,
      default: Date.now
    },
    askedQuestionIds: [{
      type: String
    }],
    askedQuestionTexts: [{
      type: String
    }],
    historyReset: {
      type: Boolean,
      default: false
    },
    historyResetMessage: {
      type: String,
      default: '',
      trim: true
    },
    isEvaluating: {
      type: Boolean,
      default: false
    },
    conversationHistory: [{
      role: {
        type: String,
        enum: ['interviewer', 'candidate'],
        required: true
      },
      questionId: { type: String, default: '' },
      questionText: { type: String, default: '' },
      answerText: { type: String, default: '' },
      verdict: { type: String, default: '' },
      score: { type: Number, default: 0 },
      timestamp: { type: Date, default: Date.now }
    }],
    questions: [questionSchema],
    finalScore: {
      type: Number,
      min: 0,
      max: 100
    },
    feedbackSummary: {
      type: String,
      default: ''
    },
    dimensionScores: { type: dimensionScoresSchema, default: undefined },
    topStrengths: [{
      type: String,
      trim: true
    }],
    topWeaknesses: [{
      type: String,
      trim: true
    }],
    completedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Indexes for faster lookups & deduplication
interviewSchema.index({ userId: 1, createdAt: -1 });
interviewSchema.index({ userId: 1, status: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
