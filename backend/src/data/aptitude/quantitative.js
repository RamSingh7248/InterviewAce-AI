export const QUANTITATIVE_QUESTIONS = [
  // === 1. Percentages ===
  {
    slug: 'quant-pct-salary-revision',
    section: 'quantitative',
    topic: 'Percentages',
    difficulty: 'Easy',
    order: 1,
    question: 'A developer’s monthly salary increases from ₹50,000 to ₹58,000. What is the percentage increase?',
    options: ['14%', '15%', '16%', '18%'],
    correctIndex: 2,
    explanation: 'Increase = 58,000 − 50,000 = ₹8,000. Percentage increase = (8,000 / 50,000) × 100 = 16%.'
  },
  {
    slug: 'quant-pct-successive-change',
    section: 'quantitative',
    topic: 'Percentages',
    difficulty: 'Medium',
    order: 2,
    question: 'The price of a laptop is first raised by 20% and then lowered by 20%. What is the net percentage change?',
    options: ['0% (no change)', '4% decrease', '4% increase', '2% decrease'],
    correctIndex: 1,
    explanation: 'Start at 100. After +20%: 120. After −20%: 120 × 0.8 = 96. Net change = 96 − 100 = −4%, i.e., a 4% decrease.'
  },
  {
    slug: 'quant-pct-expenditure-offset',
    section: 'quantitative',
    topic: 'Percentages',
    difficulty: 'Hard',
    order: 3,
    question: 'If cloud storage rates increase by 25%, by what percentage must a team cut its storage usage to keep the monthly bill unchanged?',
    options: ['20%', '22.5%', '25%', '16.67%'],
    correctIndex: 0,
    explanation: 'Let old price = 100 and usage = 100 (bill = 10,000). New price = 125. Required usage = 10,000 / 125 = 80. Reduction = (100 − 80) / 100 = 20%.'
  },

  // === 2. Profit and Loss ===
  {
    slug: 'quant-pl-basic-profit',
    section: 'quantitative',
    topic: 'Profit and Loss',
    difficulty: 'Easy',
    order: 4,
    question: 'A mechanical keyboard is bought for ₹3,200 and sold for ₹3,840. What is the profit percentage?',
    options: ['16%', '18%', '20%', '24%'],
    correctIndex: 2,
    explanation: 'Profit = 3,840 − 3,200 = ₹640. Profit % = (640 / 3,200) × 100 = 20%.'
  },
  {
    slug: 'quant-pl-markup-discount',
    section: 'quantitative',
    topic: 'Profit and Loss',
    difficulty: 'Medium',
    order: 5,
    question: 'A retailer marks a monitor 40% above its cost price and offers a 15% discount on the marked price. What is the net profit percentage?',
    options: ['19%', '21%', '25%', '17.5%'],
    correctIndex: 0,
    explanation: 'Let cost price = 100. Marked price = 140. Selling price = 140 × 0.85 = 119. Net profit = 119 − 100 = 19%.'
  },
  {
    slug: 'quant-pl-same-sp',
    section: 'quantitative',
    topic: 'Profit and Loss',
    difficulty: 'Hard',
    order: 6,
    question: 'Two headsets are sold for ₹4,950 each: one at a 10% gain and the other at a 10% loss. What is the overall gain or loss?',
    options: ['No profit, no loss', '1% loss', '1% gain', '2% loss'],
    correctIndex: 1,
    explanation: 'CP1 = 4,950 / 1.1 = 4,500. CP2 = 4,950 / 0.9 = 5,500. Total CP = 10,000, Total SP = 9,900. Loss = 100, which is (100 / 10,000) × 100 = 1% loss.'
  },

  // === 3. Time and Work ===
  {
    slug: 'quant-tw-two-workers',
    section: 'quantitative',
    topic: 'Time and Work',
    difficulty: 'Easy',
    order: 7,
    question: 'Ananya can complete a module in 12 days and Bharat can complete it in 24 days. Working together, in how many days will they finish it?',
    options: ['6 days', '8 days', '9 days', '10 days'],
    correctIndex: 1,
    explanation: 'Combined rate = 1/12 + 1/24 = 3/24 = 1/8 per day. Time = 8 days.'
  },
  {
    slug: 'quant-tw-leaves-midway',
    section: 'quantitative',
    topic: 'Time and Work',
    difficulty: 'Medium',
    order: 8,
    question: 'A takes 10 days and B takes 15 days to finish a migration. They start together, but A leaves after 3 days. How many more days does B need to finish the remaining work?',
    options: ['6.5 days', '7 days', '7.5 days', '8 days'],
    correctIndex: 2,
    explanation: 'Work done in 3 days = 3 × (1/10 + 1/15) = 3 × (5/30) = 1/2. Remaining work = 1/2. B finishes at 1/15 per day, so remaining time = (1/2) ÷ (1/15) = 7.5 days.'
  },
  {
    slug: 'quant-tw-pipes-leak',
    section: 'quantitative',
    topic: 'Time and Work',
    difficulty: 'Hard',
    order: 9,
    question: 'Pipe A fills a tank in 6 hours, Pipe B fills it in 8 hours, and a drain pipe C empties the full tank in 12 hours. If all three are opened together, how long does it take to fill the tank?',
    options: ['4.2 hours', '4.8 hours', '5.0 hours', '5.5 hours'],
    correctIndex: 1,
    explanation: 'Net rate = 1/6 + 1/8 − 1/12 = (4 + 3 − 2) / 24 = 5/24 tank per hour. Time = 24/5 = 4.8 hours.'
  },

  // === 4. Speed, Time and Distance ===
  {
    slug: 'quant-std-basic-distance',
    section: 'quantitative',
    topic: 'Speed, Time and Distance',
    difficulty: 'Easy',
    order: 10,
    question: 'A shuttle travels at 72 km/h. How many meters does it cover in 15 seconds?',
    options: ['250 m', '280 m', '300 m', '320 m'],
    correctIndex: 2,
    explanation: 'Convert 72 km/h to m/s: 72 × (5/18) = 20 m/s. Distance in 15 s = 20 × 15 = 300 m.'
  },
  {
    slug: 'quant-std-avg-speed',
    section: 'quantitative',
    topic: 'Speed, Time and Distance',
    difficulty: 'Medium',
    order: 11,
    question: 'A cyclist rides to an office at 20 km/h and returns along the same route at 30 km/h. What is the average speed for the round trip?',
    options: ['24 km/h', '25 km/h', '26 km/h', '22.5 km/h'],
    correctIndex: 0,
    explanation: 'For equal distances, average speed = 2xy / (x + y) = (2 × 20 × 30) / (20 + 30) = 1,200 / 50 = 24 km/h.'
  },
  {
    slug: 'quant-std-trains-opposite',
    section: 'quantitative',
    topic: 'Speed, Time and Distance',
    difficulty: 'Hard',
    order: 12,
    question: 'Two trains of lengths 140 m and 160 m run on parallel tracks toward each other at 54 km/h and 36 km/h. How many seconds do they take to completely cross each other?',
    options: ['10 s', '12 s', '14 s', '15 s'],
    correctIndex: 1,
    explanation: 'Total distance = 140 + 160 = 300 m. Relative speed = 54 + 36 = 90 km/h = 90 × (5/18) = 25 m/s. Time = 300 / 25 = 12 seconds.'
  },

  // === 5. Number System ===
  {
    slug: 'quant-ns-lcm-bells',
    section: 'quantitative',
    topic: 'Number System',
    difficulty: 'Easy',
    order: 13,
    question: 'Three cron jobs trigger every 12, 18, and 24 minutes respectively. If they all trigger at 9:00 AM, when will they next trigger together?',
    options: ['9:48 AM', '10:00 AM', '10:12 AM', '10:36 AM'],
    correctIndex: 2,
    explanation: 'LCM(12, 18, 24): 12 = 2²·3, 18 = 2·3², 24 = 2³·3 → LCM = 2³·3² = 72 minutes = 1 hr 12 min. 9:00 AM + 1 hr 12 min = 10:12 AM.'
  },
  {
    slug: 'quant-ns-unit-digit',
    section: 'quantitative',
    topic: 'Number System',
    difficulty: 'Medium',
    order: 14,
    question: 'What is the units digit of 7²⁵?',
    options: ['1', '3', '7', '9'],
    correctIndex: 2,
    explanation: 'Powers of 7 cycle in units digit every 4: 7, 9, 3, 1. Since 25 mod 4 = 1, the units digit of 7²⁵ matches 7¹ = 7.'
  },
  {
    slug: 'quant-ns-remainder',
    section: 'quantitative',
    topic: 'Number System',
    difficulty: 'Hard',
    order: 15,
    question: 'A positive integer leaves remainder 5 when divided by 8 and remainder 5 when divided by 12. What is the smallest such integer greater than 5?',
    options: ['29', '37', '53', '24'],
    correctIndex: 0,
    explanation: 'The integer minus 5 must be a positive multiple of LCM(8, 12) = 24. Smallest value > 5 is 24 + 5 = 29.'
  },

  // === 6. Probability ===
  {
    slug: 'quant-prob-two-dice',
    section: 'quantitative',
    topic: 'Probability',
    difficulty: 'Easy',
    order: 16,
    question: 'Two fair six-sided dice are rolled simultaneously. What is the probability that their sum equals 7?',
    options: ['1/9', '1/6', '5/36', '1/12'],
    correctIndex: 1,
    explanation: 'Favorable outcomes: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) = 6 out of 36. Probability = 6/36 = 1/6.'
  },
  {
    slug: 'quant-prob-at-least-one-head',
    section: 'quantitative',
    topic: 'Probability',
    difficulty: 'Medium',
    order: 17,
    question: 'A fair coin is tossed 4 times. What is the probability of getting at least one tail?',
    options: ['1/16', '7/8', '15/16', '3/4'],
    correctIndex: 2,
    explanation: 'P(at least one tail) = 1 − P(all heads) = 1 − (1/2)⁴ = 1 − 1/16 = 15/16.'
  },
  {
    slug: 'quant-prob-balls-no-replace',
    section: 'quantitative',
    topic: 'Probability',
    difficulty: 'Hard',
    order: 18,
    question: 'A bag holds 4 red and 6 blue balls. Two balls are drawn at random without replacement. What is the probability that both are red?',
    options: ['2/15', '4/25', '1/5', '3/15'],
    correctIndex: 0,
    explanation: 'P(both red) = (4/10) × (3/9) = 12/90 = 2/15.'
  },

  // === 7. Permutations and Combinations ===
  {
    slug: 'quant-pnc-word-arrange',
    section: 'quantitative',
    topic: 'Permutations and Combinations',
    difficulty: 'Easy',
    order: 19,
    question: 'In how many distinct ways can the letters of the word "CODE" be arranged?',
    options: ['12', '16', '24', '32'],
    correctIndex: 2,
    explanation: 'All 4 letters are distinct, so the number of arrangements is 4! = 4 × 3 × 2 × 1 = 24.'
  },
  {
    slug: 'quant-pnc-committee',
    section: 'quantitative',
    topic: 'Permutations and Combinations',
    difficulty: 'Medium',
    order: 20,
    question: 'From 6 backend engineers and 4 frontend engineers, how many teams of 4 can be formed with exactly 2 backend and 2 frontend engineers?',
    options: ['60', '72', '90', '120'],
    correctIndex: 2,
    explanation: 'Choose 2 from 6: C(6,2) = 15. Choose 2 from 4: C(4,2) = 6. Total = 15 × 6 = 90.'
  },
  {
    slug: 'quant-pnc-repeated-letters',
    section: 'quantitative',
    topic: 'Permutations and Combinations',
    difficulty: 'Hard',
    order: 21,
    question: 'How many distinct arrangements can be made from all the letters of the word "LEVEL"?',
    options: ['20', '30', '60', '120'],
    correctIndex: 1,
    explanation: '"LEVEL" has 5 letters with L repeated twice and E repeated twice: 5! / (2! × 2!) = 120 / 4 = 30.'
  },

  // === 8. Averages ===
  {
    slug: 'quant-avg-five-scores',
    section: 'quantitative',
    topic: 'Averages',
    difficulty: 'Easy',
    order: 22,
    question: 'The average of 5 quiz scores is 78. If the first four scores are 72, 80, 76, and 84, what is the fifth score?',
    options: ['74', '76', '78', '82'],
    correctIndex: 2,
    explanation: 'Total sum = 5 × 78 = 390. Sum of first four = 72 + 80 + 76 + 84 = 312. Fifth score = 390 − 312 = 78.'
  },
  {
    slug: 'quant-avg-replacement',
    section: 'quantitative',
    topic: 'Averages',
    difficulty: 'Medium',
    order: 23,
    question: 'The average age of 8 interns is 22 years. When one intern aged 20 leaves and a new intern joins, the average becomes 23 years. What is the new intern’s age?',
    options: ['26', '27', '28', '30'],
    correctIndex: 2,
    explanation: 'Increase in total age = 8 × (23 − 22) = 8 years. New intern’s age = 20 + 8 = 28 years.'
  },
  {
    slug: 'quant-avg-weighted',
    section: 'quantitative',
    topic: 'Averages',
    difficulty: 'Hard',
    order: 24,
    question: 'Section A has 20 students with an average score of 65, and Section B has 30 students with an average score of 75. What is the combined average score?',
    options: ['70', '71', '72', '73'],
    correctIndex: 1,
    explanation: 'Weighted total = (20 × 65) + (30 × 75) = 1,300 + 2,250 = 3,550. Combined average = 3,550 / 50 = 71.'
  },

  // === 9. Ratio and Proportion ===
  {
    slug: 'quant-ratio-share-split',
    section: 'quantitative',
    topic: 'Ratio and Proportion',
    difficulty: 'Easy',
    order: 25,
    question: 'A bonus pool of ₹14,000 is split between Maya and Rohan in the ratio 3 : 4. How much does Rohan receive?',
    options: ['₹6,000', '₹7,000', '₹8,000', '₹9,000'],
    correctIndex: 2,
    explanation: 'Total parts = 3 + 4 = 7. One part = 14,000 / 7 = ₹2,000. Rohan receives 4 × 2,000 = ₹8,000.'
  },
  {
    slug: 'quant-ratio-chaining',
    section: 'quantitative',
    topic: 'Ratio and Proportion',
    difficulty: 'Medium',
    order: 26,
    question: 'If A : B = 2 : 3 and B : C = 4 : 5, what is the ratio A : B : C?',
    options: ['8 : 12 : 15', '2 : 3 : 5', '6 : 12 : 15', '8 : 10 : 15'],
    correctIndex: 0,
    explanation: 'Equalize B using LCM(3, 4) = 12: A : B = 8 : 12 and B : C = 12 : 15, so A : B : C = 8 : 12 : 15.'
  },
  {
    slug: 'quant-ratio-mixture',
    section: 'quantitative',
    topic: 'Ratio and Proportion',
    difficulty: 'Hard',
    order: 27,
    question: 'A 40-liter mixture contains milk and water in the ratio 3 : 1. How many liters of water must be added to change the ratio to 2 : 1?',
    options: ['4 L', '5 L', '6 L', '8 L'],
    correctIndex: 1,
    explanation: 'Initially: milk = 30 L, water = 10 L. For milk : water = 2 : 1 with milk unchanged at 30 L, water must be 15 L. Add 15 − 10 = 5 L.'
  },

  // === 10. Geometry ===
  {
    slug: 'quant-geo-circle-area',
    section: 'quantitative',
    topic: 'Geometry',
    difficulty: 'Easy',
    order: 28,
    question: 'What is the area of a circle whose radius is 7 cm? (Use π = 22/7)',
    options: ['44 cm²', '144 cm²', '154 cm²', '196 cm²'],
    correctIndex: 2,
    explanation: 'Area = πr² = (22/7) × 7 × 7 = 22 × 7 = 154 cm².'
  },
  {
    slug: 'quant-geo-diagonal',
    section: 'quantitative',
    topic: 'Geometry',
    difficulty: 'Medium',
    order: 29,
    question: 'A rectangular conference room measures 12 m by 9 m. What is the length of its diagonal?',
    options: ['13 m', '15 m', '16 m', '18 m'],
    correctIndex: 1,
    explanation: 'By Pythagoras theorem: √(12² + 9²) = √(144 + 81) = √225 = 15 m.'
  },
  {
    slug: 'quant-geo-polygon-angles',
    section: 'quantitative',
    topic: 'Geometry',
    difficulty: 'Hard',
    order: 30,
    question: 'What is the measure of each interior angle of a regular octagon (8 sides)?',
    options: ['120°', '128°', '135°', '144°'],
    correctIndex: 2,
    explanation: 'Exterior angle = 360° / 8 = 45°. Interior angle = 180° − 45° = 135°.'
  },

  // === 11. Algebra ===
  {
    slug: 'quant-alg-linear-eq',
    section: 'quantitative',
    topic: 'Algebra',
    difficulty: 'Easy',
    order: 31,
    question: 'If 5x − 7 = 2x + 11, what is the value of x?',
    options: ['4', '5', '6', '7'],
    correctIndex: 2,
    explanation: 'Subtract 2x and add 7 to both sides: 3x = 18 → x = 6.'
  },
  {
    slug: 'quant-alg-quadratic-roots',
    section: 'quantitative',
    topic: 'Algebra',
    difficulty: 'Medium',
    order: 32,
    question: 'What is the sum of the roots of the quadratic equation 2x² − 10x + 9 = 0?',
    options: ['4.5', '5', '−5', '10'],
    correctIndex: 1,
    explanation: 'For ax² + bx + c = 0, sum of roots = −b/a = −(−10)/2 = 5.'
  },
  {
    slug: 'quant-alg-reciprocal-square',
    section: 'quantitative',
    topic: 'Algebra',
    difficulty: 'Hard',
    order: 33,
    question: 'If x + 1/x = 5, what is the value of x² + 1/x²?',
    options: ['21', '23', '25', '27'],
    correctIndex: 1,
    explanation: 'Square both sides: (x + 1/x)² = x² + 2 + 1/x² = 25 → x² + 1/x² = 25 − 2 = 23.'
  }
];
