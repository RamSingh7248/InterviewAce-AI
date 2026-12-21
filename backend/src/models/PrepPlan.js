import mongoose from 'mongoose';

const studyNotesSchema = new mongoose.Schema({
  keyPoints: [{ type: String }],
  idealAnswerSnippet: { type: String, default: '' },
  suggestedResources: [{ type: String }] // Resource names only, e.g. "Effective Java by Joshua Bloch"
}, { _id: false });

const planTaskSchema = new mongoose.Schema({
  taskId: { type: String, required: true },
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['diagnostic', 'study', 'practice_mock', 'coding', 'revision', 'aptitude'],
    required: true
  },
  category: { type: String, default: '' },
  topic: { type: String, default: '' },
  estimatedMinutes: { type: Number, default: 30, min: 5, max: 480 },
  actualMinutes: { type: Number, default: 0, min: 0, max: 600 },
  isCompleted: { type: Boolean, default: false },
  completedAt: { type: Date },
  rescheduledFromDay: { type: Number, default: null },
  isCustom: { type: Boolean, default: false },
  targetScore: { type: Number, default: 70 },
  actualScore: { type: Number },
  deepLink: { type: String, default: '' },
  studyNotes: studyNotesSchema
}, { _id: false });

const planDaySchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true },
  date: { type: Date, required: true },
  theme: { type: String, default: '' },
  isLightDay: { type: Boolean, default: false },
  tasks: [planTaskSchema]
}, { _id: false });

const prepPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  goal: { type: String, default: 'Software Engineering Interview Prep' },
  targetRole: { type: String, required: true },
  level: { type: String, default: 'fresher' },
  durationDays: { type: Number, min: 3, max: 90, default: 14 },
  targetDate: { type: Date, default: null },
  dailyMinutes: { type: Number, min: 15, max: 480, default: 60 },
  selectedTopics: { type: [String], default: [] },
  preferredSchedule: {
    type: String,
    enum: ['daily', 'weekdays', 'weekends', 'custom'],
    default: 'daily'
  },
  studyDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
  preferredSlot: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'night'],
    default: 'evening'
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'abandoned'],
    default: 'active'
  },
  startDate: { type: Date, default: Date.now },
  days: [planDaySchema],
  streakCount: { type: Number, default: 0 },
  activityDates: { type: [Date], default: [] },
  lastActivityDate: { type: Date },
  progressPercentage: { type: Number, default: 0 },
  replanCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

prepPlanSchema.methods.calculateProgress = function () {
  let total = 0;
  let done = 0;
  for (const day of this.days) {
    for (const t of day.tasks) {
      total += 1;
      if (t.isCompleted) done += 1;
    }
  }
  this.progressPercentage = total > 0 ? Math.round((done / total) * 100) : 0;
  return this.progressPercentage;
};

const PrepPlan = mongoose.model('PrepPlan', prepPlanSchema);

export default PrepPlan;
