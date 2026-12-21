export const DSA_TOPICS = [
  { id: 'Arrays', label: 'Arrays', tags: ['arrays', 'prefix-product', 'matrix', 'intervals'] },
  { id: 'Strings', label: 'Strings', tags: ['strings'] },
  { id: 'Binary Search', label: 'Binary Search', tags: ['binary-search'] },
  { id: 'Sorting', label: 'Sorting', tags: ['sorting', 'quickselect'] },
  { id: 'Linked Lists', label: 'Linked Lists', tags: ['linked-list'] },
  { id: 'Stacks', label: 'Stacks', tags: ['stacks', 'monotonic-stack'] },
  { id: 'Queues', label: 'Queues', tags: ['queues'] },
  { id: 'Recursion', label: 'Recursion', tags: ['recursion'] },
  { id: 'Backtracking', label: 'Backtracking', tags: ['backtracking'] },
  { id: 'Trees', label: 'Trees', tags: ['trees'] },
  { id: 'Binary Search Trees', label: 'Binary Search Trees', tags: ['bst'] },
  { id: 'Graphs', label: 'Graphs', tags: ['graphs'] },
  { id: 'Greedy', label: 'Greedy', tags: ['greedy'] },
  { id: 'Dynamic Programming', label: 'Dynamic Programming', tags: ['dynamic-programming', 'knapsack', 'memoization'] },
  { id: 'Heaps', label: 'Heaps', tags: ['heap'] },
  { id: 'Tries', label: 'Tries', tags: ['tries'] },
  { id: 'Bit Manipulation', label: 'Bit Manipulation', tags: ['bit-manipulation'] }
];

export const DSA_COMPANIES = [
  'Google',
  'Amazon',
  'Microsoft',
  'Meta',
  'Adobe',
  'Flipkart',
  'Uber',
  'Apple',
  'Netflix',
  'Oracle'
];

export const DSA_PATTERNS = [
  'Hash Map',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Sorting & Intervals',
  'Linked List',
  'Monotonic Stack',
  'Queue / BFS',
  'Recursion & Divide-Conquer',
  'Backtracking',
  'Tree Traversal',
  'Binary Search Tree',
  'Graph Traversal',
  'Shortest Path',
  'Greedy',
  'Dynamic Programming',
  'Heap / Priority Queue',
  'Trie',
  'Bit Manipulation'
];

const SLUG_PRIMARY_TOPIC_OVERRIDES = {
  'valid-palindrome-string': 'Strings',
  'group-anagram-strings': 'Strings',
  'longest-substring-without-repeating-characters': 'Strings',
  'longest-substring-at-most-k-distinct': 'Strings',
  'permutation-in-string-check': 'Strings',
  'minimum-window-substring': 'Strings',
  'generate-balanced-parentheses-combinations': 'Backtracking',
  'subsets-count-power-set-size': 'Backtracking',
  'permutations-distinct-integers-count': 'Backtracking',
  'combination-sum-ways-count': 'Backtracking',
  'word-search-character-grid': 'Backtracking',
  'non-overlapping-intervals-min-removals': 'Greedy',
  'kth-largest-element-array': 'Heaps'
};

function inferPrimaryTopic(problem) {
  if (problem.primaryTopic) return problem.primaryTopic;
  if (SLUG_PRIMARY_TOPIC_OVERRIDES[problem.slug]) {
    return SLUG_PRIMARY_TOPIC_OVERRIDES[problem.slug];
  }
  const tags = (problem.topics || []).map((t) => String(t).toLowerCase());
  for (const topicObj of DSA_TOPICS) {
    if (topicObj.tags.some((alias) => tags.includes(alias))) {
      return topicObj.id;
    }
  }
  return 'Arrays';
}

function inferPatterns(problem) {
  if (Array.isArray(problem.patterns) && problem.patterns.length > 0) {
    return problem.patterns;
  }
  const tags = new Set((problem.topics || []).map((t) => String(t).toLowerCase()));
  const patterns = [];
  if (tags.has('hashing')) patterns.push('Hash Map');
  if (tags.has('two-pointers')) patterns.push('Two Pointers');
  if (tags.has('sliding-window')) patterns.push('Sliding Window');
  if (tags.has('binary-search')) patterns.push('Binary Search');
  if (tags.has('sorting') || tags.has('intervals')) patterns.push('Sorting & Intervals');
  if (tags.has('linked-list')) patterns.push('Linked List');
  if (tags.has('monotonic-stack') || tags.has('stacks')) patterns.push('Monotonic Stack');
  if (tags.has('queues')) patterns.push('Queue / BFS');
  if (tags.has('recursion')) patterns.push('Recursion & Divide-Conquer');
  if (tags.has('backtracking')) patterns.push('Backtracking');
  if (tags.has('trees')) patterns.push('Tree Traversal');
  if (tags.has('bst')) patterns.push('Binary Search Tree');
  if (tags.has('graphs')) patterns.push('Graph Traversal');
  if (tags.has('greedy')) patterns.push('Greedy');
  if (tags.has('dynamic-programming') || tags.has('knapsack') || tags.has('memoization')) {
    patterns.push('Dynamic Programming');
  }
  if (tags.has('heap')) patterns.push('Heap / Priority Queue');
  if (tags.has('tries')) patterns.push('Trie');
  if (tags.has('bit-manipulation')) patterns.push('Bit Manipulation');
  if (patterns.length === 0) patterns.push('Hash Map');
  return [...new Set(patterns)];
}

function inferCompanies(problem) {
  if (Array.isArray(problem.companies) && problem.companies.length > 0) {
    return problem.companies;
  }
  const slug = String(problem.slug || problem.title || '');
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const count = problem.difficulty === 'Hard' ? 4 : 3;
  const result = [];
  for (let i = 0; i < count; i++) {
    const company = DSA_COMPANIES[(hash + i * 3) % DSA_COMPANIES.length];
    if (!result.includes(company)) result.push(company);
  }
  return result;
}

function ensureStarterCode(problem) {
  const existing = problem.starterCode || {};
  return {
    javascript:
      existing.javascript ||
      `function solve(input) {\n  // Parse stdin input and return expected output string\n  return '';\n}`,
    python:
      existing.python ||
      `def solve(input_str):\n    # Parse input_str and return expected output string\n    return ''`,
    java:
      existing.java ||
      `public class Solution {\n    public static String solve(String input) {\n        // Parse input and return expected output string\n        return "";\n    }\n}`,
    cpp:
      existing.cpp ||
      `#include <string>\n\nstd::string solve(std::string input) {\n    // Parse input and return expected output string\n    return "";\n}`
  };
}

export function enrichCodingProblem(problem) {
  const primaryTopic = inferPrimaryTopic(problem);
  const patterns = inferPatterns(problem);
  const companies = inferCompanies(problem);
  const starterCode = ensureStarterCode(problem);
  const topicSet = new Set(problem.topics || []);
  const canonicalEntry = DSA_TOPICS.find((t) => t.id === primaryTopic);
  if (canonicalEntry?.tags?.[0]) {
    topicSet.add(canonicalEntry.tags[0]);
  }
  return {
    ...problem,
    topics: [...topicSet],
    primaryTopic,
    companies,
    patterns,
    starterCode,
    ...(problem.driver ? { driver: problem.driver } : {})
  };
}
