const BUILD_TREE_JS = `function buildTree(tokens) {
  if (!tokens.length || tokens[0] === 'null') return null;
  const root = { val: Number(tokens[0]), left: null, right: null };
  const q = [root];
  let i = 1;
  while (i < tokens.length && q.length) {
    const node = q.shift();
    if (i < tokens.length && tokens[i] !== 'null') {
      node.left = { val: Number(tokens[i]), left: null, right: null };
      q.push(node.left);
    }
    i++;
    if (i < tokens.length && tokens[i] !== 'null') {
      node.right = { val: Number(tokens[i]), left: null, right: null };
      q.push(node.right);
    }
    i++;
  }
  return root;
}`;

export const treesAndBstProblems = [
  {
    title: "Binary Tree Maximum Depth",
    slug: "binary-tree-maximum-depth",
    difficulty: "Easy",
    category: "dsa",
    topics: ["trees", "recursion", "dfs"],
    primaryTopic: "Trees",
    companies: ["Google", "Amazon", "Adobe", "Microsoft"],
    patterns: ["Tree Traversal", "Recursion"],
    description: "Given a binary tree encoded in level-order format (space-separated node values with 'null' for empty children), return its maximum depth (number of nodes along the longest root-to-leaf path).",
    examples: [
      { input: "3 9 20 null null 15 7", output: "3", explanation: "Root 3 -> 20 -> 15/7 has depth 3." },
      { input: "1 null 2", output: "2", explanation: "Root 1 -> right child 2 has depth 2." }
    ],
    constraints: ["0 <= number of nodes <= 10^4", "-10^4 <= node.val <= 10^4"],
    hints: ["Compute depth recursively: 1 + max(depth(left), depth(right)), or count BFS levels."],
    starterCode: {
      javascript: `function solve(input) {\n  const tokens = input.trim().split(/\\s+/);\n  return '0';\n}`,
      python: `def solve(input_str):\n    tokens = input_str.strip().split()\n    return '0'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "0";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "0";\n}`
    },
    sampleTestCases: [
      { input: "3 9 20 null null 15 7", expectedOutput: "3" },
      { input: "1 null 2", expectedOutput: "2" }
    ],
    hiddenTestCases: [
      { input: "null", expectedOutput: "0" },
      { input: "42", expectedOutput: "1" },
      { input: "1 2 null 3 null 4", expectedOutput: "4" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean);
  ${BUILD_TREE_JS}
  const depth = (node) => !node ? 0 : 1 + Math.max(depth(node.left), depth(node.right));
  return String(depth(buildTree(tokens)));
}`
    }
  },
  {
    title: "Binary Tree Level Order Traversal",
    slug: "binary-tree-level-order-traversal",
    difficulty: "Medium",
    category: "dsa",
    topics: ["trees", "queues"],
    primaryTopic: "Trees",
    companies: ["Amazon", "Meta", "Microsoft", "Flipkart"],
    patterns: ["Tree Traversal", "Queue / BFS"],
    description: "Given a binary tree encoded in level-order format ('null' for absent nodes), compute its level-by-level traversal. Format each level as space-separated integers and separate levels with ' | '. Return 'empty' for an empty tree.",
    examples: [
      { input: "3 9 20 null null 15 7", output: "3 | 9 20 | 15 7", explanation: "Level 0 has [3], Level 1 has [9, 20], Level 2 has [15, 7]." },
      { input: "1", output: "1", explanation: "Single root node." }
    ],
    constraints: ["0 <= number of nodes <= 5000"],
    hints: ["Push the root into a FIFO queue and snapshot queue.length at each level."],
    starterCode: {
      javascript: `function solve(input) {\n  const tokens = input.trim().split(/\\s+/);\n  return '';\n}`,
      python: `def solve(input_str):\n    tokens = input_str.strip().split()\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "3 9 20 null null 15 7", expectedOutput: "3 | 9 20 | 15 7" },
      { input: "1", expectedOutput: "1" }
    ],
    hiddenTestCases: [
      { input: "null", expectedOutput: "empty" },
      { input: "1 2 3 4 null null 5", expectedOutput: "1 | 2 3 | 4 5" },
      { input: "10 null 20 null 30", expectedOutput: "10 | 20 | 30" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean);
  ${BUILD_TREE_JS}
  const root = buildTree(tokens);
  if (!root) return 'empty';
  const levels = [];
  const q = [root];
  while (q.length) {
    const size = q.length;
    const vals = [];
    for (let i = 0; i < size; i++) {
      const n = q.shift();
      vals.push(n.val);
      if (n.left) q.push(n.left);
      if (n.right) q.push(n.right);
    }
    levels.push(vals.join(' '));
  }
  return levels.join(' | ');
}`
    }
  },
  {
    title: "Invert Binary Tree Mirror",
    slug: "invert-binary-tree-mirror",
    difficulty: "Easy",
    category: "dsa",
    topics: ["trees", "recursion", "dfs"],
    primaryTopic: "Trees",
    companies: ["Google", "Apple", "Adobe", "Amazon"],
    patterns: ["Tree Traversal", "Recursion"],
    description: "Given a binary tree in level-order encoding ('null' for missing children), invert (mirror) every left and right subtree and return the resulting nodes in compact level-order format (skipping missing 'null' placeholders or 'empty' if empty).",
    examples: [
      { input: "4 2 7 1 3 6 9", output: "4 7 2 9 6 3 1", explanation: "Swapping children yields [4, 7, 2, 9, 6, 3, 1]." },
      { input: "2 1 3", output: "2 3 1", explanation: "Left child 1 and right child 3 swap positions." }
    ],
    constraints: ["0 <= number of nodes <= 5000"],
    hints: ["At each node, swap node.left and node.right, then recurse on both subtrees."],
    starterCode: {
      javascript: `function solve(input) {\n  const tokens = input.trim().split(/\\s+/);\n  return '';\n}`,
      python: `def solve(input_str):\n    tokens = input_str.strip().split()\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "4 2 7 1 3 6 9", expectedOutput: "4 7 2 9 6 3 1" },
      { input: "2 1 3", expectedOutput: "2 3 1" }
    ],
    hiddenTestCases: [
      { input: "null", expectedOutput: "empty" },
      { input: "1 2 null", expectedOutput: "1 2" },
      { input: "5 3 8 1 4 null 10", expectedOutput: "5 8 3 10 4 1" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean);
  ${BUILD_TREE_JS}
  const invert = (node) => {
    if (!node) return null;
    const tmp = node.left;
    node.left = invert(node.right);
    node.right = invert(tmp);
    return node;
  };
  const root = invert(buildTree(tokens));
  if (!root) return 'empty';
  const res = [];
  const q = [root];
  while (q.length) {
    const n = q.shift();
    res.push(n.val);
    if (n.left) q.push(n.left);
    if (n.right) q.push(n.right);
  }
  return res.join(' ');
}`
    }
  },
  {
    title: "Lowest Common Ancestor of Binary Tree",
    slug: "lowest-common-ancestor-binary-tree",
    difficulty: "Medium",
    category: "dsa",
    topics: ["trees", "dfs", "recursion"],
    primaryTopic: "Trees",
    companies: ["Meta", "Google", "Amazon", "Microsoft"],
    patterns: ["Tree Traversal", "Recursion"],
    description: "Given a binary tree with unique integer node values on line 1 (level-order with 'null') and two target node values p and q on line 2, find the value of their lowest common ancestor (LCA).",
    examples: [
      { input: "3 5 1 6 2 0 8 null null 7 4\n5 1", output: "3", explanation: "The LCA of nodes 5 and 1 is 3." },
      { input: "3 5 1 6 2 0 8 null null 7 4\n5 4", output: "5", explanation: "A node can be an ancestor of itself." }
    ],
    constraints: ["All node values are unique.", "Both p and q exist in the tree."],
    hints: ["If current node equals p or q, return it. Otherwise search left and right subtrees; if both return non-null, current node is the LCA."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  const tokens = line1.trim().split(/\\s+/);\n  const [p, q] = line2.trim().split(/\\s+/).map(Number);\n  return '';\n}`,
      python: `def solve(input_str):\n    lines = input_str.strip().split('\\n')\n    tokens = lines[0].split()\n    p, q = map(int, lines[1].split())\n    return ''`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "";\n}`
    },
    sampleTestCases: [
      { input: "3 5 1 6 2 0 8 null null 7 4\n5 1", expectedOutput: "3" },
      { input: "3 5 1 6 2 0 8 null null 7 4\n5 4", expectedOutput: "5" }
    ],
    hiddenTestCases: [
      { input: "3 5 1 6 2 0 8 null null 7 4\n6 4", expectedOutput: "5" },
      { input: "1 2\n1 2", expectedOutput: "1" },
      { input: "10 5 15 2 7 12 20\n12 20", expectedOutput: "15" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const tokens = line1.trim().split(/\\s+/).filter(Boolean);
  const [p, q] = line2.trim().split(/\\s+/).map(Number);
  ${BUILD_TREE_JS}
  const lca = (node) => {
    if (!node || node.val === p || node.val === q) return node;
    const L = lca(node.left);
    const R = lca(node.right);
    if (L && R) return node;
    return L || R;
  };
  const ans = lca(buildTree(tokens));
  return ans ? String(ans.val) : '-1';
}`
    }
  },
  {
    title: "Validate Binary Search Tree",
    slug: "validate-binary-search-tree",
    difficulty: "Medium",
    category: "dsa",
    topics: ["bst", "trees", "dfs"],
    primaryTopic: "Binary Search Trees",
    companies: ["Amazon", "Microsoft", "Meta", "Google"],
    patterns: ["Binary Search Tree", "Tree Traversal"],
    description: "Given a binary tree in level-order format ('null' for empty children), determine if it is a strictly valid Binary Search Tree (left subtree values strictly less than root, right subtree values strictly greater than root). Return 'true' or 'false'.",
    examples: [
      { input: "2 1 3", output: "true", explanation: "1 < 2 < 3 satisfies strict BST bounds." },
      { input: "5 1 4 null null 3 6", output: "false", explanation: "Root is 5 but right child 4 < 5." }
    ],
    constraints: ["1 <= number of nodes <= 10^4", "-2^31 <= node.val <= 2^31 - 1"],
    hints: ["Pass valid open interval bounds (min, max) down recursively instead of only checking immediate children."],
    starterCode: {
      javascript: `function solve(input) {\n  const tokens = input.trim().split(/\\s+/);\n  return 'false';\n}`,
      python: `def solve(input_str):\n    tokens = input_str.strip().split()\n    return 'false'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "false";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "false";\n}`
    },
    sampleTestCases: [
      { input: "2 1 3", expectedOutput: "true" },
      { input: "5 1 4 null null 3 6", expectedOutput: "false" }
    ],
    hiddenTestCases: [
      { input: "10 5 15 null null 6 20", expectedOutput: "false" },
      { input: "2 2 2", expectedOutput: "false" },
      { input: "8 3 10 1 6 null 14", expectedOutput: "true" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean);
  ${BUILD_TREE_JS}
  const validate = (node, min, max) => {
    if (!node) return true;
    if (node.val <= min || node.val >= max) return false;
    return validate(node.left, min, node.val) && validate(node.right, node.val, max);
  };
  return validate(buildTree(tokens), -Infinity, Infinity) ? 'true' : 'false';
}`
    }
  },
  {
    title: "Search in a Binary Search Tree",
    slug: "search-in-binary-search-tree",
    difficulty: "Easy",
    category: "dsa",
    topics: ["bst", "trees", "binary-search"],
    primaryTopic: "Binary Search Trees",
    companies: ["Google", "Adobe", "Amazon"],
    patterns: ["Binary Search Tree", "Binary Search"],
    description: "Given a BST on line 1 (level-order with 'null') and a target integer on line 2, find the node equal to target and return its subtree's values in BFS order separated by spaces, or '-1' if not found.",
    examples: [
      { input: "4 2 7 1 3\n2", output: "2 1 3", explanation: "Node 2 has left child 1 and right child 3." },
      { input: "4 2 7 1 3\n5", output: "-1", explanation: "Value 5 is not present in the BST." }
    ],
    constraints: ["1 <= number of nodes <= 5000"],
    hints: ["Compare target with current node value to move strictly left or right in O(h) time."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  return '-1';\n}`,
      python: `def solve(input_str):\n    return '-1'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "-1";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "-1";\n}`
    },
    sampleTestCases: [
      { input: "4 2 7 1 3\n2", expectedOutput: "2 1 3" },
      { input: "4 2 7 1 3\n5", expectedOutput: "-1" }
    ],
    hiddenTestCases: [
      { input: "10 5 15 2 7 12 20\n15", expectedOutput: "15 12 20" },
      { input: "10 5 15\n10", expectedOutput: "10 5 15" },
      { input: "8\n8", expectedOutput: "8" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const tokens = line1.trim().split(/\\s+/).filter(Boolean);
  const target = Number(line2.trim());
  ${BUILD_TREE_JS}
  let curr = buildTree(tokens);
  while (curr && curr.val !== target) {
    curr = target < curr.val ? curr.left : curr.right;
  }
  if (!curr) return '-1';
  const out = [];
  const q = [curr];
  while (q.length) {
    const n = q.shift();
    out.push(n.val);
    if (n.left) q.push(n.left);
    if (n.right) q.push(n.right);
  }
  return out.join(' ');
}`
    }
  },
  {
    title: "Kth Smallest Element in a BST",
    slug: "kth-smallest-element-in-bst",
    difficulty: "Medium",
    category: "dsa",
    topics: ["bst", "trees", "dfs"],
    primaryTopic: "Binary Search Trees",
    companies: ["Amazon", "Google", "Uber", "Meta"],
    patterns: ["Binary Search Tree", "Tree Traversal"],
    description: "Given a valid BST on line 1 (level-order with 'null') and an integer k on line 2 (1-indexed), find the kth smallest value stored in the BST.",
    examples: [
      { input: "3 1 4 null 2\n1", output: "1", explanation: "Inorder sequence is [1, 2, 3, 4], so 1st smallest is 1." },
      { input: "5 3 6 2 4 null null 1\n3", output: "3", explanation: "Inorder sequence is [1, 2, 3, 4, 5, 6], 3rd smallest is 3." }
    ],
    constraints: ["1 <= k <= number of nodes <= 10^4"],
    hints: ["An inorder traversal visits BST nodes in ascending sorted order."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  return '0';\n}`,
      python: `def solve(input_str):\n    return '0'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "0";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "0";\n}`
    },
    sampleTestCases: [
      { input: "3 1 4 null 2\n1", expectedOutput: "1" },
      { input: "5 3 6 2 4 null null 1\n3", expectedOutput: "3" }
    ],
    hiddenTestCases: [
      { input: "5 3 6 2 4 null null 1\n6", expectedOutput: "6" },
      { input: "10 5 15 2 7 12 20\n4", expectedOutput: "10" },
      { input: "42\n1", expectedOutput: "42" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const tokens = line1.trim().split(/\\s+/).filter(Boolean);
  let k = Number(line2.trim());
  ${BUILD_TREE_JS}
  const stack = [];
  let curr = buildTree(tokens);
  while (curr || stack.length) {
    while (curr) {
      stack.push(curr);
      curr = curr.left;
    }
    curr = stack.pop();
    k--;
    if (k === 0) return String(curr.val);
    curr = curr.right;
  }
  return '-1';
}`
    }
  },
  {
    title: "Lowest Common Ancestor of a BST",
    slug: "lca-in-binary-search-tree",
    difficulty: "Easy",
    category: "dsa",
    topics: ["bst", "trees"],
    primaryTopic: "Binary Search Trees",
    companies: ["Meta", "Microsoft", "Amazon", "Adobe"],
    patterns: ["Binary Search Tree"],
    description: "Given a Binary Search Tree on line 1 (level-order with 'null') and two node values p and q on line 2, find the value of their lowest common ancestor taking advantage of BST ordering.",
    examples: [
      { input: "6 2 8 0 4 7 9 null null 3 5\n2 8", output: "6", explanation: "2 < 6 < 8 so 6 is the split point and LCA." },
      { input: "6 2 8 0 4 7 9 null null 3 5\n2 4", output: "2", explanation: "Both lie at or left of 6, and 2 splits them." }
    ],
    constraints: ["All node values are unique.", "p and q exist in the BST."],
    hints: ["If both p and q are less than root.val, walk left; if both greater, walk right; otherwise return root.val."],
    starterCode: {
      javascript: `function solve(input) {\n  const [line1, line2] = input.trim().split('\\n');\n  return '0';\n}`,
      python: `def solve(input_str):\n    return '0'`,
      java: `public class Solution {\n    public static String solve(String input) {\n        return "0";\n    }\n}`,
      cpp: `#include <string>\nstd::string solve(std::string input) {\n    return "0";\n}`
    },
    sampleTestCases: [
      { input: "6 2 8 0 4 7 9 null null 3 5\n2 8", expectedOutput: "6" },
      { input: "6 2 8 0 4 7 9 null null 3 5\n2 4", expectedOutput: "2" }
    ],
    hiddenTestCases: [
      { input: "6 2 8 0 4 7 9 null null 3 5\n3 5", expectedOutput: "4" },
      { input: "6 2 8 0 4 7 9 null null 3 5\n7 9", expectedOutput: "8" },
      { input: "2 1\n2 1", expectedOutput: "2" }
    ],
    referenceSolution: {
      javascript: `function solve(input) {
  const [line1, line2] = input.trim().split('\\n');
  const tokens = line1.trim().split(/\\s+/).filter(Boolean);
  const [p, q] = line2.trim().split(/\\s+/).map(Number);
  ${BUILD_TREE_JS}
  let curr = buildTree(tokens);
  while (curr) {
    if (p < curr.val && q < curr.val) curr = curr.left;
    else if (p > curr.val && q > curr.val) curr = curr.right;
    else return String(curr.val);
  }
  return '-1';
}`
    }
  }
];
