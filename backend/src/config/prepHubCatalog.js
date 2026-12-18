/**
 * Original educational curriculum for Prep Hub across 8 core engineering categories.
 * Every category includes Beginner, Intermediate, and Advanced learning paths,
 * organized into modules -> topics -> subtopics, estimated completion times,
 * interview takeaways, curated public documentation links, and mock practice links.
 */

export const LEARNING_PATHS = ['Beginner', 'Intermediate', 'Advanced'];

export const PREP_HUB_CATEGORIES = [
  {
    id: 'dsa',
    title: 'Data Structures and Algorithms',
    shortTitle: 'DSA',
    catalogCategory: 'DSA',
    iconName: 'Code2',
    accent: '#3b82f6',
    description:
      'Build rock-solid problem-solving intuition across arrays, hashing, recursion, trees, graphs, greedy algorithms, and dynamic programming.',
    modules: [
      {
        id: 'dsa-foundations',
        title: 'Module 1: Complexity & Linear Structures',
        path: 'Beginner',
        description: 'Master asymptotic notation, contiguous memory manipulation, and pointer-based traversal patterns.',
        topics: [
          {
            id: 'dsa-big-o-arrays',
            title: 'Asymptotic Complexity & Dynamic Arrays',
            difficulty: 'Beginner',
            estimatedMinutes: 30,
            summary:
              'Understand how Big-O, Big-Omega, and amortized growth govern memory allocation, resizing cost, and loop bounds in coding interviews.',
            subtopics: [
              'Time vs space complexity trade-offs',
              'Amortized O(1) resizing in dynamic arrays',
              'Prefix sums and range-sum preprocessing',
              'In-place array rotation and partitioning'
            ],
            keyTakeaways: [
              'Always clarify input bounds (N up to 10^5 implies O(N) or O(N log N), never O(N^2)).',
              'Prefix sums convert repeated subarray range queries from O(N) to O(1).'
            ],
            resources: [
              { title: 'Time Complexity Overview', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Time_complexity' },
              { title: 'VisuAlgo Array & Sorting Visualizations', type: 'Interactive', url: 'https://visualgo.net/en/sorting' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Arrays, Strings & Two Pointers'
          },
          {
            id: 'dsa-two-pointers-sliding',
            title: 'Two Pointers & Sliding Window',
            difficulty: 'Beginner',
            estimatedMinutes: 40,
            summary:
              'Eliminate nested loops on sorted arrays and contiguous substrings using converging pointers and fixed/variable sliding windows.',
            subtopics: [
              'Opposite-direction two pointers on sorted arrays',
              'Fast and slow runner pointers',
              'Fixed-size sliding window aggregation',
              'Variable window expand/shrink invariant'
            ],
            keyTakeaways: [
              'Define the exact window validity invariant before writing the while loop.',
              'Each element enters and leaves the window at most once, keeping complexity O(N).'
            ],
            resources: [
              { title: 'Sliding Window & Two-Pointer Technique Guide', type: 'Documentation', url: 'https://en.wikipedia.org/wiki/Two-pointer_technique' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Binary Search & Sliding Window'
          },
          {
            id: 'dsa-hashing-stacks',
            title: 'Hashing, Stacks & Queues',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Trade O(N) memory for O(1) expected lookup using hash tables, and model LIFO/FIFO workflows with monotonic stacks and queues.',
            subtopics: [
              'Hash collisions, load factor, and open addressing vs chaining',
              'Frequency maps and Two-Sum complement lookups',
              'Monotonic stack for next-greater-element problems',
              'Deque for sliding window maximum'
            ],
            keyTakeaways: [
              'Monotonic stacks preserve candidate ordering while popping dominated elements in amortized O(1).',
              'Clarify whether keys require ordering (balanced BST) or O(1) lookup (hash map).'
            ],
            resources: [
              { title: 'Hash Table Architecture', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Hash_table' },
              { title: 'Stack & Queue Visuals', type: 'Interactive', url: 'https://visualgo.net/en/list' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Linked Lists, Stacks & Queues'
          }
        ]
      },
      {
        id: 'dsa-trees-search',
        title: 'Module 2: Binary Search, Trees & Heaps',
        path: 'Intermediate',
        description: 'Apply divide-and-conquer search spaces and hierarchical tree traversals.',
        topics: [
          {
            id: 'dsa-binary-search-answer',
            title: 'Binary Search on Answer Space',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Generalize binary search beyond sorted arrays to any monotonic feasibility predicate over integers or real numbers.',
            subtopics: [
              'Lower-bound vs upper-bound boundary invariants',
              'Overflow-safe midpoint calculation',
              'Rotated sorted array pivot search',
              'Monotonic feasibility check functions (min-max allocation)'
            ],
            keyTakeaways: [
              'State clearly what `lo` and `hi` represent and whether the search interval is `[lo, hi]` or `[lo, hi)`.',
              'Whenever a prompt asks for "minimum possible maximum" or "maximum possible minimum", test for monotonicity.'
            ],
            resources: [
              { title: 'Binary Search Algorithm Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Binary_search' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Binary Search & Sliding Window'
          },
          {
            id: 'dsa-trees-bst',
            title: 'Binary Trees, BSTs & DFS/BFS Traversals',
            difficulty: 'Intermediate',
            estimatedMinutes: 50,
            summary:
              'Traverse trees recursively and iteratively, validate BST properties, and solve lowest-common-ancestor problems.',
            subtopics: [
              'Preorder, Inorder, Postorder, and Level-order (BFS) traversals',
              'Diameter, balanced height, and path-sum DFS patterns',
              'BST validation using lower/upper bounds',
              'Lowest Common Ancestor (LCA) and tree serialization'
            ],
            keyTakeaways: [
              'Inorder traversal of a valid BST yields keys in strictly non-decreasing order.',
              'Decide whether a node passes state downward (top-down) or aggregates values upward (bottom-up).'
            ],
            resources: [
              { title: 'Binary Search Tree Visualization', type: 'Interactive', url: 'https://visualgo.net/en/bst' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Trees, BST & Tree Traversals'
          },
          {
            id: 'dsa-heaps-greedy',
            title: 'Heaps, Priority Queues & Greedy Intervals',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Maintain dynamic top-K statistics with min/max heaps and prove optimal greedy interval schedules.',
            subtopics: [
              'Heapify O(N) vs N insertions O(N log N)',
              'Top-K elements and K-way sorted merge',
              'Two-heap median maintenance',
              'Interval merging and greedy end-time sorting'
            ],
            keyTakeaways: [
              'For streaming Top-K largest items, use a min-heap of size K so the smallest candidate sits at the root.',
              'Interval scheduling maximizes non-overlapping picks when sorted by earliest finish time.'
            ],
            resources: [
              { title: 'Binary Heap Visualization', type: 'Interactive', url: 'https://visualgo.net/en/heap' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Heaps & Priority Queues'
          }
        ]
      },
      {
        id: 'dsa-graphs-dp',
        title: 'Module 3: Graphs, Dynamic Programming & Tries',
        path: 'Advanced',
        description: 'Tackle state-space modeling, shortest paths, union-find, and memoized recurrence relations.',
        topics: [
          {
            id: 'dsa-graphs-shortest-path',
            title: 'Graph Traversals, Topological Sort & Shortest Paths',
            difficulty: 'Advanced',
            estimatedMinutes: 60,
            summary:
              'Model real-world dependency networks and weighted graphs using BFS, DFS cycle detection, Kahn’s algorithm, Dijkstra, and Disjoint Set Union.',
            subtopics: [
              'Adjacency list vs matrix & multi-source BFS',
              'Directed cycle detection (3-color DFS) & Kahn’s topological sort',
              'Dijkstra’s shortest path with priority queue',
              'Disjoint Set Union (Union by Rank + Path Compression)'
            ],
            keyTakeaways: [
              'Always track `visited` upon enqueueing in BFS to avoid exponential duplicate states.',
              'Dijkstra assumes non-negative edge weights; negative weights require Bellman-Ford.'
            ],
            resources: [
              { title: 'Graph Traversal & Shortest Path Visualizations', type: 'Interactive', url: 'https://visualgo.net/en/sssp' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Graphs, BFS, DFS & Shortest Path'
          },
          {
            id: 'dsa-dynamic-programming',
            title: 'Dynamic Programming & State Transitions',
            difficulty: 'Advanced',
            estimatedMinutes: 65,
            summary:
              'Identify overlapping subproblems, formulate recurrence relations, and optimize 2D DP tables down to 1D space.',
            subtopics: [
              '1D DP: House Robber, Climbing Stairs & LIS',
              '0/1 Knapsack vs Unbounded Knapsack transitions',
              'Grid paths, Edit Distance & LCS (2D DP)',
              'Space-optimized rolling arrays and DP on trees'
            ],
            keyTakeaways: [
              'Start with top-down recursion + memoization (`state -> answer`), then convert to bottom-up if stack depth is risky.',
              'For 0/1 knapsack in 1D space, iterate capacity backwards; for unbounded knapsack, iterate forwards.'
            ],
            resources: [
              { title: 'Dynamic Programming Principles', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Dynamic_programming' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Dynamic Programming & Recursion'
          },
          {
            id: 'dsa-tries-backtracking',
            title: 'Tries & Constraint Backtracking',
            difficulty: 'Advanced',
            estimatedMinutes: 50,
            summary:
              'Build prefix search trees for dictionary autocomplete and prune exponential search spaces with backtracking.',
            subtopics: [
              'Trie insertion, prefix lookup, and word deletion',
              'Bitwise Trie for maximum XOR pair queries',
              'Subsets, permutations, and combination sum pruning',
              'N-Queens & constraint propagation'
            ],
            keyTakeaways: [
              'Deduplicate sorted backtracking candidates by skipping `i > start && nums[i] === nums[i - 1]`.',
              'Always undo state mutations immediately after the recursive call returns.'
            ],
            resources: [
              { title: 'Trie Data Structure Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Trie' }
            ],
            practiceCategory: 'DSA',
            practiceTopic: 'Tries & Advanced Data Structures'
          }
        ]
      }
    ]
  },
  {
    id: 'core-cs',
    title: 'Core Computer Science',
    shortTitle: 'Core CS',
    catalogCategory: 'Computer Science',
    iconName: 'Cpu',
    accent: '#8b5cf6',
    description:
      'Bridge the gap between high-level code and hardware: computer organization, memory hierarchy, compilers, automata, and concurrency fundamentals.',
    modules: [
      {
        id: 'cs-architecture-basics',
        title: 'Module 1: Computer Architecture & Data Representation',
        path: 'Beginner',
        description: 'Understand binary representation, CPU instruction cycles, registers, and memory addressing.',
        topics: [
          {
            id: 'cs-binary-cpu',
            title: 'Binary Representation, Endianness & Instruction Cycle',
            difficulty: 'Beginner',
            estimatedMinutes: 30,
            summary:
              'Learn two’s complement integers, IEEE-754 floating point trade-offs, big vs little endian byte ordering, and Fetch-Decode-Execute cycles.',
            subtopics: [
              'Two’s complement arithmetic and signed overflow',
              'IEEE-754 floating-point precision caveats',
              'Little-endian vs big-endian memory layout',
              'ALU, Program Counter, registers, and Fetch-Decode-Execute'
            ],
            keyTakeaways: [
              'Never compare floating-point numbers with exact `==` due to binary rounding errors.',
              'Network protocols use big-endian ("network byte order") while x86/ARM typically default to little-endian.'
            ],
            resources: [
              { title: 'IEEE 754 Floating-Point Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/IEEE_754' }
            ],
            practiceCategory: 'C',
            practiceTopic: 'Structures, Unions & Bit Fields'
          },
          {
            id: 'cs-memory-hierarchy',
            title: 'Memory Hierarchy, CPU Caches & Locality',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'See why contiguous arrays dramatically outperform linked lists in modern CPUs via L1/L2/L3 cache lines and spatial locality.',
            subtopics: [
              'Register -> L1/L2/L3 Cache -> RAM -> SSD latency orders of magnitude',
              'Temporal vs spatial locality',
              'Cache lines, cache misses (compulsory, capacity, conflict)',
              'False sharing across multi-core threads'
            ],
            keyTakeaways: [
              'Row-major traversal in C/Java/Python aligns with cache lines; column-major traversal causes cache thrashing.',
              'Write-back caches defer RAM writes until eviction, improving throughput.'
            ],
            resources: [
              { title: 'CPU Cache & Locality Guide', type: 'Reference', url: 'https://en.wikipedia.org/wiki/CPU_cache' }
            ],
            practiceCategory: 'Performance & Optimization',
            practiceTopic: 'CPU & Memory Profiling, Flame Graphs & Allocation Tracking'
          }
        ]
      },
      {
        id: 'cs-compilers-runtime',
        title: 'Module 2: Compilers, Linkers & Runtime Execution',
        path: 'Intermediate',
        description: 'Trace source code from lexical analysis to executable binaries, stack frames, and garbage collection.',
        topics: [
          {
            id: 'cs-compilation-linking',
            title: 'Compilation Pipeline, Stack vs Heap & Calling Conventions',
            difficulty: 'Intermediate',
            estimatedMinutes: 40,
            summary:
              'Follow preprocessing, AST parsing, IR generation, static/dynamic linking, and runtime stack frame layouts.',
            subtopics: [
              'Lexer -> Parser -> Semantic Analysis -> IR -> Codegen',
              'Static (.a/.lib) vs Dynamic (.so/.dll) linking',
              'Call stack frames, return addresses, and stack overflow',
              'Heap fragmentation and custom memory allocators'
            ],
            keyTakeaways: [
              'Stack allocation moves a single stack pointer in O(1); heap allocation searches free lists and requires synchronization.',
              'Tail-call optimization reuses the active stack frame when supported by the compiler.'
            ],
            resources: [
              { title: 'Compiler Pipeline Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Compiler' }
            ],
            practiceCategory: 'C',
            practiceTopic: 'Compilation Stages (Preprocess, Compile, Assemble, Link)'
          },
          {
            id: 'cs-gc-jit',
            title: 'Garbage Collection & JIT Compilation',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Compare reference counting, mark-and-sweep, generational GC, and Just-In-Time hotspot optimization.',
            subtopics: [
              'Reference counting and cyclic reference leaks',
              'Mark-and-sweep and stop-the-world pauses',
              'Generational hypothesis (Eden, Survivor, Tenured)',
              'Interpreter vs JIT hot-path compilation'
            ],
            keyTakeaways: [
              'Most objects die young, which makes copying young-generation collectors remarkably fast.',
              'Reference counting needs weak references (or cycle detectors) to prevent memory leaks in graphs.'
            ],
            resources: [
              { title: 'Garbage Collection in Computer Science', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Garbage_collection_(computer_science)' }
            ],
            practiceCategory: 'Java',
            practiceTopic: 'Memory Management & Garbage Collection'
          }
        ]
      },
      {
        id: 'cs-concurrency-theory',
        title: 'Module 3: Concurrency Models, Atomicity & Theory of Computation',
        path: 'Advanced',
        description: 'Reason about lock-free memory ordering, Amdahl’s law, and decidability bounds.',
        topics: [
          {
            id: 'cs-memory-models-cas',
            title: 'Hardware Atomicity, Compare-And-Swap & Amdahl’s Law',
            difficulty: 'Advanced',
            estimatedMinutes: 50,
            summary:
              'Understand CPU memory fences, Compare-And-Swap (CAS) loops, ABA problems, and theoretical parallel speedup ceilings.',
            subtopics: [
              'Instruction reordering and memory barriers',
              'Atomic Compare-And-Swap (CAS) and lock-free stacks',
              'The ABA problem and tagged pointers',
              'Amdahl’s Law vs Gustafson’s Law'
            ],
            keyTakeaways: [
              'Even a small serial bottleneck strictly caps maximum parallel speedup regardless of core count (Amdahl’s Law).',
              'Volatile variables establish visibility guarantees in languages like Java/C#, not compound atomicity.'
            ],
            resources: [
              { title: 'Compare-and-Swap Algorithm', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Compare-and-swap' }
            ],
            practiceCategory: 'Performance & Optimization',
            practiceTopic: 'High-Throughput Concurrency & Lock-Free Data Structures'
          }
        ]
      }
    ]
  },
  {
    id: 'system-design',
    title: 'System Design',
    shortTitle: 'System Design',
    catalogCategory: 'System Design',
    iconName: 'Layers',
    accent: '#06b6d4',
    description:
      'Design scalable, fault-tolerant distributed architectures covering load balancing, caching, sharding, queues, rate limiting, and real-world HLD case studies.',
    modules: [
      {
        id: 'sd-foundations',
        title: 'Module 1: Scalability, Networking & Back-of-Envelope Sizing',
        path: 'Beginner',
        description: 'Learn foundational building blocks for scaling from 100 to 10M+ daily active users.',
        topics: [
          {
            id: 'sd-scaling-proxies',
            title: 'Horizontal vs Vertical Scaling, Load Balancers & Proxies',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Compare stateless application tiers, L4 vs L7 load balancing, health checks, and reverse proxy responsibilities.',
            subtopics: [
              'Vertical scaling limits vs horizontal stateless tiers',
              'Forward proxy vs Reverse proxy (SSL termination, compression)',
              'Load balancing algorithms: Round Robin, Least Connections, Consistent Hashing',
              'Active vs passive health checks and graceful draining'
            ],
            keyTakeaways: [
              'Keep application servers stateless (store sessions in Redis/DB) so any node can handle any request.',
              'L7 load balancers can route by HTTP path/headers while L4 routes purely by IP/TCP port at lower overhead.'
            ],
            resources: [
              { title: 'Load Balancing Architecture', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Load_balancing_(computing)' }
            ],
            practiceCategory: 'System Design',
            practiceTopic: 'Load Balancing & Reverse Proxies'
          },
          {
            id: 'sd-caching-cdn',
            title: 'Caching Strategies, Eviction & CDNs',
            difficulty: 'Beginner',
            estimatedMinutes: 40,
            summary:
              'Slash read latency using edge CDNs, Redis cache-aside patterns, TTL tuning, and thundering-herd protection.',
            subtopics: [
              'Cache-Aside, Read-Through, Write-Through & Write-Behind',
              'Eviction policies: LRU, LFU, FIFO',
              'Cache stampede, cache penetration & bloom filters',
              'Static vs dynamic CDN caching and cache invalidation'
            ],
            keyTakeaways: [
              'Cache-Aside is resilient because cache failure degrades cleanly to DB reads rather than breaking writes.',
              'Add jitter to cache TTLs so keys do not expire simultaneously and overload the primary DB.'
            ],
            resources: [
              { title: 'Cache Replacement Policies', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Cache_replacement_policies' }
            ],
            practiceCategory: 'System Design',
            practiceTopic: 'Caching Strategies (Redis, Memcached, Cache-Aside)'
          }
        ]
      },
      {
        id: 'sd-data-messaging',
        title: 'Module 2: Data Partitioning, CAP Theorem & Asynchronous Queues',
        path: 'Intermediate',
        description: 'Architect high-throughput storage layers and decoupled asynchronous event pipelines.',
        topics: [
          {
            id: 'sd-cap-sharding',
            title: 'Replication, Partitioning (Sharding) & CAP/PACELC',
            difficulty: 'Intermediate',
            estimatedMinutes: 50,
            summary:
              'Balance consistency, availability, and partition tolerance across leader-follower replication and range/hash shards.',
            subtopics: [
              'Single-leader vs multi-leader vs leaderless replication',
              'Replication lag and read-your-own-writes guarantees',
              'Horizontal sharding keys, hot partitions & consistent hashing',
              'CAP vs PACELC tradeoffs (latency vs consistency during normal operation)'
            ],
            keyTakeaways: [
              'Network partitions are unavoidable, so distributed storage chooses between CP (reject stale reads/writes) and AP (serve available data).',
              'Avoid monotonic timestamp shard keys, which funnel 100% of new writes onto the newest shard.'
            ],
            resources: [
              { title: 'CAP Theorem Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/CAP_theorem' }
            ],
            practiceCategory: 'System Design',
            practiceTopic: 'Database Sharding, Partitioning & Replication'
          },
          {
            id: 'sd-queues-ratelimit',
            title: 'Message Queues, Idempotency & Rate Limiting',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Absorb traffic spikes with Kafka/RabbitMQ, guarantee at-least-once consumer safety, and enforce distributed rate limits.',
            subtopics: [
              'Point-to-point queues vs Pub/Sub event streams',
              'At-least-once delivery & idempotency keys',
              'Dead-letter queues (DLQ) and exponential backoff with jitter',
              'Rate limiting: Token Bucket, Leaky Bucket & Sliding Window Log'
            ],
            keyTakeaways: [
              'Exactly-once processing end-to-end is achieved practically by combining at-least-once delivery with idempotent consumers.',
              'Token Bucket supports controlled traffic bursts while enforcing an average sustained rate.'
            ],
            resources: [
              { title: 'Token Bucket Rate Limiting', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Token_bucket' }
            ],
            practiceCategory: 'System Design',
            practiceTopic: 'Rate Limiting & API Gateway Design'
          }
        ]
      },
      {
        id: 'sd-case-studies',
        title: 'Module 3: End-to-End HLD Case Studies',
        path: 'Advanced',
        description: 'Apply a repeatable 4-step framework (Clarify, Estimate, High-Level Design, Deep Dives) to classic systems.',
        topics: [
          {
            id: 'sd-url-shortener-chat',
            title: 'Designing a URL Shortener & Real-Time Chat System',
            difficulty: 'Advanced',
            estimatedMinutes: 60,
            summary:
              'Walk through read-heavy vs bidirectional write-heavy architectures, Base62 ID generation, WebSocket gateways, and presence heartbeats.',
            subtopics: [
              'Base62 key generation: Snowflake/KGS vs hashing + collision handling',
              '301 (browser cached) vs 302 (analytics-friendly) redirects',
              'WebSocket connection servers, sticky routing & Redis Pub/Sub fan-out',
              'Message ordering, offline sync & delivery receipts'
            ],
            keyTakeaways: [
              'Separate read-heavy redirect paths behind CDN/Redis from analytical click-stream writes queued to Kafka.',
              'Use WebSockets for bidirectional chat, paired with sequence IDs per conversation to resolve out-of-order packets.'
            ],
            resources: [
              { title: 'System Design Primer Topics', type: 'Guide', url: 'https://roadmap.sh/system-design' }
            ],
            practiceCategory: 'System Design',
            practiceTopic: 'Classic HLD: URL Shortener, Notification Service, Chat App'
          }
        ]
      }
    ]
  },
  {
    id: 'dbms',
    title: 'Database Management',
    shortTitle: 'DBMS & SQL',
    catalogCategory: 'SQL/DBMS',
    iconName: 'Database',
    accent: '#10b981',
    description:
      'Master relational modeling, normalization, SQL querying, B-Tree indexing, ACID transactions, MVCC isolation levels, and query plan tuning.',
    modules: [
      {
        id: 'dbms-sql-modeling',
        title: 'Module 1: Relational Modeling, Normalization & Core SQL',
        path: 'Beginner',
        description: 'Design clean schemas without update anomalies and write accurate JOIN and aggregation queries.',
        topics: [
          {
            id: 'dbms-keys-normalization',
            title: 'ER Modeling, Keys & Normalization (1NF to BCNF)',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Eliminate redundant storage and insertion/update/deletion anomalies while knowing when intentional denormalization pays off.',
            subtopics: [
              'Super key, Candidate key, Primary key & Foreign key constraints',
              '1NF (atomic values), 2NF (no partial dependencies), 3NF (no transitive dependencies)',
              'Boyce-Codd Normal Form (BCNF)',
              'Controlled denormalization for read-heavy reporting'
            ],
            keyTakeaways: [
              'Remember 3NF intuitively: every non-key attribute depends on "the key, the whole key, and nothing but the key".',
              'Normalize for write consistency first; denormalize only with measured read bottlenecks.'
            ],
            resources: [
              { title: 'Database Normalization Guide', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Database_normalization' }
            ],
            practiceCategory: 'SQL/DBMS',
            practiceTopic: 'Database Normalization & Constraints'
          },
          {
            id: 'dbms-joins-window',
            title: 'JOINs, Subqueries, CTEs & Window Functions',
            difficulty: 'Beginner',
            estimatedMinutes: 45,
            summary:
              'Master SQL execution order, INNER/LEFT/FULL JOINs, correlated vs uncorrelated subqueries, and analytical window functions.',
            subtopics: [
              'SQL logical execution order (FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY)',
              'INNER, LEFT, RIGHT, FULL OUTER & CROSS JOINs',
              'WHERE vs HAVING filtering semantics',
              'Window functions: ROW_NUMBER, RANK, DENSE_RANK, LAG/LEAD'
            ],
            keyTakeaways: [
              'Filter rows in WHERE before grouping whenever possible so GROUP BY processes fewer rows.',
              'Unlike GROUP BY, window functions preserve individual row granularity alongside aggregated columns.'
            ],
            resources: [
              { title: 'PostgreSQL Window Functions Docs', type: 'Documentation', url: 'https://www.postgresql.org/docs/current/tutorial-window.html' }
            ],
            practiceCategory: 'SQL/DBMS',
            practiceTopic: 'Window Functions, Ranking & CTEs'
          }
        ]
      },
      {
        id: 'dbms-indexing-plans',
        title: 'Module 2: Storage Engines, B-Trees & Query Optimization',
        path: 'Intermediate',
        description: 'Understand how databases physically store rows and accelerate lookups with composite indexes.',
        topics: [
          {
            id: 'dbms-btrees-indexes',
            title: 'B+ Trees, Clustered vs Non-Clustered Indexes & EXPLAIN',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Read query execution plans and understand leftmost-prefix rules, covering indexes, and write amplification trade-offs.',
            subtopics: [
              'B-Tree vs B+ Tree leaf node linked scanning',
              'Clustered (index-organized) vs secondary index double lookup',
              'Composite index leftmost-prefix rule & covering indexes',
              'Why functions on indexed columns (`LOWER(email)`) prevent index use'
            ],
            keyTakeaways: [
              'Order composite index columns with equality predicates first and range predicates last.',
              'Every additional index speeds up reads but slows down INSERT/UPDATE/DELETE operations.'
            ],
            resources: [
              { title: 'PostgreSQL Indexes Documentation', type: 'Documentation', url: 'https://www.postgresql.org/docs/current/indexes.html' }
            ],
            practiceCategory: 'SQL/DBMS',
            practiceTopic: 'Indexes, B-Trees & Query Optimization'
          }
        ]
      },
      {
        id: 'dbms-acid-mvcc',
        title: 'Module 3: Transactions, ACID, Isolation Levels & MVCC',
        path: 'Advanced',
        description: 'Guarantee correctness under concurrent transactions without unnecessary table locks.',
        topics: [
          {
            id: 'dbms-transactions-isolation',
            title: 'ACID, Isolation Anomalies, Locks & MVCC',
            difficulty: 'Advanced',
            estimatedMinutes: 55,
            summary:
              'Understand WAL durability, dirty/non-repeatable/phantom reads, two-phase locking (2PL), deadlocks, and Snapshot Isolation (MVCC).',
            subtopics: [
              'Atomicity & Durability via Write-Ahead Logging (WAL)',
              'Dirty Read, Non-Repeatable Read, Phantom Read & Write Skew',
              'SQL Isolation Levels: Read Uncommitted through Serializable',
              'Multi-Version Concurrency Control (MVCC): readers don’t block writers'
            ],
            keyTakeaways: [
              'WAL writes sequential log records before flushing dirty pages, making crash recovery fast and atomic.',
              'PostgreSQL Repeatable Read prevents phantom reads via MVCC snapshots, though Serializable adds predicate checks for write skew.'
            ],
            resources: [
              { title: 'PostgreSQL Transaction Isolation Docs', type: 'Documentation', url: 'https://www.postgresql.org/docs/current/transaction-iso.html' }
            ],
            practiceCategory: 'SQL/DBMS',
            practiceTopic: 'Transactions, ACID Properties & Concurrency'
          }
        ]
      }
    ]
  },
  {
    id: 'operating-systems',
    title: 'Operating Systems',
    shortTitle: 'Operating Systems',
    catalogCategory: 'Operating Systems',
    iconName: 'Terminal',
    accent: '#f59e0b',
    description:
      'Dive into kernel architecture, processes vs threads, CPU scheduling, synchronization primitives, deadlocks, virtual memory, and file systems.',
    modules: [
      {
        id: 'os-processes-scheduling',
        title: 'Module 1: Processes, Threads & CPU Scheduling',
        path: 'Beginner',
        description: 'Differentiate execution units, context switching cost, and scheduler fairness.',
        topics: [
          {
            id: 'os-process-thread',
            title: 'Processes vs Threads, Syscalls & Context Switching',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Contrast isolated process address spaces with shared-memory threads, user/kernel mode traps, and PCB context-switch overhead.',
            subtopics: [
              'Process address space: Text, Data, BSS, Heap, Stack',
              'Shared vs private thread state (shared heap/FD table; private stack/registers)',
              'Process states (New, Ready, Running, Waiting, Terminated)',
              'User-space vs Kernel-space transitions via system calls'
            ],
            keyTakeaways: [
              'Context switching between processes flushes/switches memory mappings (TLB cost), whereas threads in the same process share virtual address space.',
              'An orphan process is adopted by init/PID 1; a zombie holds an exit code in the process table until `wait()` reaps it.'
            ],
            resources: [
              { title: 'Process & Thread Concepts', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Thread_(computing)' }
            ],
            practiceCategory: 'Operating Systems',
            practiceTopic: 'Processes vs Threads & Context Switching'
          },
          {
            id: 'os-cpu-scheduling',
            title: 'CPU Scheduling Algorithms & Multilevel Queues',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Evaluate FCFS, SJF, Round Robin, and Linux CFS across turnaround time, waiting time, throughput, and starvation.',
            subtopics: [
              'Preemptive vs non-preemptive scheduling',
              'FCFS convoy effect & SJF optimality vs starvation',
              'Round Robin time-quantum sizing tradeoffs',
              'Priority inversion and priority inheritance'
            ],
            keyTakeaways: [
              'Too small a Round Robin quantum inflates context-switch overhead; too large degenerates into FCFS.',
              'Aging prevents indefinite starvation in priority-based schedulers.'
            ],
            resources: [
              { title: 'Scheduling Algorithms Overview', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Scheduling_(computing)' }
            ],
            practiceCategory: 'Operating Systems',
            practiceTopic: 'CPU Scheduling Algorithms (FCFS, SJF, RR, Priority)'
          }
        ]
      },
      {
        id: 'os-sync-deadlocks',
        title: 'Module 2: Concurrency, Synchronization & Deadlocks',
        path: 'Intermediate',
        description: 'Coordinate critical sections safely with mutexes, semaphores, condition variables, and deadlock prevention.',
        topics: [
          {
            id: 'os-mutex-semaphore-deadlock',
            title: 'Mutex, Semaphores, Monitors & Deadlock Conditions',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Prevent race conditions cleanly and break Coffman’s four necessary deadlock conditions.',
            subtopics: [
              'Mutex ownership vs binary/counting Semaphores',
              'Producer-Consumer & Readers-Writers synchronization',
              'Coffman conditions: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait',
              'Deadlock prevention (lock ordering) vs detection vs Banker’s algorithm'
            ],
            keyTakeaways: [
              'Only the thread that locks a mutex should unlock it; semaphores can be signaled across threads/ISRs.',
              'Enforcing a global lock-acquisition hierarchy breaks Circular Wait cleanly in production code.'
            ],
            resources: [
              { title: 'Deadlock & Synchronization Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Deadlock' }
            ],
            practiceCategory: 'Operating Systems',
            practiceTopic: 'Race Conditions, Critical Sections & Deadlocks'
          }
        ]
      },
      {
        id: 'os-virtual-memory',
        title: 'Module 3: Virtual Memory, Paging & File Systems',
        path: 'Advanced',
        description: 'Understand address translation, page faults, TLB misses, copy-on-write, and filesystem I/O.',
        topics: [
          {
            id: 'os-paging-tlb',
            title: 'Paging, Page Tables, TLB, Page Replacement & Copy-on-Write',
            difficulty: 'Advanced',
            estimatedMinutes: 55,
            summary:
              'Trace virtual-to-physical MMU translation, Belady’s anomaly, LRU approximations, thrashing, and `fork()` Copy-on-Write.',
            subtopics: [
              'Multi-level page tables & Translation Lookaside Buffer (TLB)',
              'Major vs minor page faults & thrashing',
              'FIFO, Optimal, LRU & Clock page replacement',
              'Copy-on-Write (CoW) in `fork()` and memory-mapped files (`mmap`)'
            ],
            keyTakeaways: [
              'TLB hits resolve virtual-to-physical translation in ~1 CPU cycle; TLB misses incur multi-level memory walks.',
              'Thrashing occurs when working sets exceed physical RAM and the OS spends more time paging than executing instructions.'
            ],
            resources: [
              { title: 'Virtual Memory & Paging Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Virtual_memory' }
            ],
            practiceCategory: 'Operating Systems',
            practiceTopic: 'Paging, Segmentation & Virtual Memory'
          }
        ]
      }
    ]
  },
  {
    id: 'computer-networks',
    title: 'Computer Networks',
    shortTitle: 'Computer Networks',
    catalogCategory: 'Computer Networks',
    iconName: 'Network',
    accent: '#ec4899',
    description:
      'Trace every packet from browser to backend: OSI/TCP-IP layers, DNS resolution, TCP reliability, HTTP/1.1–3, TLS, NAT, and IP subnetting.',
    modules: [
      {
        id: 'cn-layers-ip',
        title: 'Module 1: OSI Model, IP Addressing & Subnetting',
        path: 'Beginner',
        description: 'Understand layered encapsulation, MAC vs IP routing, CIDR masks, and NAT.',
        topics: [
          {
            id: 'cn-osi-tcpip',
            title: 'OSI vs TCP/IP Layers, ARP, IP/CIDR & NAT',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Learn what happens at Physical, Data Link, Network, Transport, and Application boundaries during cross-network delivery.',
            subtopics: [
              'OSI 7 layers vs TCP/IP 4-layer model',
              'MAC addresses (hop-to-hop) vs IP addresses (end-to-end)',
              'CIDR subnet masks, broadcast vs host range calculations',
              'NAT & PAT allowing private LANs to share public IPv4 addresses'
            ],
            keyTakeaways: [
              'IP headers remain end-to-end (aside from NAT), whereas Ethernet MAC headers rewrite at every router hop.',
              'ARP resolves an IPv4 address to a local LAN MAC address.'
            ],
            resources: [
              { title: 'MDN Networking Basics', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content' }
            ],
            practiceCategory: 'Computer Networks',
            practiceTopic: 'OSI Model & TCP/IP Layer Architecture'
          }
        ]
      },
      {
        id: 'cn-transport-dns',
        title: 'Module 2: TCP, UDP & DNS Resolution',
        path: 'Intermediate',
        description: 'Master reliable transport state machines, congestion control, and hierarchical DNS lookups.',
        topics: [
          {
            id: 'cn-tcp-udp-handshake',
            title: 'TCP vs UDP, 3-Way Handshake & Congestion Control',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Explain SYN/SYN-ACK/ACK, TIME_WAIT, flow control vs congestion control, and why streaming/DNS prefer UDP.',
            subtopics: [
              'TCP 3-way handshake and 4-way FIN teardown (`TIME_WAIT`)',
              'Flow control (receiver window) vs Congestion control (slow start, AIMD)',
              'Head-of-line (HoL) blocking in TCP streams',
              'UDP low-latency datagrams for DNS, gaming, and VoIP'
            ],
            keyTakeaways: [
              '`TIME_WAIT` (2 MSL) ensures delayed duplicate packets from a closed connection do not corrupt a new socket on the same port.',
              'Flow control protects the receiver buffer; congestion control protects intermediate network routers.'
            ],
            resources: [
              { title: 'TCP Protocol Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Transmission_Control_Protocol' }
            ],
            practiceCategory: 'Computer Networks',
            practiceTopic: 'TCP vs UDP & 3-Way Handshake / Termination'
          },
          {
            id: 'cn-dns-routing',
            title: 'DNS Hierarchy, Record Types & Caching',
            difficulty: 'Intermediate',
            estimatedMinutes: 30,
            summary:
              'Follow a recursive resolver query from browser cache -> OS -> ISP -> Root -> TLD -> Authoritative nameserver.',
            subtopics: [
              'Recursive resolver vs iterative authoritative queries',
              'A, AAAA, CNAME, MX, TXT, NS & SOA records',
              'DNS TTL propagation trade-offs & Anycast DNS routing'
            ],
            keyTakeaways: [
              'CNAME cannot coexist with other records at the zone apex (root domain), where ALIAS/ANAME records are used.',
              'DNS primarily runs on UDP port 53, falling back to TCP for large responses or zone transfers.'
            ],
            resources: [
              { title: 'MDN: What is a Domain Name?', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name' }
            ],
            practiceCategory: 'Computer Networks',
            practiceTopic: 'DNS Resolution & Domain Routing'
          }
        ]
      },
      {
        id: 'cn-http-tls',
        title: 'Module 3: HTTP/1.1 vs HTTP/2 vs HTTP/3 & HTTPS/TLS',
        path: 'Advanced',
        description: 'Trace modern web transport optimizations, TLS 1.3 encryption handshakes, and real-time protocols.',
        topics: [
          {
            id: 'cn-http-tls-websockets',
            title: 'HTTP Evolution, TLS 1.3 Handshake & WebSockets',
            difficulty: 'Advanced',
            estimatedMinutes: 50,
            summary:
              'Understand multiplexing in HTTP/2, QUIC over UDP in HTTP/3, symmetric/asymmetric key exchange in TLS, and WebSocket upgrades.',
            subtopics: [
              'HTTP/1.1 pipelining limits vs HTTP/2 binary framing & multiplexing',
              'Why HTTP/3 moves to QUIC (eliminating TCP HoL blocking)',
              'TLS 1.3 1-RTT asymmetric certificate verification + ephemeral Diffie-Hellman',
              'HTTP polling vs SSE vs full-duplex WebSockets'
            ],
            keyTakeaways: [
              'HTTPS uses asymmetric cryptography only during handshake authentication/key exchange, then switches to fast symmetric encryption (AES-GCM/ChaCha20) for payload data.',
              'HTTP/2 fixes application-layer head-of-line blocking, while HTTP/3 fixes transport-layer HoL blocking.'
            ],
            resources: [
              { title: 'MDN HTTP Overview', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' }
            ],
            practiceCategory: 'Computer Networks',
            practiceTopic: 'HTTP/1.1 vs HTTP/2 vs HTTP/3 & HTTPS/TLS'
          }
        ]
      }
    ]
  },
  {
    id: 'oop',
    title: 'Object-Oriented Programming',
    shortTitle: 'OOP & Design',
    catalogCategory: 'OOP',
    iconName: 'Box',
    accent: '#22c55e',
    description:
      'Write maintainable object models using the 4 pillars, composition over inheritance, SOLID principles, and classic GoF design patterns.',
    modules: [
      {
        id: 'oop-pillars',
        title: 'Module 1: Core OOP Pillars & Class Relationships',
        path: 'Beginner',
        description: 'Model domain entities cleanly with encapsulation, abstraction, inheritance, and runtime polymorphism.',
        topics: [
          {
            id: 'oop-4-pillars',
            title: 'Encapsulation, Abstraction, Inheritance & Polymorphism',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Distinguish state hiding from interface abstraction, and compare compile-time overloading with runtime dynamic dispatch.',
            subtopics: [
              'Encapsulation (access control & invariants) vs Abstraction (exposing essential behavior)',
              'Compile-time polymorphism (overloading) vs runtime polymorphism (overriding/virtual dispatch)',
              'Association, Aggregation ("has-a" shared) vs Composition ("owns-a" lifecycle)',
              'Interfaces vs Abstract Classes: when to choose each'
            ],
            keyTakeaways: [
              'Favor composition over deep inheritance hierarchies to avoid fragile base class coupling.',
              'Overriding depends on the runtime object type; overloading resolves at compile time from parameter signatures.'
            ],
            resources: [
              { title: 'Object-Oriented Programming Overview', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Object-oriented_programming' }
            ],
            practiceCategory: 'OOP',
            practiceTopic: 'The 4 Pillars of OOP'
          }
        ]
      },
      {
        id: 'oop-solid',
        title: 'Module 2: SOLID Principles & Clean Abstractions',
        path: 'Intermediate',
        description: 'Prevent rigid, brittle codebases by enforcing cohesive responsibilities and substitutable contracts.',
        topics: [
          {
            id: 'oop-solid-principles',
            title: 'SOLID Design Principles in Practice',
            difficulty: 'Intermediate',
            estimatedMinutes: 45,
            summary:
              'Apply SRP, OCP, LSP, ISP, and DIP to decouple business logic from volatile I/O and framework details.',
            subtopics: [
              'Single Responsibility: one reason/actor to change',
              'Open/Closed: extend behavior via polymorphism without modifying tested core code',
              'Liskov Substitution: subtypes must honor parent pre/post-conditions',
              'Interface Segregation & Dependency Inversion (depend on abstractions)'
            ],
            keyTakeaways: [
              'Classic LSP violation: `Square extends Rectangle` breaks width/height independence expectations.',
              'Dependency Inversion works hand-in-hand with Dependency Injection for easy unit testing with mocks.'
            ],
            resources: [
              { title: 'SOLID Design Principles', type: 'Reference', url: 'https://en.wikipedia.org/wiki/SOLID' }
            ],
            practiceCategory: 'OOP',
            practiceTopic: 'SOLID Design Principles'
          }
        ]
      },
      {
        id: 'oop-patterns-lld',
        title: 'Module 3: GoF Design Patterns & Low-Level Design (LLD)',
        path: 'Advanced',
        description: 'Recognize recurring object design problems and structure interview LLD machines cleanly.',
        topics: [
          {
            id: 'oop-gof-patterns',
            title: 'Creational, Structural & Behavioral Patterns + LLD',
            difficulty: 'Advanced',
            estimatedMinutes: 55,
            summary:
              'Implement thread-safe Singletons, Factory/Builder pipelines, Adapter/Decorator wrappers, and Strategy/Observer event dispatch.',
            subtopics: [
              'Creational: Factory Method, Abstract Factory, Builder, Singleton tradeoffs',
              'Structural: Adapter (interface conversion), Decorator (runtime behavior), Proxy, Facade',
              'Behavioral: Strategy (swappable algorithms), Observer (pub/sub listeners), Command',
              'LLD Walkthrough: Parking Lot or Elevator Controller class modeling'
            ],
            keyTakeaways: [
              'Strategy replaces sprawling `if/switch` payment or pricing branches with clean polymorphic implementations.',
              'Overusing Singleton introduces hidden global mutable state that hurts concurrency and test isolation.'
            ],
            resources: [
              { title: 'Software Design Pattern Catalog', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Software_design_pattern' }
            ],
            practiceCategory: 'OOP',
            practiceTopic: 'Structural & Behavioral Design Patterns (Observer, Strategy, Adapter)'
          }
        ]
      }
    ]
  },
  {
    id: 'software-engineering',
    title: 'Software Engineering',
    shortTitle: 'Software Eng',
    catalogCategory: 'Software Engineering',
    iconName: 'GitBranch',
    accent: '#f97316',
    description:
      'Deliver reliable software in teams: SDLC & Agile workflows, Git mastery, testing pyramids, clean code, CI/CD, and observability.',
    modules: [
      {
        id: 'se-sdlc-git',
        title: 'Module 1: SDLC, Agile & Git Collaboration',
        path: 'Beginner',
        description: 'Navigate modern team delivery workflows, iterative planning, and safe version control.',
        topics: [
          {
            id: 'se-sdlc-agile',
            title: 'SDLC Models, Agile/Scrum & Estimation',
            difficulty: 'Beginner',
            estimatedMinutes: 30,
            summary:
              'Contrast Waterfall, Iterative, Scrum, and Kanban workflows along with story-point estimation and acceptance criteria.',
            subtopics: [
              'Waterfall vs Agile iterative delivery tradeoffs',
              'Scrum ceremonies (Sprint Planning, Standup, Review, Retro) vs Kanban WIP limits',
              'Writing clear User Stories & Acceptance Criteria',
              'Relative complexity sizing vs calendar-hour estimates'
            ],
            keyTakeaways: [
              'Choose Kanban for continuous support/ops queues and Scrum for time-boxed product increments.',
              'Good acceptance criteria make edge cases and verification testable before coding begins.'
            ],
            resources: [
              { title: 'Agile Software Development Overview', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Agile_software_development' }
            ],
            practiceCategory: 'Software Engineering',
            practiceTopic: 'Agile, Scrum, Kanban & Sprint Ceremonies'
          },
          {
            id: 'se-git-workflows',
            title: 'Git Internals, Branching, Rebase vs Merge',
            difficulty: 'Beginner',
            estimatedMinutes: 35,
            summary:
              'Work confidently with commits, branching models, `merge` vs `rebase`, `reset` vs `revert`, and `git bisect`.',
            subtopics: [
              'Commits, trees, blobs & detached HEAD state',
              '`git merge` (history preservation) vs `git rebase` (linear history)',
              '`git reset` (--soft, --mixed, --hard) vs safe public `git revert`',
              'Using `git bisect` to pinpoint regression commits in O(log N)'
            ],
            keyTakeaways: [
              'Never rebase commits already pushed to a shared main branch; use `git revert` for safe public rollbacks.',
              'Squash-and-merge keeps main clean while preserving modular WIP commits during review.'
            ],
            resources: [
              { title: 'Pro Git Official Book', type: 'Documentation', url: 'https://git-scm.com/book/en/v2' }
            ],
            practiceCategory: 'Git & Version Control',
            practiceTopic: 'git merge vs git rebase & Interactive Rebase (-i)'
          }
        ]
      },
      {
        id: 'se-testing-quality',
        title: 'Module 2: Testing Pyramid, TDD & Code Quality',
        path: 'Intermediate',
        description: 'Build fast, trustworthy automated test suites and keep technical debt under control.',
        topics: [
          {
            id: 'se-testing-doubles',
            title: 'Test Pyramid, Test Doubles & Clean Refactoring',
            difficulty: 'Intermediate',
            estimatedMinutes: 40,
            summary:
              'Balance unit, integration, and E2E tests, use mocks/stubs responsibly, and refactor code smells safely.',
            subtopics: [
              'Unit vs Integration vs Contract vs E2E test tradeoffs',
              'Stubs, Mocks, Spies & Fakes — avoiding brittle over-mocking',
              'Red-Green-Refactor TDD workflow',
              'Identifying code smells, tech debt tracking & effective code reviews'
            ],
            keyTakeaways: [
              'Prefer real in-memory/test containers for DB/integration tests over mocking away SQL queries.',
              'Focus code reviews on correctness, security, readability, and edge cases rather than formatting nitpicks (automate linting).'
            ],
            resources: [
              { title: 'Test-Driven Development Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/Test-driven_development' }
            ],
            practiceCategory: 'Testing & QA',
            practiceTopic: 'The Test Pyramid: Unit, Integration, Component & E2E Tests'
          }
        ]
      },
      {
        id: 'se-cicd-reliability',
        title: 'Module 3: CI/CD, Deployment Safety & Engineering Documentation',
        path: 'Advanced',
        description: 'Ship safely to production with automated pipelines, canary rollouts, SLIs/SLOs, and ADRs.',
        topics: [
          {
            id: 'se-cicd-sre',
            title: 'CI/CD Pipelines, Canary Releases, Observability & ADRs',
            difficulty: 'Advanced',
            estimatedMinutes: 45,
            summary:
              'Design zero-downtime deployment pipelines using Blue/Green and Canary rollouts backed by metrics, logs, traces, and ADRs.',
            subtopics: [
              'CI build, lint, test, and security-scan gates',
              'Rolling, Blue/Green, Canary & Feature-Flag rollouts',
              'Observability three pillars: Metrics, Structured Logs & Distributed Traces',
              'SLI, SLO, SLA & Architecture Decision Records (ADRs)'
            ],
            keyTakeaways: [
              'Feature flags decouple code deployment from feature release, enabling instant rollback without redeploying.',
              'Document the "why" and rejected alternatives in concise ADRs rather than letting architectural context disappear.'
            ],
            resources: [
              { title: 'Continuous Integration & Delivery Reference', type: 'Reference', url: 'https://en.wikipedia.org/wiki/CI/CD' }
            ],
            practiceCategory: 'DevOps',
            practiceTopic: 'Deployment Strategies: Blue/Green, Canary, Rolling, Feature Flags'
          }
        ]
      }
    ]
  }
];

export const getCategoryById = (categoryId) =>
  PREP_HUB_CATEGORIES.find((cat) => cat.id === categoryId) || null;

export const findTopicById = (topicId) => {
  for (const category of PREP_HUB_CATEGORIES) {
    for (const mod of category.modules) {
      const topic = mod.topics.find((t) => t.id === topicId);
      if (topic) {
        return { category, module: mod, topic };
      }
    }
  }
  return null;
};

export const getCategoryTopics = (category) =>
  category.modules.flatMap((mod) =>
    mod.topics.map((topic) => ({
      ...topic,
      moduleId: mod.id,
      moduleTitle: mod.title,
      modulePath: mod.path
    }))
  );
