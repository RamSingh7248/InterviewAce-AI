/**
 * Original InterviewAce AI editorial articles for interview preparation.
 * No third-party proprietary text or copyrighted content is reproduced.
 */
export const BLOG_CATEGORIES = ['DSA', 'System Design', 'SQL', 'Core CS', 'Behavioral', 'Career'];

export const BLOG_ARTICLES = [
  {
    slug: 'sliding-window-mental-model',
    title: 'Mastering the Sliding Window Mental Model',
    summary: 'Turn O(n²) subarray and substring brute-force loops into crisp O(n) two-pointer invariants you can explain cleanly under interview pressure.',
    category: 'DSA',
    difficulty: 'Intermediate',
    readMinutes: 7,
    publishedAt: '2026-12-01',
    author: 'InterviewAce Editorial',
    tags: ['arrays', 'strings', 'two-pointers', 'sliding-window'],
    keyTakeaways: [
      'Use fixed-size windows when the prompt specifies an exact length k.',
      'Use variable-size windows when maximizing or minimizing a subarray/substring under a monotonic constraint.',
      'State your window invariant out loud before coding so off-by-one bugs disappear.'
    ],
    sections: [
      {
        heading: 'When Sliding Window Applies',
        body: 'Sliding window works whenever you scan a contiguous range of elements (subarray or substring) and expanding or shrinking a boundary updates your running state monotonically. If negative numbers break monotonicity for sum targets, switch to prefix sums with a hash map instead.'
      },
      {
        heading: 'The Expand–Repair–Record Loop',
        body: 'Every variable-size window problem follows the same three beats: expand the right pointer to admit one element into your window state, repair the window from the left pointer until the invariant holds again, and record the best valid window answer.',
        language: 'javascript',
        code: `function longestUniqueSubstring(s) {
  const seen = new Map();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    seen.set(ch, (seen.get(ch) || 0) + 1);

    // Repair invariant: no duplicate characters inside [left, right]
    while (seen.get(ch) > 1) {
      const out = s[left++];
      seen.set(out, seen.get(out) - 1);
    }

    best = Math.max(best, right - left + 1);
  }
  return best;
}`
      },
      {
        heading: 'Common Interview Pitfalls',
        body: 'Double-check whether you update the answer inside or outside the while loop. For longest valid window, record after repairing; for shortest valid window, record inside the while loop while the window is still valid. Always trace an empty input and a single-element input before concluding.'
      }
    ]
  },
  {
    slug: 'binary-search-on-answer-patterns',
    title: 'Binary Search on the Answer Space',
    summary: 'Spot hidden optimization questions where you binary search feasibility instead of searching a sorted array directly.',
    category: 'DSA',
    difficulty: 'Intermediate',
    readMinutes: 8,
    publishedAt: '2026-12-03',
    author: 'InterviewAce Editorial',
    tags: ['binary-search', 'optimization', 'greedy'],
    keyTakeaways: [
      'Translate "minimize the maximum" or "maximize the minimum" into a boolean feasibility check canAchieve(mid).',
      'Verify monotonicity: once true, all values to one side must also be true.',
      'Write safe midpoint calculation low + Math.floor((high - low) / 2) to prevent overflow in typed languages.'
    ],
    sections: [
      {
        heading: 'Recognizing Feasibility Search',
        body: 'Whenever a problem asks for the smallest capacity, speed, or time limit that lets a process succeed — and testing a candidate value is straightforward with a greedy O(n) pass — you are almost certainly looking at binary search on the answer.'
      },
      {
        heading: 'Clean Template Without Infinite Loops',
        body: 'Anchor low to the minimum logically possible answer and high to a guaranteed valid upper bound. Keep the invariant that [low, high] always contains the optimal threshold.',
        language: 'python',
        code: `def min_feasible(low, high, is_feasible):
    ans = high
    while low <= high:
        mid = low + (high - low) // 2
        if is_feasible(mid):
            ans = mid
            high = mid - 1
        else:
            low = mid + 1
    return ans`
      },
      {
        heading: 'Explaining Complexity Clearly',
        body: 'Total runtime is O(n log R), where n is input size and R = high - low is the numeric span of candidate answers. Mention why the search space stays logarithmic even when R reaches 10⁹ (~30 iterations).'
      }
    ]
  },
  {
    slug: 'sql-window-functions-interview-guide',
    title: 'SQL Window Functions Without the Confusion',
    summary: 'Compare ROW_NUMBER, RANK, DENSE_RANK, LAG, and running aggregates with crisp mental rules and interview-ready queries.',
    category: 'SQL',
    difficulty: 'Intermediate',
    readMinutes: 9,
    publishedAt: '2026-12-05',
    author: 'InterviewAce Editorial',
    tags: ['sql', 'window-functions', 'analytics'],
    keyTakeaways: [
      'Window functions preserve every input row, unlike GROUP BY which collapses rows per group.',
      'Use DENSE_RANK() for "top N distinct salaries per department" to avoid skipping ranks on ties.',
      'Remember you cannot filter a window alias inside WHERE; wrap it in a CTE first.'
    ],
    sections: [
      {
        heading: 'Choosing the Right Ranking Function',
        body: 'Given values [100, 100, 90]: ROW_NUMBER assigns 1, 2, 3 (breaks ties arbitrarily unless ORDER BY is deterministic); RANK assigns 1, 1, 3 (leaves a gap); DENSE_RANK assigns 1, 1, 2 (no gaps). Explaining this single example clarifies almost every ranking prompt.'
      },
      {
        heading: 'Top-K Per Group Pattern',
        body: 'Wrap the ranked query inside a Common Table Expression (CTE), then filter cleanly in the outer SELECT.',
        language: 'sql',
        code: `WITH ranked_salaries AS (
  SELECT
    dept_id,
    name,
    salary,
    DENSE_RANK() OVER (
      PARTITION BY dept_id
      ORDER BY salary DESC
    ) AS salary_rank
  FROM employees
)
SELECT dept_id, name, salary
FROM ranked_salaries
WHERE salary_rank <= 2
ORDER BY dept_id, salary DESC;`
      },
      {
        heading: 'LAG, LEAD, and Running Totals',
        body: 'Use LAG(col, 1) to compare current rows with previous periods (deltas, churn, retention). For running sums, watch out for ties in ORDER BY — SQL defaults to RANGE framing, which groups tied peers together unless you explicitly specify ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW.'
      }
    ]
  },
  {
    slug: 'database-indexing-and-query-plans',
    title: 'Database Indexing and Reading Query Plans',
    summary: 'Learn how B-Tree composite indexes, selectivity, and covering indexes transform slow table scans into millisecond lookups.',
    category: 'SQL',
    difficulty: 'Advanced',
    readMinutes: 8,
    publishedAt: '2026-12-08',
    author: 'InterviewAce Editorial',
    tags: ['sql', 'indexing', 'performance', 'dbms'],
    keyTakeaways: [
      'Put equality predicates before range predicates in composite B-Tree indexes.',
      'Understand the leftmost-prefix rule so queries actually use the index you built.',
      'Weigh read speedups against write amplification and extra storage cost.'
    ],
    sections: [
      {
        heading: 'The Leftmost-Prefix Rule',
        body: 'A composite B-Tree index on (tenant_id, status, created_at) accelerates filters on (tenant_id), (tenant_id, status), and (tenant_id, status, created_at). It cannot efficiently narrow lookups that only filter on status or created_at without tenant_id.'
      },
      {
        heading: 'Equality Before Range',
        body: 'If you query WHERE status = \'paid\' AND created_at >= \'2026-12-01\' ORDER BY created_at DESC, indexing (status, created_at) keeps matching rows contiguous inside the B-Tree. Flipping the order forces the engine to scan every row in the date range while checking status.'
      },
      {
        heading: 'Read vs. Write Trade-Offs',
        body: 'Every additional index adds B-Tree maintenance on INSERT, UPDATE, and DELETE, plus memory pressure in the buffer pool. In interviews, always name both the query you are accelerating and the write cost you are accepting.'
      }
    ]
  },
  {
    slug: 'rate-limiter-system-design-walkthrough',
    title: 'Designing a Distributed Rate Limiter Step by Step',
    summary: 'Walk through algorithms, Redis atomic Lua scripts, failure modes, and HTTP headers to answer rate limiter questions thoroughly.',
    category: 'System Design',
    difficulty: 'Advanced',
    readMinutes: 10,
    publishedAt: '2026-12-10',
    author: 'InterviewAce Editorial',
    tags: ['system-design', 'redis', 'distributed-systems', 'api'],
    keyTakeaways: [
      'Clarify limits per user, IP, or API key, plus burst tolerance and strictness requirements.',
      'Token bucket balances steady rate with burst friendliness; sliding window log trades memory for exactness.',
      'Use atomic execution (such as Redis Lua scripts) to prevent race conditions under concurrency.'
    ],
    sections: [
      {
        heading: 'Clarifying Requirements First',
        body: 'Before drawing boxes, establish three constraints: approximate requests per second at peak, whether strict accuracy is required across regions, and whether the service should fail open (prioritize availability) or fail closed (prioritize protection) if the counter store degrades.'
      },
      {
        heading: 'Algorithm Trade-Offs',
        body: 'Fixed window counters use tiny memory but suffer double-rate boundary spikes. Token bucket handles bursts smoothly with just two numbers per key (tokens and last_refill_ts). Sliding window counter blends adjacent fixed buckets to curb spikes without storing every timestamp.'
      },
      {
        heading: 'API Contract and Observability',
        body: 'Return HTTP 429 Too Many Requests along with Retry-After and X-RateLimit-Remaining headers so well-behaved clients back off cleanly. Track reject ratios, Redis p99 latency, and clock skew alerts.'
      }
    ]
  },
  {
    slug: 'os-concurrency-deadlocks-primer',
    title: 'Operating Systems Concurrency and Deadlocks in Practice',
    summary: 'Master threads vs. processes, mutexes vs. semaphores, and Coffman conditions with crisp backend production examples.',
    category: 'Core CS',
    difficulty: 'Intermediate',
    readMinutes: 7,
    publishedAt: '2026-12-12',
    author: 'InterviewAce Editorial',
    tags: ['operating-systems', 'concurrency', 'deadlocks', 'threads'],
    keyTakeaways: [
      'Processes isolate virtual address spaces; threads share heap memory and require synchronization.',
      'Breaking even one of the four Coffman conditions prevents deadlock.',
      'Global lock ordering is the simplest production strategy to eliminate circular wait.'
    ],
    sections: [
      {
        heading: 'Processes vs. Threads',
        body: 'Processes give strong fault isolation at the cost of heavier context switches and IPC overhead. Threads share memory, making communication fast but exposing shared state to race conditions, visibility bugs, and deadlocks.'
      },
      {
        heading: 'The Four Coffman Conditions',
        body: 'A deadlock occurs only when Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait all hold simultaneously. In everyday backend services, enforcing a consistent lock acquisition order (for example, always lock the smaller account ID first during transfers) breaks Circular Wait cleanly.'
      },
      {
        heading: 'Mutexes vs. Counting Semaphores',
        body: 'A mutex enforces ownership — only the thread that locked it unlocks it — ideal for protecting a critical section. A counting semaphore manages access to a pool of N permits (such as database connections) and signals between producer/consumer threads.'
      }
    ]
  },
  {
    slug: 'star-method-engineering-behavioral-stories',
    title: 'Structuring Strong Engineering Behavioral Stories',
    summary: 'Go beyond vague team summaries with crisp STAR stories emphasizing your decisions, trade-offs, and measurable outcomes.',
    category: 'Behavioral',
    difficulty: 'Beginner',
    readMinutes: 6,
    publishedAt: '2026-12-15',
    author: 'InterviewAce Editorial',
    tags: ['behavioral', 'star-method', 'leadership', 'communication'],
    keyTakeaways: [
      'Keep Situation and Task under 20% of your answer; spend most of your time on Action and Result.',
      'Use "I" for decisions and execution you personally drove, while crediting teammates naturally.',
      'Prepare 6 versatile stories covering conflict, failure, ownership, ambiguity, mentorship, and tight deadlines.'
    ],
    sections: [
      {
        heading: 'Why Vague Answers Fall Flat',
        body: 'Interviewers listen for signal on judgment and ownership. Saying "we refactored the service and things got better" hides what options you rejected, how you de-risked rollout, and what metric actually moved.'
      },
      {
        heading: 'Balancing the STAR Ratio',
        body: 'Aim for ~15% Situation, ~10% Task, ~50% Action (architecture choices, stakeholder alignment, verification), and ~25% Result (metrics, lessons learned, and what you would change next time).'
      },
      {
        heading: 'Closing With Reflection',
        body: 'When asked about a failure or conflict, state the mistake plainly without deflecting blame, describe the safeguard or process change you introduced afterward, and show how it prevented repeat incidents.'
      }
    ]
  },
  {
    slug: '30-day-sde-interview-sprint-blueprint',
    title: 'A Realistic 30-Day SDE Interview Sprint Blueprint',
    summary: 'Balance DSA patterns, SQL practice, Core CS revision, aptitude drills, and AI mock interviews without burning out.',
    category: 'Career',
    difficulty: 'Beginner',
    readMinutes: 6,
    publishedAt: '2026-12-18',
    author: 'InterviewAce Editorial',
    tags: ['planning', 'study-plan', 'interviews', 'career'],
    keyTakeaways: [
      'Prioritize deliberate pattern review and re-solving mistakes over chasing raw problem counts.',
      'Pair every week of topic study with at least one timed mock interview session.',
      'Log short notes and edge cases immediately after solving so revision week takes hours, not days.'
    ],
    sections: [
      {
        heading: 'Week 1–2: Foundations and High-Frequency Patterns',
        body: 'Spend daily blocks across arrays, strings, hashing, binary search, sliding window, and core SQL joins/grouping. End each session by writing a two-line takeaway note in My Notes rather than starting a fifth problem.'
      },
      {
        heading: 'Week 3: Depth, System Design, and Aptitude',
        body: 'Add trees, graphs, dynamic programming basics, SQL window functions, and timed quantitative/logical sets. Start running structured mock interviews in InterviewAce AI to practice thinking out loud under a timer.'
      },
      {
        heading: 'Week 4: Full Simulation and Revision',
        body: 'Stop chasing brand-new exotic problems. Revisit bookmarked problems, Saved Lists, and weak interview dimensions from Session History. Mix light review days before real interviews so you arrive sharp and rested.'
      }
    ]
  }
];

export const BLOG_MAP = new Map(BLOG_ARTICLES.map((a) => [a.slug, a]));
