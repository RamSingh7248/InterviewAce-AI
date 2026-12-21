import { QUANTITATIVE_QUESTIONS } from './quantitative.js';
import { LOGICAL_QUESTIONS } from './logical.js';
import { VERBAL_QUESTIONS } from './verbal.js';

export const APTITUDE_SECTIONS = [
  {
    id: 'quantitative',
    title: 'Quantitative Aptitude',
    shortTitle: 'Quantitative',
    route: '/aptitude/quantitative',
    description:
      'Build speed and numerical accuracy across arithmetic, number theory, combinatorics, probability, geometry, and algebra with timed mock tests and worked solutions.',
    topics: [
      'Percentages',
      'Profit and Loss',
      'Time and Work',
      'Speed, Time and Distance',
      'Number System',
      'Probability',
      'Permutations and Combinations',
      'Averages',
      'Ratio and Proportion',
      'Geometry',
      'Algebra'
    ]
  },
  {
    id: 'logical',
    title: 'Logical Reasoning',
    shortTitle: 'Logical',
    route: '/aptitude/logical',
    description:
      'Sharpen analytical deduction across puzzles, seating arrangements, blood relations, directions, coding-decoding, series, and syllogisms.',
    topics: [
      'Puzzles',
      'Seating Arrangements',
      'Blood Relations',
      'Directions',
      'Coding-Decoding',
      'Series',
      'Syllogisms'
    ]
  },
  {
    id: 'verbal',
    title: 'Verbal Ability',
    shortTitle: 'Verbal',
    route: '/aptitude/verbal',
    description:
      'Strengthen reading comprehension, grammar, vocabulary, sentence correction, and paragraph ordering for placement and interview assessments.',
    topics: [
      'Reading Comprehension',
      'Grammar',
      'Vocabulary',
      'Sentence Correction',
      'Para Jumbles'
    ]
  }
];

export const SECTION_MAP = new Map(APTITUDE_SECTIONS.map((s) => [s.id, s]));

export const APTITUDE_QUESTIONS = [
  ...QUANTITATIVE_QUESTIONS,
  ...LOGICAL_QUESTIONS,
  ...VERBAL_QUESTIONS
];

export const QUESTION_MAP = new Map(APTITUDE_QUESTIONS.map((q) => [q.slug, q]));

export const VALID_SECTION_IDS = new Set(APTITUDE_SECTIONS.map((s) => s.id));
export const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
