export const heapsAndGreedyProblems = [
  {
    title: "Top K Frequent Elements",
    slug: "top-k-frequent-elements",
    difficulty: "Medium",
    category: "dsa",
    topics: ["heap", "arrays", "hashing"],
    primaryTopic: "Heaps",
    companies: ["Amazon", "Meta", "Google", "Uber"],
    patterns: ["Heap / Priority Queue", "Bucket Sort", "Hash Map"],
    description: "Given an integer array on line 1 and an integer k on line 2, return the k most frequent elements sorted in descending order of frequency (tie-break by smaller value first) separated by spaces.",
    examples: [
      { input: "1 1 1 2 2 3\n2", output: "1 2", explanation: "1 occurs 3 times and 2 occurs 2 times." },
      { input: "4 4 4 6 6 2 2 2\n2", output: "2 4", explanation: "Both 2 and 4 occur 3 times; tie-break puts 2 before 4." }
    ],
    constraints: ["1 <= nums.length <= 10^5", "1 <= k <= unique elements"],
    hints: ["Count frequencies in a hash map, then push [freq, value] into a min-heap of size k or frequency buckets."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  return '';\n}`,
      python: `def solve(input_str):\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "1 1 1 2 2 3\n2", expectedOutput: "1 2" },
      { input: "4 4 4 6 6 2 2 2\n2", expectedOutput: "2 4" }
    ],
    hiddenTestCases: [
      { input: "1\n1", expectedOutput: "1" },
      { input: "5 5 5 7 7 9\n3", expectedOutput: "5 7 9" },
      { input: "-1 -1 2 2 2 3\n2", expectedOutput: "2 -1" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const nums = line1.trim().split(/\\s+/).map(Number);
  const k = Number(line2.trim());
  const freq = new Map();
  for (const n of nums) freq.set(n, (freq.get(n) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => (b[1] - a[1]) || (a[0] - b[0]))
    .slice(0, k)
    .map(([val]) => val)
    .join(' ');
}`
    }
  },
  {
    title: "Running Median from Data Stream",
    slug: "find-median-running-stream",
    difficulty: "Hard",
    category: "dsa",
    topics: ["heap", "design", "sorting"],
    primaryTopic: "Heaps",
    companies: ["Google", "Amazon", "Microsoft", "Apple"],
    patterns: ["Two Heaps", "Heap / Priority Queue"],
    description: "Given a stream of integers arriving one by one, compute the median after each insertion (formatted to 1 decimal place if fractional like '1.5', or integer string like '2'). Return the sequence separated by spaces.",
    examples: [
      { input: "1 2 3", output: "1 1.5 2", explanation: "After [1]->1, [1,2]->1.5, [1,2,3]->2." },
      { input: "5 15 1 3", output: "5 10 5 4", explanation: "Sorted streams give medians 5, 10, 5, 4." }
    ],
    constraints: ["1 <= stream.length <= 10^4"],
    hints: ["Balance a max-heap for the lower half and a min-heap for the upper half so their sizes differ by at most 1."],
    starterCode: {
      javascript: `function solve(input) {\n  const nums = input.trim().split(/\\s+/).map(Number);\n  return '';\n}`,
      python: `def solve(input_str):\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "1 2 3", expectedOutput: "1 1.5 2" },
      { input: "5 15 1 3", expectedOutput: "5 10 5 4" }
    ],
    hiddenTestCases: [
      { input: "2 3 4", expectedOutput: "2 2.5 3" },
      { input: "10", expectedOutput: "10" },
      { input: "-1 -2 -3 -4", expectedOutput: "-1 -1.5 -2 -2.5" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const nums = input.trim().split(/\\s+/).map(Number);
  const sorted = [];
  const res = [];
  for (const x of nums) {
    let lo = 0, hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    sorted.splice(lo, 0, x);
    const n = sorted.length;
    const med = n % 2 === 1 ? sorted[n >> 1] : (sorted[(n >> 1) - 1] + sorted[n >> 1]) / 2;
    res.push(Number.isInteger(med) ? String(med) : String(med));
  }
  return res.join(' ');
}`
    }
  },
  {
    title: "Jump Game Reachability",
    slug: "jump-game-reachability",
    difficulty: "Medium",
    category: "dsa",
    topics: ["greedy", "arrays"],
    primaryTopic: "Greedy",
    companies: ["Amazon", "Adobe", "Microsoft", "Flipkart"],
    patterns: ["Greedy"],
    description: "Given an integer array where nums[i] represents your maximum jump length at index i, start at index 0 and return 'true' if you can reach the last index, or 'false' otherwise.",
    examples: [
      { input: "2 3 1 1 4", output: "true", explanation: "Jump 1 step from index 0 to 1, then 3 steps to index 4." },
      { input: "3 2 1 0 4", output: "false", explanation: "Always lands on index 3 which has max jump 0." }
    ],
    constraints: ["1 <= nums.length <= 10^5", "0 <= nums[i] <= 10^5"],
    hints: ["Track the furthest reachable index greedily as you iterate left to right."],
    starterCode: {
      javascript: `function solve(input) {\n  const nums = input.trim().split(/\\s+/).map(Number);\n  return 'false';\n}`,
      python: `def solve(input_str):\n    return 'false'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "false";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "false";\n}`
    },
    sampleTestCases: [
      { input: "2 3 1 1 4", expectedOutput: "true" },
      { input: "3 2 1 0 4", expectedOutput: "false" }
    ],
    hiddenTestCases: [
      { input: "0", expectedOutput: "true" },
      { input: "0 2 3", expectedOutput: "false" },
      { input: "2 0 0", expectedOutput: "true" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const nums = input.trim().split(/\\s+/).map(Number);
  let furthest = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > furthest) return 'false';
    if (i + nums[i] > furthest) furthest = i + nums[i];
  }
  return 'true';
}`
    }
  }
];
