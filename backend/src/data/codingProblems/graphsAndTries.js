export const graphsAndTriesProblems = [
  {
    title: "Connected Components in Undirected Graph",
    slug: "number-of-connected-components-graph",
    difficulty: "Medium",
    category: "dsa",
    topics: ["graphs", "dfs"],
    primaryTopic: "Graphs",
    companies: ["Google", "Meta", "Amazon", "Uber"],
    patterns: ["Graph Traversal", "Union Find"],
    description: "Given n nodes labeled 0 to n - 1 on line 1 and undirected edges u v on subsequent lines, return the number of connected components in the graph.",
    examples: [
      { input: "5\n0 1\n1 2\n3 4", output: "2", explanation: "Components are {0, 1, 2} and {3, 4}." },
      { input: "4\n0 1\n1 2\n2 3", output: "1", explanation: "All 4 nodes form a single component." }
    ],
    constraints: ["1 <= n <= 10^4", "0 <= edges.length <= 2 * 10^4"],
    hints: ["Run DFS/BFS from every unvisited node or unite endpoints with Disjoint Set Union (Union-Find)."],
    starterCode: {
      javascript: `function solve(input) {\n  const lines = input.trim().split('\\n');\n  const n = Number(lines[0].trim());\n  return '0';\n}`,
      python: `def solve(input_str):\n    lines = input_str.strip().split('\\n')\n    n = int(lines[0])\n    return '0'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "0";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "0";\n}`
    },
    sampleTestCases: [
      { input: "5\n0 1\n1 2\n3 4", expectedOutput: "2" },
      { input: "4\n0 1\n1 2\n2 3", expectedOutput: "1" }
    ],
    hiddenTestCases: [
      { input: "4", expectedOutput: "4" },
      { input: "6\n0 1\n2 3\n4 5", expectedOutput: "3" },
      { input: "3\n0 1\n1 2\n2 0", expectedOutput: "1" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const lines = input.trim().split('\\n').map(l => l.trim()).filter(Boolean);
  const n = Number(lines[0]);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let components = n;
  for (let i = 1; i < lines.length; i++) {
    const [u, v] = lines[i].split(/\\s+/).map(Number);
    const pu = find(u), pv = find(v);
    if (pu !== pv) {
      parent[pu] = pv;
      components--;
    }
  }
  return String(components);
}`
    }
  },
  {
    title: "Course Schedule Feasibility (Topological Sort)",
    slug: "course-schedule-cycle-detection",
    difficulty: "Medium",
    category: "dsa",
    topics: ["graphs", "queues"],
    primaryTopic: "Graphs",
    companies: ["Amazon", "Google", "Microsoft", "Meta"],
    patterns: ["Topological Sort", "Graph Traversal"],
    description: "Line 1 specifies total courses numCourses (0 to numCourses - 1). Each subsequent line contains 'course prereq' meaning you must complete prereq before course. Return 'true' if all courses can be finished, or 'false' if a dependency cycle exists.",
    examples: [
      { input: "2\n1 0", output: "true", explanation: "Take course 0 then course 1." },
      { input: "2\n1 0\n0 1", output: "false", explanation: "0 and 1 form a cycle." }
    ],
    constraints: ["1 <= numCourses <= 5000"],
    hints: ["Compute in-degrees and run Kahn's BFS topological sort from zero in-degree vertices."],
    starterCode: {
      javascript: `function solve(input) {\n  const lines = input.trim().split('\\n');\n  return 'false';\n}`,
      python: `def solve(input_str):\n    return 'false'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "false";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "false";\n}`
    },
    sampleTestCases: [
      { input: "2\n1 0", expectedOutput: "true" },
      { input: "2\n1 0\n0 1", expectedOutput: "false" }
    ],
    hiddenTestCases: [
      { input: "4\n1 0\n2 1\n3 2", expectedOutput: "true" },
      { input: "3\n0 1\n1 2\n2 0", expectedOutput: "false" },
      { input: "3", expectedOutput: "true" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const lines = input.trim().split('\\n').map(l => l.trim()).filter(Boolean);
  const n = Number(lines[0]);
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (let i = 1; i < lines.length; i++) {
    const [course, pre] = lines[i].split(/\\s+/).map(Number);
    adj[pre].push(course);
    indeg[course]++;
  }
  const q = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
  let visited = 0;
  while (q.length) {
    const cur = q.shift();
    visited++;
    for (const nxt of adj[cur]) {
      indeg[nxt]--;
      if (indeg[nxt] === 0) q.push(nxt);
    }
  }
  return visited === n ? 'true' : 'false';
}`
    }
  },
  {
    title: "Shortest Path in Unweighted Graph",
    slug: "shortest-path-unweighted-graph",
    difficulty: "Medium",
    category: "dsa",
    topics: ["graphs", "queues"],
    primaryTopic: "Graphs",
    companies: ["Meta", "Uber", "Microsoft", "Amazon"],
    patterns: ["Shortest Path", "Queue / BFS"],
    description: "Line 1 gives n, source, and destination (0-indexed). Subsequent lines list undirected edges u v. Return the minimum number of edges between source and destination, or '-1' if unreachable.",
    examples: [
      { input: "5 0 4\n0 1\n0 2\n1 3\n3 4\n2 4", output: "2", explanation: "Path 0 -> 2 -> 4 uses 2 edges." },
      { input: "4 0 3\n0 1\n2 3", output: "-1", explanation: "Node 3 is disconnected from node 0." }
    ],
    constraints: ["1 <= n <= 10^4"],
    hints: ["Standard BFS expands nodes strictly by distance from source."],
    starterCode: {
      javascript: `function solve(input) {\n  const lines = input.trim().split('\\n');\n  return '-1';\n}`,
      python: `def solve(input_str):\n    return '-1'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "-1";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "-1";\n}`
    },
    sampleTestCases: [
      { input: "5 0 4\n0 1\n0 2\n1 3\n3 4\n2 4", expectedOutput: "2" },
      { input: "4 0 3\n0 1\n2 3", expectedOutput: "-1" }
    ],
    hiddenTestCases: [
      { input: "3 1 1\n0 1", expectedOutput: "0" },
      { input: "6 0 5\n0 1\n1 2\n2 3\n3 4\n4 5\n0 3", expectedOutput: "3" },
      { input: "3 0 2\n0 1\n1 2", expectedOutput: "2" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const lines = input.trim().split('\\n').map(l => l.trim()).filter(Boolean);
  const [n, src, dest] = lines[0].split(/\\s+/).map(Number);
  if (src === dest) return '0';
  const adj = Array.from({ length: n }, () => []);
  for (let i = 1; i < lines.length; i++) {
    const [u, v] = lines[i].split(/\\s+/).map(Number);
    adj[u].push(v);
    adj[v].push(u);
  }
  const dist = new Array(n).fill(-1);
  dist[src] = 0;
  const q = [src];
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    if (cur === dest) return String(dist[cur]);
    for (const nxt of adj[cur]) {
      if (dist[nxt] === -1) {
        dist[nxt] = dist[cur] + 1;
        q.push(nxt);
      }
    }
  }
  return '-1';
}`
    }
  },
  {
    title: "Network Delay Time (Dijkstra)",
    slug: "network-delay-dijkstra",
    difficulty: "Medium",
    category: "dsa",
    topics: ["graphs", "heap"],
    primaryTopic: "Graphs",
    companies: ["Google", "Amazon", "Apple", "Microsoft"],
    patterns: ["Shortest Path", "Heap / Priority Queue"],
    description: "Line 1 specifies n nodes (labeled 1 to n) and signal source node k. Subsequent lines contain directed weighted edges 'u v w' (weight >= 0). Return how long it takes for all n nodes to receive the signal, or '-1' if any node cannot be reached.",
    examples: [
      { input: "4 2\n2 1 1\n2 3 1\n3 4 1", output: "2", explanation: "Signal reaches 1 in 1, 3 in 1, and 4 in 2 units." },
      { input: "2 2\n1 2 1", output: "-1", explanation: "Node 1 cannot be reached from node 2." }
    ],
    constraints: ["1 <= k <= n <= 500", "0 <= w <= 10^4"],
    hints: ["Run Dijkstra's algorithm starting from k and take the maximum over all shortest path distances."],
    starterCode: {
      javascript: `function solve(input) {\n  const lines = input.trim().split('\\n');\n  return '-1';\n}`,
      python: `def solve(input_str):\n    return '-1'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "-1";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "-1";\n}`
    },
    sampleTestCases: [
      { input: "4 2\n2 1 1\n2 3 1\n3 4 1", expectedOutput: "2" },
      { input: "2 2\n1 2 1", expectedOutput: "-1" }
    ],
    hiddenTestCases: [
      { input: "2 1\n1 2 5", expectedOutput: "5" },
      { input: "3 1\n1 2 1\n2 3 2\n1 3 10", expectedOutput: "3" },
      { input: "1 1", expectedOutput: "0" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const lines = input.trim().split('\\n').map(l => l.trim()).filter(Boolean);
  const [n, k] = lines[0].split(/\\s+/).map(Number);
  const adj = Array.from({ length: n + 1 }, () => []);
  for (let i = 1; i < lines.length; i++) {
    const [u, v, w] = lines[i].split(/\\s+/).map(Number);
    adj[u].push([v, w]);
  }
  const dist = new Array(n + 1).fill(Infinity);
  const visited = new Array(n + 1).fill(false);
  dist[k] = 0;
  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    for (let i = 1; i <= n; i++) {
      if (!visited[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    visited[u] = true;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  let maxDist = 0;
  for (let i = 1; i <= n; i++) {
    if (dist[i] === Infinity) return '-1';
    if (dist[i] > maxDist) maxDist = dist[i];
  }
  return String(maxDist);
}`
    }
  },
  {
    title: "Implement Trie (Prefix Tree)",
    slug: "implement-trie-prefix-search",
    difficulty: "Medium",
    category: "dsa",
    topics: ["tries", "strings", "design"],
    primaryTopic: "Tries",
    companies: ["Google", "Amazon", "Microsoft", "Meta"],
    patterns: ["Trie", "String Matching"],
    description: "Simulate a Trie supporting INSERT word, SEARCH word (exact match), and STARTSWITH prefix commands separated by semicolons. Output space-separated 'true' or 'false' for every SEARCH and STARTSWITH query.",
    examples: [
      { input: "INSERT apple;SEARCH apple;SEARCH app;STARTSWITH app;INSERT app;SEARCH app", output: "true false true true", explanation: "'app' is initially a prefix before being inserted as a complete word." },
      { input: "INSERT interview;STARTSWITH inter;SEARCH ace", output: "true false", explanation: "'inter' is a valid prefix while 'ace' was never inserted." }
    ],
    constraints: ["1 <= operations <= 5000", "Lowercase English letters only."],
    hints: ["Each Trie node holds a character-to-child map and an isEndOfWord boolean."],
    starterCode: {
      javascript: `function solve(input) {\n  const ops = input.trim().split(';');\n  return '';\n}`,
      python: `def solve(input_str):\n    ops = input_str.strip().split(';')\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "INSERT apple;SEARCH apple;SEARCH app;STARTSWITH app;INSERT app;SEARCH app", expectedOutput: "true false true true" },
      { input: "INSERT interview;STARTSWITH inter;SEARCH ace", expectedOutput: "true false" }
    ],
    hiddenTestCases: [
      { input: "SEARCH hello;STARTSWITH h;INSERT hello;STARTSWITH hel;SEARCH hello", expectedOutput: "false false true true" },
      { input: "INSERT cat;INSERT car;STARTSWITH ca;SEARCH ca;SEARCH car", expectedOutput: "true false true" },
      { input: "INSERT a;SEARCH a;STARTSWITH a", expectedOutput: "true true" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const ops = input.trim().split(';').map(s => s.trim()).filter(Boolean);
  const root = { children: Object.create(null), end: false };
  const findNode = (word) => {
    let cur = root;
    for (const ch of word) {
      if (!cur.children[ch]) return null;
      cur = cur.children[ch];
    }
    return cur;
  };
  const res = [];
  for (const op of ops) {
    const [cmd, arg = ''] = op.split(/\\s+/);
    if (cmd === 'INSERT') {
      let cur = root;
      for (const ch of arg) {
        if (!cur.children[ch]) cur.children[ch] = { children: Object.create(null), end: false };
        cur = cur.children[ch];
      }
      cur.end = true;
    } else if (cmd === 'SEARCH') {
      const node = findNode(arg);
      res.push(node && node.end ? 'true' : 'false');
    } else if (cmd === 'STARTSWITH') {
      res.push(findNode(arg) ? 'true' : 'false');
    }
  }
  return res.join(' ');
}`
    }
  },
  {
    title: "Longest Common Prefix Using Trie",
    slug: "longest-common-prefix-trie",
    difficulty: "Easy",
    category: "dsa",
    topics: ["tries", "strings"],
    primaryTopic: "Tries",
    companies: ["Adobe", "Google", "Amazon", "Flipkart"],
    patterns: ["Trie", "String Matching"],
    description: "Given space-separated lowercase words, insert them into a Trie and return their longest common prefix string. Return 'NONE' if they share no common prefix.",
    examples: [
      { input: "flower flow flight", output: "fl", explanation: "'fl' is the longest prefix shared across all words." },
      { input: "dog racecar car", output: "NONE", explanation: "Words share no starting letter." }
    ],
    constraints: ["1 <= words.length <= 1000", "1 <= word.length <= 200"],
    hints: ["Walk down from the Trie root as long as a node has exactly one child and is not marked end-of-word."],
    starterCode: {
      javascript: `function solve(input) {\n  const words = input.trim().split(/\\s+/);\n  return 'NONE';\n}`,
      python: `def solve(input_str):\n    words = input_str.strip().split()\n    return 'NONE'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "NONE";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "NONE";\n}`
    },
    sampleTestCases: [
      { input: "flower flow flight", expectedOutput: "fl" },
      { input: "dog racecar car", expectedOutput: "NONE" }
    ],
    hiddenTestCases: [
      { input: "interview internet internal", expectedOutput: "inter" },
      { input: "abc ab a", expectedOutput: "a" },
      { input: "solo", expectedOutput: "solo" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const words = input.trim().split(/\\s+/).filter(Boolean);
  if (!words.length) return 'NONE';
  const root = { children: Object.create(null), end: false };
  for (const w of words) {
    let cur = root;
    for (const ch of w) {
      if (!cur.children[ch]) cur.children[ch] = { children: Object.create(null), end: false };
      cur = cur.children[ch];
    }
    cur.end = true;
  }
  let prefix = '';
  let cur = root;
  while (true) {
    const keys = Object.keys(cur.children);
    if (cur.end || keys.length !== 1) break;
    prefix += keys[0];
    cur = cur.children[keys[0]];
  }
  return prefix || 'NONE';
}`
    }
  }
];
