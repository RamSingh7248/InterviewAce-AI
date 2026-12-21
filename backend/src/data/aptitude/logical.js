export const LOGICAL_QUESTIONS = [
  // === 1. Puzzles ===
  {
    slug: 'logic-puz-three-boxes',
    section: 'logical',
    topic: 'Puzzles',
    difficulty: 'Easy',
    order: 1,
    question: 'Three boxes are labeled Apples, Oranges, and Mixed, and every label is wrong. You pick one fruit from the box labeled "Mixed" and it is an apple. What does the box labeled "Oranges" contain?',
    options: ['Apples', 'Oranges', 'Mixed', 'Cannot be determined'],
    correctIndex: 2,
    explanation: 'Because "Mixed" is mislabeled and gave an apple, it must hold only Apples. The box labeled "Oranges" cannot hold Oranges or Apples (already taken), so it must hold Mixed.'
  },
  {
    slug: 'logic-puz-two-fuses',
    section: 'logical',
    topic: 'Puzzles',
    difficulty: 'Medium',
    order: 2,
    question: 'Each non-uniform rope takes 60 minutes to burn completely from one end. Using two ropes, what is the classic method to measure exactly 45 minutes?',
    options: [
      'Light both ropes from one end together',
      'Light rope A from both ends and rope B from one end; when A finishes, light B’s other end',
      'Fold both ropes in half and cut evenly',
      'Light rope A for 30 minutes, then extinguish'
    ],
    correctIndex: 1,
    explanation: 'Rope A lit at both ends burns out in 30 minutes. At that moment rope B has 30 minutes of burn remaining; lighting B’s other end burns the rest in 15 minutes. Total = 30 + 15 = 45 minutes.'
  },
  {
    slug: 'logic-puz-nine-coins',
    section: 'logical',
    topic: 'Puzzles',
    difficulty: 'Hard',
    order: 3,
    question: 'You have 9 identical-looking coins, one of which is slightly heavier. Using a standard balance scale, what is the minimum number of weighings required to guarantee finding the heavy coin?',
    options: ['1', '2', '3', '4'],
    correctIndex: 1,
    explanation: 'Split into 3 groups of 3. Weighing 1 (3 vs 3) isolates the heavy group of 3. Weighing 2 (1 vs 1 from that group) identifies the heavy coin in 2 weighings.'
  },

  // === 2. Seating Arrangements ===
  {
    slug: 'logic-seat-linear-order',
    section: 'logical',
    topic: 'Seating Arrangements',
    difficulty: 'Easy',
    order: 4,
    question: 'Five friends A, B, C, D, and E sit in a row facing north. A is at the extreme left. C is immediately to the right of A. D sits between E and B, with B at the extreme right. Who sits in the exact middle?',
    options: ['B', 'C', 'D', 'E'],
    correctIndex: 3,
    explanation: 'Order left to right: A (1), C (2), E (3), D (4), B (5). The middle person (position 3) is E.'
  },
  {
    slug: 'logic-seat-circular-four',
    section: 'logical',
    topic: 'Seating Arrangements',
    difficulty: 'Medium',
    order: 5,
    question: 'Six engineers sit equally spaced around a circular table facing the center: P sits opposite S, Q sits immediately to the right of P, R sits between S and Q, and U sits between P and T. Who sits opposite Q?',
    options: ['R', 'S', 'T', 'U'],
    correctIndex: 2,
    explanation: 'Fix P at position 1 (clockwise 1–6). Facing the center, P’s right is position 6 (Q), and P’s opposite is position 4 (S). R sits between S(4) and Q(6), so R is at 5. U sits between P(1) and T, forcing U at 2 and T at 3. Opposite Q(6) is T(3).'
  },
  {
    slug: 'logic-seat-two-rows',
    section: 'logical',
    topic: 'Seating Arrangements',
    difficulty: 'Hard',
    order: 6,
    question: 'Four people P, Q, R, S sit in a row facing north. P does not sit at either end. S sits immediately left of R. Q sits at an end, immediately left of P. Who sits at the extreme right end?',
    options: ['P', 'Q', 'R', 'S'],
    correctIndex: 2,
    explanation: 'Q at left end with P immediately to its right gives Q, P, _, _. Since S is immediately left of R, the remaining slots are S, R. Full order: Q, P, S, R. Extreme right end is R.'
  },

  // === 3. Blood Relations ===
  {
    slug: 'logic-br-brother-son',
    section: 'logical',
    topic: 'Blood Relations',
    difficulty: 'Easy',
    order: 7,
    question: 'Pointing to a photograph, Ravi says, "He is the only son of my father’s father." How is the man in the photograph related to Ravi?',
    options: ['Brother', 'Uncle', 'Father', 'Cousin'],
    correctIndex: 2,
    explanation: 'Ravi’s father’s father is his grandfather. The grandfather’s only son is Ravi’s father.'
  },
  {
    slug: 'logic-br-sister-husband',
    section: 'logical',
    topic: 'Blood Relations',
    difficulty: 'Medium',
    order: 8,
    question: 'A is the sister of B. B is married to C. D is the mother of C. E is the brother of D. How is A related to C?',
    options: ['Sister-in-law', 'Mother-in-law', 'Aunt', 'Niece'],
    correctIndex: 0,
    explanation: 'A is the sister of C’s spouse B, so A is C’s sister-in-law.'
  },
  {
    slug: 'logic-br-coded-family',
    section: 'logical',
    topic: 'Blood Relations',
    difficulty: 'Hard',
    order: 9,
    question: 'If X + Y means X is the father of Y, X − Y means X is the wife of Y, and X × Y means X is the brother of Y, what does P × Q + R mean?',
    options: ['P is the father of R', 'P is the paternal uncle of R', 'P is the grandfather of R', 'P is the brother of R'],
    correctIndex: 1,
    explanation: 'P × Q means P is Q’s brother. Q + R means Q is R’s father. Therefore P is R’s father’s brother — paternal uncle.'
  },

  // === 4. Directions ===
  {
    slug: 'logic-dir-simple-distance',
    section: 'logical',
    topic: 'Directions',
    difficulty: 'Easy',
    order: 10,
    question: 'Neha walks 6 km north, turns right and walks 8 km east. How far is she from her starting point?',
    options: ['10 km', '12 km', '14 km', '9 km'],
    correctIndex: 0,
    explanation: 'North and east legs form a right triangle: √(6² + 8²) = √(36 + 64) = √100 = 10 km.'
  },
  {
    slug: 'logic-dir-final-facing',
    section: 'logical',
    topic: 'Directions',
    difficulty: 'Medium',
    order: 11,
    question: 'Arjun faces west. He turns 90° clockwise, then 180° anticlockwise, then 45° clockwise. Which direction is he facing now?',
    options: ['North-West', 'South-West', 'South-East', 'North-East'],
    correctIndex: 1,
    explanation: 'West + 90° CW = North. North − 180° ACW = South. South + 45° CW = South-West.'
  },
  {
    slug: 'logic-dir-shadow-morning',
    section: 'logical',
    topic: 'Directions',
    difficulty: 'Hard',
    order: 12,
    question: 'One morning just after sunrise, Kabir and Meera stand facing each other. Kabir notices Meera’s shadow falls strictly to his right. Which direction is Kabir facing?',
    options: ['North', 'South', 'East', 'West'],
    correctIndex: 1,
    explanation: 'In the morning the sun is in the east, so shadows point west. West is to Kabir’s right only when Kabir faces South.'
  },

  // === 5. Coding-Decoding ===
  {
    slug: 'logic-cd-shift-one',
    section: 'logical',
    topic: 'Coding-Decoding',
    difficulty: 'Easy',
    order: 13,
    question: 'If "JAVA" is coded as "KBWB", how is "NODE" coded using the same rule?',
    options: ['OPEF', 'MOEC', 'OPFE', 'OQFG'],
    correctIndex: 0,
    explanation: 'Each letter shifts +1 forward in the alphabet: N→O, O→P, D→E, E→F = "OPEF".'
  },
  {
    slug: 'logic-cd-letter-sum',
    section: 'logical',
    topic: 'Coding-Decoding',
    difficulty: 'Medium',
    order: 14,
    question: 'Using A = 1, B = 2, …, Z = 26, if "CAT" = 24 and "DOG" = 26, what is the code for "API"?',
    options: ['24', '26', '28', '30'],
    correctIndex: 1,
    explanation: 'Sum of alphabet positions: A(1) + P(16) + I(9) = 26.'
  },
  {
    slug: 'logic-cd-alternating-shift',
    section: 'logical',
    topic: 'Coding-Decoding',
    difficulty: 'Hard',
    order: 15,
    question: 'In a code, odd-position letters shift +2 and even-position letters shift −1. How is "TEST" coded?',
    options: ['VDUS', 'VDSU', 'VDUR', 'UDUS'],
    correctIndex: 0,
    explanation: 'Apply alternating shifts: T(1st,+2)→V, E(2nd,−1)→D, S(3rd,+2)→U, T(4th,−1)→S. Result: "VDUS".'
  },

  // === 6. Series ===
  {
    slug: 'logic-ser-squares-diff',
    section: 'logical',
    topic: 'Series',
    difficulty: 'Easy',
    order: 16,
    question: 'Find the next number in the series: 3, 6, 11, 18, 27, ?',
    options: ['36', '38', '40', '42'],
    correctIndex: 1,
    explanation: 'Differences are +3, +5, +7, +9. Next difference is +11 → 27 + 11 = 38 (also n² + 2).'
  },
  {
    slug: 'logic-ser-mult-plus',
    section: 'logical',
    topic: 'Series',
    difficulty: 'Medium',
    order: 17,
    question: 'Find the next number in the series: 2, 5, 11, 23, 47, ?',
    options: ['92', '94', '95', '96'],
    correctIndex: 2,
    explanation: 'Rule: next = current × 2 + 1. 47 × 2 + 1 = 95.'
  },
  {
    slug: 'logic-ser-alphanumeric',
    section: 'logical',
    topic: 'Series',
    difficulty: 'Hard',
    order: 18,
    question: 'What comes next in the sequence: B2, E5, H10, K17, ?',
    options: ['M24', 'N26', 'N25', 'O26'],
    correctIndex: 1,
    explanation: 'Letters jump +3 (B, E, H, K, N). Numbers are n² + 1: 1²+1=2, 2²+1=5, 3²+1=10, 4²+1=17, 5²+1=26 → N26.'
  },

  // === 7. Syllogisms ===
  {
    slug: 'logic-syl-basic-chain',
    section: 'logical',
    topic: 'Syllogisms',
    difficulty: 'Easy',
    order: 19,
    question: 'Statements: All routers are devices. All devices are hardware. Conclusion: All routers are hardware. Is the conclusion valid?',
    options: ['Definitely true', 'Definitely false', 'Uncertain', 'Irrelevant'],
    correctIndex: 0,
    explanation: 'Routers ⊂ Devices ⊂ Hardware, so every router is necessarily hardware.'
  },
  {
    slug: 'logic-syl-some-all',
    section: 'logical',
    topic: 'Syllogisms',
    difficulty: 'Medium',
    order: 20,
    question: 'Statements: Some bugs are critical. All critical items are logged. Which conclusion logically follows?',
    options: [
      'All bugs are logged',
      'Some bugs are logged',
      'No logged item is a bug',
      'All logged items are critical'
    ],
    correctIndex: 1,
    explanation: 'The bugs that are critical must also be logged, guaranteeing that at least some bugs are logged.'
  },
  {
    slug: 'logic-syl-no-overlap',
    section: 'logical',
    topic: 'Syllogisms',
    difficulty: 'Hard',
    order: 21,
    question: 'Statements: No draft is published. Some notes are drafts. Which conclusion definitely follows?',
    options: [
      'No note is published',
      'All notes are published',
      'Some notes are not published',
      'All published items are notes'
    ],
    correctIndex: 2,
    explanation: 'The notes that fall inside "drafts" cannot be published, so definitely some notes are not published (though other notes might still be published).'
  }
];
