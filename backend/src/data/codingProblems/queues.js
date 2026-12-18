export const queuesProblems = [
  {
    title: "Queue Operations Using Two Stacks",
    slug: "implement-queue-using-stacks",
    difficulty: "Easy",
    category: "dsa",
    topics: ["queues", "stacks", "design"],
    primaryTopic: "Queues",
    companies: ["Amazon", "Microsoft", "Google", "Flipkart"],
    patterns: ["Queue / BFS", "Stack Design"],
    description: "Implement a FIFO queue using two stacks supporting ENQUEUE x, DEQUEUE, PEEK, and EMPTY operations. Input commands are separated by semicolons. For DEQUEUE and PEEK output the element (or -1 if empty), and for EMPTY output 'true' or 'false'. Join all query outputs with spaces.",
    examples: [
      { input: "ENQUEUE 10;ENQUEUE 20;PEEK;DEQUEUE;PEEK;EMPTY", output: "10 10 20 false", explanation: "Front is 10 before dequeuing, then 20 after dequeuing; queue is non-empty." },
      { input: "ENQUEUE 5;DEQUEUE;EMPTY;PEEK", output: "5 true -1", explanation: "Queue becomes empty after removing 5." }
    ],
    constraints: ["1 <= number of operations <= 10^4", "-10^9 <= x <= 10^9"],
    hints: ["Keep an input stack for pushes and an output stack for pops/peeks.", "Only transfer elements from input stack to output stack when the output stack is empty."],
    starterCode: {
      javascript: `function solve(input) {\n  const ops = input.trim().split(';');\n  // Return space-separated query outputs\n  return '';\n}`,
      python: `def solve(input_str):\n    ops = input_str.strip().split(';')\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "ENQUEUE 10;ENQUEUE 20;PEEK;DEQUEUE;PEEK;EMPTY", expectedOutput: "10 10 20 false" },
      { input: "ENQUEUE 5;DEQUEUE;EMPTY;PEEK", expectedOutput: "5 true -1" }
    ],
    hiddenTestCases: [
      { input: "EMPTY;DEQUEUE;ENQUEUE 7;ENQUEUE 8;DEQUEUE;DEQUEUE;EMPTY", expectedOutput: "true -1 7 8 true" },
      { input: "ENQUEUE 1;ENQUEUE 2;DEQUEUE;ENQUEUE 3;PEEK;DEQUEUE;DEQUEUE", expectedOutput: "1 2 2 3" },
      { input: "ENQUEUE 99;PEEK;PEEK", expectedOutput: "99 99" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const ops = input.trim().split(';').map(s => s.trim()).filter(Boolean);
  const inStack = [];
  const outStack = [];
  const shift = () => {
    if (outStack.length === 0) {
      while (inStack.length) outStack.push(inStack.pop());
    }
  };
  const out = [];
  for (const op of ops) {
    if (op.startsWith('ENQUEUE ')) {
      inStack.push(op.slice(8).trim());
    } else if (op === 'DEQUEUE') {
      shift();
      out.push(outStack.length ? outStack.pop() : '-1');
    } else if (op === 'PEEK') {
      shift();
      out.push(outStack.length ? outStack[outStack.length - 1] : '-1');
    } else if (op === 'EMPTY') {
      out.push(inStack.length === 0 && outStack.length === 0 ? 'true' : 'false');
    }
  }
  return out.join(' ');
}`
    }
  },
  {
    title: "Sliding Window Maximum",
    slug: "sliding-window-maximum",
    difficulty: "Hard",
    category: "dsa",
    topics: ["queues", "sliding-window", "monotonic-stack"],
    primaryTopic: "Queues",
    companies: ["Amazon", "Google", "Meta", "Microsoft"],
    patterns: ["Monotonic Queue", "Sliding Window"],
    description: "Given an integer array and a window size k, return the maximum element inside each contiguous subarray of length k moving from left to right. Output the maxima separated by spaces.",
    examples: [
      { input: "1 3 -1 -3 5 3 6 7\n3", output: "3 3 5 5 6 7", explanation: "Windows of size 3 yield maxima 3, 3, 5, 5, 6, 7." },
      { input: "4 2 12 3\n2", output: "4 12 12", explanation: "Each pair max is 4, 12, 12." }
    ],
    constraints: ["1 <= k <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
    hints: ["Maintain a monotonic decreasing deque storing element indices.", "Discard indices falling outside [i - k + 1, i] from the front and smaller values from the back."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  const nums = line1.trim().split(/\\s+/).map(Number);\n  const k = Number(line2.trim());\n  return '';\n}`,
      python: `def solve(input_str):\n    lines = input_str.strip().split('\\n')\n    nums = list(map(int, lines[0].split()))\n    k = int(lines[1])\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "1 3 -1 -3 5 3 6 7\n3", expectedOutput: "3 3 5 5 6 7" },
      { input: "4 2 12 3\n2", expectedOutput: "4 12 12" }
    ],
    hiddenTestCases: [
      { input: "9 11\n2", expectedOutput: "11" },
      { input: "1 -1\n1", expectedOutput: "1 -1" },
      { input: "7 6 5 4 3 2\n3", expectedOutput: "7 6 5 4" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const nums = line1.trim().split(/\\s+/).map(Number);
  const k = Number(line2.trim());
  const deque = [];
  let head = 0;
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    while (head < deque.length && deque[head] <= i - k) head++;
    while (head < deque.length && nums[deque[deque.length - 1]] <= nums[i]) deque.pop();
    deque.push(i);
    if (i >= k - 1) res.push(nums[deque[head]]);
  }
  return res.join(' ');
}`
    }
  },
  {
    title: "Rotting Oranges BFS Timer",
    slug: "rotting-oranges-bfs-minutes",
    difficulty: "Medium",
    category: "dsa",
    topics: ["queues", "graphs", "matrix"],
    primaryTopic: "Queues",
    companies: ["Amazon", "Microsoft", "Meta", "Uber"],
    patterns: ["Queue / BFS", "Matrix Traversal"],
    description: "In an m x n grid where 0 is empty, 1 is a fresh orange, and 2 is a rotten orange, every minute any fresh orange adjacent 4-directionally to a rotten orange turns rotten. Return the minimum number of minutes until no fresh oranges remain, or '-1' if impossible.",
    examples: [
      { input: "2 1 1\n1 1 0\n0 1 1", output: "4", explanation: "All reachable fresh oranges rot by minute 4." },
      { input: "2 1 1\n0 1 1\n1 0 1", output: "-1", explanation: "Bottom-left orange cannot be reached." }
    ],
    constraints: ["1 <= rows, cols <= 50"],
    hints: ["Seed a BFS queue with all initially rotten cells at minute 0.", "Process level-by-level and decrement the fresh counter on every infection."],
    starterCode: {
      javascript: `function solve(input) {\n  const grid = input.trim().split('\\n').map(r => r.trim().split(/\\s+/).map(Number));\n  return '0';\n}`,
      python: `def solve(input_str):\n    grid = [list(map(int, r.split())) for r in input_str.strip().split('\\n')]\n    return '0'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "0";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "0";\n}`
    },
    sampleTestCases: [
      { input: "2 1 1\n1 1 0\n0 1 1", expectedOutput: "4" },
      { input: "2 1 1\n0 1 1\n1 0 1", expectedOutput: "-1" }
    ],
    hiddenTestCases: [
      { input: "0 2", expectedOutput: "0" },
      { input: "1", expectedOutput: "-1" },
      { input: "2 1 1\n1 2 1\n1 1 2", expectedOutput: "2" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const grid = input.trim().split('\\n').map(r => r.trim().split(/\\s+/).map(Number));
  const rows = grid.length;
  const cols = grid[0].length;
  const queue = [];
  let fresh = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 2) queue.push([r, c]);
      else if (grid[r][c] === 1) fresh++;
    }
  }
  if (fresh === 0) return '0';
  let head = 0;
  let minutes = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < queue.length && fresh > 0) {
    const levelSize = queue.length - head;
    for (let i = 0; i < levelSize; i++) {
      const [r, c] = queue[head++];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 2;
          fresh--;
          queue.push([nr, nc]);
        }
      }
    }
    minutes++;
  }
  return fresh === 0 ? String(minutes) : '-1';
}`
    }
  },
  {
    title: "First Non-Repeating Character in Stream",
    slug: "first-non-repeating-stream",
    difficulty: "Medium",
    category: "dsa",
    topics: ["queues", "strings", "hashing"],
    primaryTopic: "Queues",
    companies: ["Amazon", "Adobe", "Flipkart", "Microsoft"],
    patterns: ["Queue / BFS", "Hash Map"],
    description: "Given a stream of lowercase characters as a single string, after reading each character append the first non-repeating character seen so far to the answer, or '#' if all characters seen so far repeat. Return the constructed string.",
    examples: [
      { input: "aabc", output: "a#bb", explanation: "After 'a' -> 'a'; after 'aa' -> '#'; after 'aab' -> 'b'; after 'aabc' -> 'b'." },
      { input: "zz", output: "z#", explanation: "'z' appears once then repeats." }
    ],
    constraints: ["1 <= stream.length <= 10^5", "Characters are lowercase English letters."],
    hints: ["Push each arriving character into a FIFO queue and increment its frequency.", "Before reading the queue front, pop characters whose frequency exceeds 1."],
    starterCode: {
      javascript: `function solve(input) {\n  const stream = input.trim();\n  return '';\n}`,
      python: `def solve(input_str):\n    stream = input_str.strip()\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "aabc", expectedOutput: "a#bb" },
      { input: "zz", expectedOutput: "z#" }
    ],
    hiddenTestCases: [
      { input: "abcabc", expectedOutput: "aaabc#" },
      { input: "abadbc", expectedOutput: "aabbdd" },
      { input: "x", expectedOutput: "x" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const s = input.trim();
  const freq = new Map();
  const queue = [];
  let head = 0;
  let out = '';
  for (const ch of s) {
    freq.set(ch, (freq.get(ch) || 0) + 1);
    queue.push(ch);
    while (head < queue.length && freq.get(queue[head]) > 1) {
      head++;
    }
    out += head < queue.length ? queue[head] : '#';
  }
  return out;
}`
    }
  }
];
