export const SQL_TOPICS = [
  'SQL Basics',
  'SELECT',
  'WHERE',
  'ORDER BY',
  'GROUP BY',
  'JOINS',
  'Subqueries',
  'Aggregate Functions',
  'Window Functions',
  'CTEs',
  'Advanced SQL'
];

const COMPANY_SCHEMA = {
  tables: [
    {
      name: 'departments',
      columns: [
        { name: 'dept_id', type: 'INT' },
        { name: 'dept_name', type: 'TEXT' },
        { name: 'location', type: 'TEXT' }
      ]
    },
    {
      name: 'employees',
      columns: [
        { name: 'emp_id', type: 'INT' },
        { name: 'name', type: 'TEXT' },
        { name: 'email', type: 'TEXT' },
        { name: 'dept_id', type: 'INT' },
        { name: 'manager_id', type: 'INT' },
        { name: 'salary', type: 'INT' },
        { name: 'bonus', type: 'INT' },
        { name: 'hire_date', type: 'TEXT' },
        { name: 'is_active', type: 'INT' }
      ]
    }
  ],
  setupSql: `
    CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name TEXT, location TEXT);
    INSERT INTO departments VALUES
      (1, 'Engineering', 'Bengaluru'),
      (2, 'Product', 'Hyderabad'),
      (3, 'Analytics', 'Bengaluru'),
      (4, 'Security', 'Pune');
    CREATE TABLE employees (
      emp_id INT PRIMARY KEY,
      name TEXT,
      email TEXT,
      dept_id INT,
      manager_id INT,
      salary INT,
      bonus INT,
      hire_date TEXT,
      is_active INT
    );
    INSERT INTO employees VALUES
      (101, 'Aarav Mehta', 'aarav@interviewace.dev', 1, NULL, 145000, 15000, '2022-03-14', 1),
      (102, 'Diya Nair', 'diya@interviewace.dev', 1, 101, 128000, 10000, '2023-01-10', 1),
      (103, 'Rohan Verma', 'rohan@gmail.com', 1, 101, 118000, NULL, '2023-07-01', 1),
      (104, 'Sneha Kapoor', 'sneha@interviewace.dev', 2, NULL, 132000, 12000, '2021-11-20', 1),
      (105, 'Kabir Joshi', 'kabir@company.org', 2, 104, 96000, NULL, '2024-02-05', 1),
      (106, 'Mira Rao', 'mira@interviewace.dev', 3, NULL, 112000, 8000, '2022-09-12', 1),
      (107, 'Vikram Sen', 'vikram@gmail.com', 3, 106, 89000, 4000, '2024-06-18', 0),
      (108, 'Neha Kulkarni', 'neha@interviewace.dev', 1, 102, 128000, 9000, '2023-11-04', 1),
      (109, 'Arjun Rao', 'arjun@interviewace.dev', 2, 104, 138000, 6000, '2024-04-12', 1);
  `,
  validationSql: `
    CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name TEXT, location TEXT);
    INSERT INTO departments VALUES
      (1, 'Engineering', 'Seattle'),
      (2, 'Product', 'Austin'),
      (3, 'Analytics', 'Austin'),
      (5, 'Research', 'Boston');
    CREATE TABLE employees (
      emp_id INT PRIMARY KEY,
      name TEXT,
      email TEXT,
      dept_id INT,
      manager_id INT,
      salary INT,
      bonus INT,
      hire_date TEXT,
      is_active INT
    );
    INSERT INTO employees VALUES
      (201, 'Elena Vance', 'elena@interviewace.dev', 1, NULL, 160000, 20000, '2021-04-11', 1),
      (202, 'Lucas Park', 'lucas@interviewace.dev', 1, 201, 135000, NULL, '2022-08-19', 1),
      (203, 'Priya Das', 'priya@outlook.com', 2, 201, 142000, 11000, '2022-01-15', 1),
      (204, 'Omar Ali', 'omar@interviewace.dev', 3, 201, 98000, 5000, '2024-01-09', 1),
      (205, 'Tanya Roy', 'tanya@gmail.com', 5, 203, 150000, NULL, '2023-05-22', 0);
  `
};

const COMMERCE_SCHEMA = {
  tables: [
    {
      name: 'customers',
      columns: [
        { name: 'customer_id', type: 'INT' },
        { name: 'customer_name', type: 'TEXT' },
        { name: 'tier', type: 'TEXT' },
        { name: 'city', type: 'TEXT' }
      ]
    },
    {
      name: 'products',
      columns: [
        { name: 'product_id', type: 'INT' },
        { name: 'product_name', type: 'TEXT' },
        { name: 'category', type: 'TEXT' },
        { name: 'price', type: 'REAL' },
        { name: 'rating', type: 'REAL' }
      ]
    },
    {
      name: 'orders',
      columns: [
        { name: 'order_id', type: 'INT' },
        { name: 'customer_id', type: 'INT' },
        { name: 'product_id', type: 'INT' },
        { name: 'amount', type: 'REAL' },
        { name: 'status', type: 'TEXT' },
        { name: 'order_date', type: 'TEXT' }
      ]
    }
  ],
  setupSql: `
    CREATE TABLE customers (customer_id INT PRIMARY KEY, customer_name TEXT, tier TEXT, city TEXT);
    INSERT INTO customers VALUES
      (1, 'Ananya Sharma', 'Gold', 'Mumbai'),
      (2, 'Rahul Verma', 'Silver', 'Delhi'),
      (3, 'Zoya Khan', 'Gold', 'Bengaluru'),
      (4, 'Dev Patel', 'Bronze', 'Ahmedabad'),
      (5, 'Ishaan Roy', 'Silver', 'Kolkata');
    CREATE TABLE products (product_id INT PRIMARY KEY, product_name TEXT, category TEXT, price REAL, rating REAL);
    INSERT INTO products VALUES
      (10, 'Mechanical Keyboard', 'Hardware', 120.0, 4.8),
      (11, 'USB-C Hub', 'Accessories', 45.0, 4.3),
      (12, '4K Monitor', 'Hardware', 420.0, 4.8),
      (13, 'Laptop Stand', 'Accessories', 60.0, 4.5),
      (14, 'Noise-Canceling Headset', 'Audio', 210.0, 4.7);
    CREATE TABLE orders (order_id INT PRIMARY KEY, customer_id INT, product_id INT, amount REAL, status TEXT, order_date TEXT);
    INSERT INTO orders VALUES
      (1001, 1, 12, 420.0, 'COMPLETED', '2026-01-08'),
      (1002, 1, 10, 120.0, 'COMPLETED', '2026-01-19'),
      (1003, 2, 11, 45.0, 'COMPLETED', '2026-01-25'),
      (1004, 3, 14, 210.0, 'COMPLETED', '2026-02-04'),
      (1005, 1, 14, 210.0, 'CANCELLED', '2026-02-11'),
      (1006, 3, 12, 420.0, 'COMPLETED', '2026-02-18'),
      (1007, 4, 13, 60.0, 'PENDING', '2026-02-22'),
      (1008, 1, 11, 45.0, 'COMPLETED', '2026-03-03');
  `,
  validationSql: `
    CREATE TABLE customers (customer_id INT PRIMARY KEY, customer_name TEXT, tier TEXT, city TEXT);
    INSERT INTO customers VALUES
      (1, 'Maya Lin', 'Gold', 'Singapore'),
      (2, 'Noah Brooks', 'Silver', 'Toronto'),
      (3, 'Kira Sato', 'Bronze', 'Tokyo'),
      (4, 'Liam Reed', 'Gold', 'London');
    CREATE TABLE products (product_id INT PRIMARY KEY, product_name TEXT, category TEXT, price REAL, rating REAL);
    INSERT INTO products VALUES
      (10, 'Ergo Mouse', 'Accessories', 85.0, 4.6),
      (11, 'Studio Mic', 'Audio', 190.0, 4.9),
      (12, 'Ultrawide Display', 'Hardware', 580.0, 4.6);
    CREATE TABLE orders (order_id INT PRIMARY KEY, customer_id INT, product_id INT, amount REAL, status TEXT, order_date TEXT);
    INSERT INTO orders VALUES
      (2001, 1, 12, 580.0, 'COMPLETED', '2026-01-14'),
      (2002, 1, 11, 190.0, 'COMPLETED', '2026-01-28'),
      (2003, 2, 10, 85.0, 'CANCELLED', '2026-02-03'),
      (2004, 1, 10, 85.0, 'COMPLETED', '2026-02-14'),
      (2005, 4, 11, 190.0, 'COMPLETED', '2026-02-25');
  `
};

const ACTIVITY_SCHEMA = {
  tables: [
    {
      name: 'user_logins',
      columns: [
        { name: 'user_id', type: 'INT' },
        { name: 'login_date', type: 'TEXT' }
      ]
    }
  ],
  setupSql: `
    CREATE TABLE user_logins (user_id INT, login_date TEXT);
    INSERT INTO user_logins VALUES
      (1, '2026-03-01'),
      (1, '2026-03-02'),
      (1, '2026-03-03'),
      (2, '2026-03-01'),
      (2, '2026-03-03'),
      (3, '2026-03-05'),
      (3, '2026-03-06'),
      (3, '2026-03-07');
  `,
  validationSql: `
    CREATE TABLE user_logins (user_id INT, login_date TEXT);
    INSERT INTO user_logins VALUES
      (10, '2026-04-10'),
      (10, '2026-04-12'),
      (11, '2026-04-10'),
      (11, '2026-04-11'),
      (11, '2026-04-12');
  `
};

export const SQL_PROBLEMS = [
  // 1. SQL Basics
  {
    slug: 'sql-distinct-locations',
    title: 'Unique Office Locations',
    topic: 'SQL Basics',
    difficulty: 'Easy',
    order: 1,
    description: 'Return all distinct office locations from the departments table sorted alphabetically in ascending order.',
    constraints: ['Output column must be named "location".', 'Eliminate duplicates using DISTINCT.'],
    hints: ['Use SELECT DISTINCT location FROM departments ORDER BY location ASC;'],
    explanation: 'DISTINCT removes duplicate values from a projection before sorting cleanly with ORDER BY.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT location\nFROM departments;',
    expectedQuery: 'SELECT DISTINCT location FROM departments ORDER BY location ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-coalesce-bonus',
    title: 'Total Compensation with NULL-Safe Bonus',
    topic: 'SQL Basics',
    difficulty: 'Easy',
    order: 2,
    description: 'List each employee\'s emp_id, name, and effective_bonus (treating NULL bonus as 0) ordered by emp_id ascending.',
    constraints: ['Output columns: emp_id, name, effective_bonus.', 'Sort by emp_id ASC.'],
    hints: ['Use COALESCE(bonus, 0) AS effective_bonus.'],
    explanation: 'COALESCE returns its first non-NULL argument, preventing arithmetic with NULL values from collapsing to NULL.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, name, bonus AS effective_bonus\nFROM employees\nORDER BY emp_id;',
    expectedQuery: 'SELECT emp_id, name, COALESCE(bonus, 0) AS effective_bonus FROM employees ORDER BY emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-case-salary-band',
    title: 'Classify Employee Compensation Bands',
    topic: 'SQL Basics',
    difficulty: 'Easy',
    order: 3,
    description: 'Categorize every employee into a salary_band column: "Senior" if salary >= 130000, "Mid" if salary >= 100000 and < 130000, else "Junior". Return emp_id, name, and salary_band ordered by emp_id ascending.',
    constraints: ['Output columns: emp_id, name, salary_band.', 'Order by emp_id ASC.'],
    hints: ['Use a CASE WHEN ... THEN ... ELSE ... END expression in the SELECT list.'],
    explanation: 'SQL CASE expressions are evaluated top-to-bottom per row and stop on the first matching branch.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, name,\n  CASE\n    WHEN salary >= 130000 THEN \'Senior\'\n    ELSE \'Junior\'\n  END AS salary_band\nFROM employees;',
    expectedQuery: "SELECT emp_id, name, CASE WHEN salary >= 130000 THEN 'Senior' WHEN salary >= 100000 THEN 'Mid' ELSE 'Junior' END AS salary_band FROM employees ORDER BY emp_id ASC;",
    orderSensitive: true
  },

  // 2. SELECT
  {
    slug: 'sql-select-employee-directory',
    title: 'Active Employee Directory Projection',
    topic: 'SELECT',
    difficulty: 'Easy',
    order: 4,
    description: 'Select name, email, and salary for all active employees (is_active = 1), ordered alphabetically by name.',
    constraints: ['Output columns: name, email, salary.', 'Filter is_active = 1 and sort by name ASC.'],
    hints: ['Combine column projection with WHERE is_active = 1 and ORDER BY name ASC.'],
    explanation: 'Explicit column projections avoid pulling unnecessary columns over the wire and decouple queries from schema changes.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT name, email, salary\nFROM employees;',
    expectedQuery: 'SELECT name, email, salary FROM employees WHERE is_active = 1 ORDER BY name ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-computed-annual-comp',
    title: 'Computed Total Compensation',
    topic: 'SELECT',
    difficulty: 'Easy',
    order: 5,
    description: 'Project emp_id, name, and total_comp computed as salary + COALESCE(bonus, 0). Order by total_comp descending, then emp_id ascending.',
    constraints: ['Output columns: emp_id, name, total_comp.', 'Order by total_comp DESC, emp_id ASC.'],
    hints: ['Remember to coalesce NULL bonus values before adding to salary.'],
    explanation: 'Derived arithmetic expressions in SELECT allow creating readable metrics with AS aliases sorted cleanly by ORDER BY.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, name, salary AS total_comp\nFROM employees;',
    expectedQuery: 'SELECT emp_id, name, salary + COALESCE(bonus, 0) AS total_comp FROM employees ORDER BY total_comp DESC, emp_id ASC;',
    orderSensitive: true
  },

  // 3. WHERE
  {
    slug: 'sql-high-earner-filter',
    title: 'High-Earning Active Engineers',
    topic: 'WHERE',
    difficulty: 'Easy',
    order: 6,
    description: 'Find all active employees (is_active = 1) in department 1 whose salary is strictly greater than 120000. Return emp_id, name, and salary ordered by emp_id ASC.',
    constraints: ['Output columns: emp_id, name, salary.', 'All three predicates must match.'],
    hints: ['Combine conditions using AND in the WHERE clause.'],
    explanation: 'Compound WHERE predicates prune non-matching rows before sorting.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, name, salary\nFROM employees\nWHERE salary > 120000;',
    expectedQuery: 'SELECT emp_id, name, salary FROM employees WHERE is_active = 1 AND dept_id = 1 AND salary > 120000 ORDER BY emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-pattern-matching-emails',
    title: 'Filter Corporate Domain Emails',
    topic: 'WHERE',
    difficulty: 'Easy',
    order: 7,
    description: 'Return emp_id and email of all employees whose email does NOT end with "@interviewace.dev", ordered by emp_id ASC.',
    constraints: ['Output columns: emp_id, email.', 'Use LIKE / NOT LIKE pattern matching.'],
    hints: ['Use NOT LIKE \'%@interviewace.dev\'.'],
    explanation: 'NOT LIKE matches wildcard suffixes (%) and excludes matching corporate domain accounts.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, email\nFROM employees;',
    expectedQuery: "SELECT emp_id, email FROM employees WHERE email NOT LIKE '%@interviewace.dev' ORDER BY emp_id ASC;",
    orderSensitive: true
  },
  {
    slug: 'sql-active-recent-orders',
    title: 'Completed High-Value Orders in Window',
    topic: 'WHERE',
    difficulty: 'Medium',
    order: 8,
    description: 'List order_id, customer_id, and amount for orders whose status is "COMPLETED", amount >= 100, and order_date is between "2026-01-15" and "2026-02-28" inclusive. Order by order_id ASC.',
    constraints: ['Output columns: order_id, customer_id, amount.', 'Inclusive date range via BETWEEN.'],
    hints: ['ISO-8601 date strings (YYYY-MM-DD) compare lexicographically with BETWEEN.'],
    explanation: 'Filtering multiple indexed predicates together reduces result volume before returning rows.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: 'SELECT order_id, customer_id, amount\nFROM orders;',
    expectedQuery: "SELECT order_id, customer_id, amount FROM orders WHERE status = 'COMPLETED' AND amount >= 100 AND order_date BETWEEN '2026-01-15' AND '2026-02-28' ORDER BY order_id ASC;",
    orderSensitive: true
  },

  // 4. ORDER BY
  {
    slug: 'sql-top-paid-employees',
    title: 'Top 3 Highest-Paid Active Employees',
    topic: 'ORDER BY',
    difficulty: 'Easy',
    order: 9,
    description: 'Retrieve name and salary of the top 3 highest-paid active employees (is_active = 1). Break salary ties by emp_id ascending.',
    constraints: ['Output columns: name, salary.', 'Use ORDER BY ... LIMIT 3.'],
    hints: ['Filter active rows first, sort by salary DESC, emp_id ASC, then LIMIT 3.'],
    explanation: 'Explicit tie-breaker columns guarantee deterministic pagination and top-N rankings.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT name, salary\nFROM employees\nWHERE is_active = 1;',
    expectedQuery: 'SELECT name, salary FROM employees WHERE is_active = 1 ORDER BY salary DESC, emp_id ASC LIMIT 3;',
    orderSensitive: true
  },
  {
    slug: 'sql-multi-column-sort-products',
    title: 'Sort Catalog by Rating Then Price',
    topic: 'ORDER BY',
    difficulty: 'Easy',
    order: 10,
    description: 'Return product_name, rating, and price from products sorted by highest rating first, then lowest price first on ties.',
    constraints: ['Output columns: product_name, rating, price.'],
    hints: ['Mix DESC and ASC sort directions per column: ORDER BY rating DESC, price ASC.'],
    explanation: 'Multi-column ORDER BY sorts by primary key first and resolves equal keys with secondary expressions.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: 'SELECT product_name, rating, price\nFROM products;',
    expectedQuery: 'SELECT product_name, rating, price FROM products ORDER BY rating DESC, price ASC;',
    orderSensitive: true
  },

  // 5. GROUP BY
  {
    slug: 'sql-department-headcount',
    title: 'Active Headcount and Payroll per Department',
    topic: 'GROUP BY',
    difficulty: 'Easy',
    order: 11,
    description: 'For active employees (is_active = 1), calculate employee_count and total_salary per dept_id. Return dept_id, employee_count, and total_salary sorted by dept_id ascending.',
    constraints: ['Output columns: dept_id, employee_count, total_salary.', 'Only include active employees.'],
    hints: ['Filter is_active = 1 in WHERE before GROUP BY dept_id.'],
    explanation: 'Filtering with WHERE prior to GROUP BY prevents inactive records from entering aggregate buckets.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT dept_id, COUNT(*) AS employee_count, SUM(salary) AS total_salary\nFROM employees\nGROUP BY dept_id;',
    expectedQuery: 'SELECT dept_id, COUNT(*) AS employee_count, SUM(salary) AS total_salary FROM employees WHERE is_active = 1 GROUP BY dept_id ORDER BY dept_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-having-high-volume-customers',
    title: 'Repeat High-Spend Customers (HAVING)',
    topic: 'GROUP BY',
    difficulty: 'Medium',
    order: 12,
    description: 'Find customer_id and total_spent for customers who placed at least 2 COMPLETED orders. Order by total_spent descending, customer_id ascending.',
    constraints: ['Output columns: customer_id, total_spent.', 'Filter COMPLETED orders, group by customer_id, use HAVING COUNT(*) >= 2.'],
    hints: ['Use WHERE status = \'COMPLETED\' and HAVING COUNT(*) >= 2.'],
    explanation: 'WHERE filters raw rows prior to grouping, whereas HAVING filters summarized groups afterward.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: 'SELECT customer_id, SUM(amount) AS total_spent\nFROM orders\nGROUP BY customer_id;',
    expectedQuery: "SELECT customer_id, SUM(amount) AS total_spent FROM orders WHERE status = 'COMPLETED' GROUP BY customer_id HAVING COUNT(*) >= 2 ORDER BY total_spent DESC, customer_id ASC;",
    orderSensitive: true
  },
  {
    slug: 'sql-monthly-revenue-summary',
    title: 'Monthly Completed Revenue Summary',
    topic: 'GROUP BY',
    difficulty: 'Medium',
    order: 13,
    description: 'Group COMPLETED orders by order_month (YYYY-MM substring of order_date) and return order_month, order_count, and revenue sorted chronologically by order_month ASC.',
    constraints: ['Output columns: order_month, order_count, revenue.', 'Use SUBSTR(order_date, 1, 7) AS order_month.'],
    hints: ['Extract YYYY-MM with SUBSTR(order_date, 1, 7) and group by that expression.'],
    explanation: 'Deriving a formatted period expression lets GROUP BY aggregate time-series metrics per calendar month.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: "SELECT SUBSTR(order_date, 1, 7) AS order_month, COUNT(*) AS order_count, SUM(amount) AS revenue\nFROM orders;",
    expectedQuery: "SELECT SUBSTR(order_date, 1, 7) AS order_month, COUNT(*) AS order_count, SUM(amount) AS revenue FROM orders WHERE status = 'COMPLETED' GROUP BY SUBSTR(order_date, 1, 7) ORDER BY order_month ASC;",
    orderSensitive: true
  },

  // 6. JOINS
  {
    slug: 'sql-employee-department-inner-join',
    title: 'Employee Roster with Department Name',
    topic: 'JOINS',
    difficulty: 'Easy',
    order: 14,
    description: 'Join employees with departments to list each active employee\'s emp_id, name, dept_name, and salary ordered by emp_id ASC.',
    constraints: ['Output columns: emp_id, name, dept_name, salary.', 'Filter e.is_active = 1.'],
    hints: ['Use INNER JOIN departments d ON e.dept_id = d.dept_id.'],
    explanation: 'INNER JOIN links matching foreign key rows across normalized relational tables.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT e.emp_id, e.name, d.dept_name, e.salary\nFROM employees e\nJOIN departments d ON e.dept_id = d.dept_id;',
    expectedQuery: 'SELECT e.emp_id, e.name, d.dept_name, e.salary FROM employees e INNER JOIN departments d ON e.dept_id = d.dept_id WHERE e.is_active = 1 ORDER BY e.emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-customers-without-completed-orders',
    title: 'Customers Without Any Completed Orders (Anti-Join)',
    topic: 'JOINS',
    difficulty: 'Medium',
    order: 15,
    description: 'Return customer_id and customer_name of customers who have ZERO COMPLETED orders (including customers with only pending/cancelled orders or no orders at all). Sort by customer_id ASC.',
    constraints: ['Output columns: customer_id, customer_name.', 'Place status filter inside the LEFT JOIN ON clause.'],
    hints: ['LEFT JOIN orders o ON c.customer_id = o.customer_id AND o.status = \'COMPLETED\', then check WHERE o.order_id IS NULL.'],
    explanation: 'Placing the status condition inside LEFT JOIN ON preserves customers whose non-completed orders would otherwise get eliminated before the NULL check.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: 'SELECT c.customer_id, c.customer_name\nFROM customers c\nLEFT JOIN orders o ON c.customer_id = o.customer_id\nWHERE o.order_id IS NULL;',
    expectedQuery: "SELECT c.customer_id, c.customer_name FROM customers c LEFT JOIN orders o ON c.customer_id = o.customer_id AND o.status = 'COMPLETED' WHERE o.order_id IS NULL ORDER BY c.customer_id ASC;",
    orderSensitive: true
  },
  {
    slug: 'sql-employee-manager-self-join',
    title: 'Employees Earning Strictly More Than Their Manager',
    topic: 'JOINS',
    difficulty: 'Medium',
    order: 16,
    description: 'Using a self-join on employees, list emp_id, name AS employee_name, salary AS employee_salary, and m.name AS manager_name for employees whose salary exceeds their direct manager\'s salary. Order by emp_id ASC.',
    constraints: ['Output columns: emp_id, employee_name, employee_salary, manager_name.'],
    hints: ['Join employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary.'],
    explanation: 'A self-join pairs child rows against parent rows inside the same hierarchical table via distinct table aliases.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT e.emp_id, e.name AS employee_name, e.salary AS employee_salary, m.name AS manager_name\nFROM employees e\nJOIN employees m ON e.manager_id = m.emp_id;',
    expectedQuery: 'SELECT e.emp_id, e.name AS employee_name, e.salary AS employee_salary, m.name AS manager_name FROM employees e INNER JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary ORDER BY e.emp_id ASC;',
    orderSensitive: true
  },

  // 7. Subqueries
  {
    slug: 'sql-above-company-average',
    title: 'Earners Above Company Average Salary',
    topic: 'Subqueries',
    difficulty: 'Medium',
    order: 17,
    description: 'Find all employees whose salary is strictly greater than the overall average salary across the entire employees table. Return emp_id, name, and salary ordered by salary DESC, emp_id ASC.',
    constraints: ['Output columns: emp_id, name, salary.'],
    hints: ['Compare salary > (SELECT AVG(salary) FROM employees).'],
    explanation: 'A scalar non-correlated subquery computes a single baseline threshold evaluated once before the outer filter.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT emp_id, name, salary\nFROM employees\nWHERE salary > 0;',
    expectedQuery: 'SELECT emp_id, name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees) ORDER BY salary DESC, emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-above-department-average',
    title: 'Earners Above Their Department Average',
    topic: 'Subqueries',
    difficulty: 'Medium',
    order: 18,
    description: 'Find employees whose salary is strictly greater than the average salary of their own dept_id. Return emp_id, name, dept_id, and salary ordered by emp_id ASC.',
    constraints: ['Output columns: emp_id, name, dept_id, salary.'],
    hints: ['Use a correlated subquery matching e2.dept_id = e1.dept_id.'],
    explanation: 'Correlated subqueries reference outer row attributes so thresholds are evaluated per group without changing outer row cardinality.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT e1.emp_id, e1.name, e1.dept_id, e1.salary\nFROM employees e1;',
    expectedQuery: 'SELECT e1.emp_id, e1.name, e1.dept_id, e1.salary FROM employees e1 WHERE e1.salary > (SELECT AVG(e2.salary) FROM employees e2 WHERE e2.dept_id = e1.dept_id) ORDER BY e1.emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-second-highest-salary',
    title: 'Second Highest Distinct Salary',
    topic: 'Subqueries',
    difficulty: 'Medium',
    order: 19,
    description: 'Return the single second highest distinct salary across all employees under column name "second_highest_salary".',
    constraints: ['Output column: second_highest_salary.', 'Must handle duplicate top salaries properly.'],
    hints: ['Use MAX(salary) WHERE salary < (SELECT MAX(salary) FROM employees).'],
    explanation: 'Nesting MAX(salary) below the global maximum cleanly avoids OFFEST edge cases when duplicates or ties exist at the top.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT MAX(salary) AS second_highest_salary\nFROM employees;',
    expectedQuery: 'SELECT MAX(salary) AS second_highest_salary FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);',
    orderSensitive: false
  },

  // 8. Aggregate Functions
  {
    slug: 'sql-sales-kpi-summary',
    title: 'Order Revenue KPI Summary',
    topic: 'Aggregate Functions',
    difficulty: 'Easy',
    order: 20,
    description: 'Compute total_orders, total_revenue, avg_order_value (rounded to 2 decimal places), and max_order across all COMPLETED orders.',
    constraints: ['Output columns: total_orders, total_revenue, avg_order_value, max_order.', 'Round AVG(amount) with ROUND(..., 2).'],
    hints: ['Use COUNT(*), SUM(amount), ROUND(AVG(amount), 2), and MAX(amount).'],
    explanation: 'Aggregate functions summarize matching rows into single executive KPIs.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: "SELECT COUNT(*) AS total_orders\nFROM orders\nWHERE status = 'COMPLETED';",
    expectedQuery: "SELECT COUNT(*) AS total_orders, SUM(amount) AS total_revenue, ROUND(AVG(amount), 2) AS avg_order_value, MAX(amount) AS max_order FROM orders WHERE status = 'COMPLETED';",
    orderSensitive: false
  },
  {
    slug: 'sql-conditional-count-orders',
    title: 'Order Fulfillment Breakdown by Customer',
    topic: 'Aggregate Functions',
    difficulty: 'Medium',
    order: 21,
    description: 'For each customer in customers, return customer_id, completed_count, and non_completed_count (cancelled/pending orders) ordered by customer_id ASC.',
    constraints: ['Output columns: customer_id, completed_count, non_completed_count.', 'Include customers with 0 orders (counts = 0).'],
    hints: ['Use LEFT JOIN orders and SUM(CASE WHEN o.status = \'COMPLETED\' THEN 1 ELSE 0 END).'],
    explanation: 'Conditional aggregation with CASE inside SUM() pivots status counts cleanly in a single pass.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: 'SELECT c.customer_id, 0 AS completed_count, 0 AS non_completed_count\nFROM customers c\nORDER BY c.customer_id;',
    expectedQuery: "SELECT c.customer_id, SUM(CASE WHEN o.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count, SUM(CASE WHEN o.order_id IS NOT NULL AND o.status != 'COMPLETED' THEN 1 ELSE 0 END) AS non_completed_count FROM customers c LEFT JOIN orders o ON c.customer_id = o.customer_id GROUP BY c.customer_id ORDER BY c.customer_id ASC;",
    orderSensitive: true
  },

  // 9. Window Functions
  {
    slug: 'sql-rank-salaries-per-department',
    title: 'Dense Rank Salaries Within Each Department',
    topic: 'Window Functions',
    difficulty: 'Medium',
    order: 22,
    description: 'Return dept_id, emp_id, name, salary, and salary_rank calculated using DENSE_RANK() partitioned by dept_id and ordered by salary DESC. Sort final rows by dept_id ASC, salary_rank ASC, emp_id ASC.',
    constraints: ['Output columns: dept_id, emp_id, name, salary, salary_rank.'],
    hints: ['Use DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank.'],
    explanation: 'DENSE_RANK() assigns consecutive ranks without gaps when tied salaries share the same value inside a partition.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'SELECT dept_id, emp_id, name, salary, 1 AS salary_rank\nFROM employees;',
    expectedQuery: 'SELECT dept_id, emp_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY dept_id ASC, salary_rank ASC, emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-running-total-revenue',
    title: 'Cumulative Running Total of Completed Orders',
    topic: 'Window Functions',
    difficulty: 'Medium',
    order: 23,
    description: 'For COMPLETED orders ordered chronologically by order_date ASC, order_id ASC, compute running_total as the cumulative SUM(amount). Return order_id, order_date, amount, and running_total.',
    constraints: ['Output columns: order_id, order_date, amount, running_total.'],
    hints: ['Use SUM(amount) OVER (ORDER BY order_date ASC, order_id ASC) AS running_total.'],
    explanation: 'Adding an ORDER BY inside OVER() converts SUM into a cumulative prefix running total.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: "SELECT order_id, order_date, amount, amount AS running_total\nFROM orders\nWHERE status = 'COMPLETED';",
    expectedQuery: "SELECT order_id, order_date, amount, SUM(amount) OVER (ORDER BY order_date ASC, order_id ASC) AS running_total FROM orders WHERE status = 'COMPLETED' ORDER BY order_date ASC, order_id ASC;",
    orderSensitive: true
  },
  {
    slug: 'sql-order-lag-delta',
    title: 'Spend Delta From Previous Completed Order',
    topic: 'Window Functions',
    difficulty: 'Hard',
    order: 24,
    description: 'For COMPLETED orders ordered by order_date ASC, order_id ASC, show order_id, amount, prev_amount (using LAG(amount) over the sequence, NULL for first order), and amount_delta (amount - prev_amount).',
    constraints: ['Output columns: order_id, amount, prev_amount, amount_delta.'],
    hints: ['Compute LAG(amount) OVER (ORDER BY order_date ASC, order_id ASC) and subtract it from amount.'],
    explanation: 'LAG() inspects an earlier row in the same result partition without needing a self-join.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: "SELECT order_id, amount, NULL AS prev_amount, NULL AS amount_delta\nFROM orders\nWHERE status = 'COMPLETED';",
    expectedQuery: "SELECT order_id, amount, LAG(amount) OVER (ORDER BY order_date ASC, order_id ASC) AS prev_amount, amount - LAG(amount) OVER (ORDER BY order_date ASC, order_id ASC) AS amount_delta FROM orders WHERE status = 'COMPLETED' ORDER BY order_date ASC, order_id ASC;",
    orderSensitive: true
  },

  // 10. CTEs
  {
    slug: 'sql-top-two-earners-cte',
    title: 'Top 2 Salaries per Department via CTE',
    topic: 'CTEs',
    difficulty: 'Medium',
    order: 25,
    description: 'Using a CTE with DENSE_RANK(), retrieve dept_id, emp_id, name, and salary for employees ranked 1st or 2nd highest within their department. Order by dept_id ASC, salary DESC, emp_id ASC.',
    constraints: ['Output columns: dept_id, emp_id, name, salary.', 'Filter rank <= 2 in the outer query reading the CTE.'],
    hints: ['Window functions cannot appear directly in WHERE; compute the rank inside WITH Ranked AS (...) and filter outside.'],
    explanation: 'Wrapping window functions inside a Common Table Expression separates analytical computation from downstream filtering cleanly.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'WITH Ranked AS (\n  SELECT dept_id, emp_id, name, salary,\n         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT dept_id, emp_id, name, salary\nFROM Ranked;',
    expectedQuery: 'WITH Ranked AS (SELECT dept_id, emp_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk FROM employees) SELECT dept_id, emp_id, name, salary FROM Ranked WHERE rnk <= 2 ORDER BY dept_id ASC, salary DESC, emp_id ASC;',
    orderSensitive: true
  },
  {
    slug: 'sql-multi-stage-customer-ltv',
    title: 'Customers Above Average Completed Spend (CTE Pipeline)',
    topic: 'CTEs',
    difficulty: 'Hard',
    order: 26,
    description: 'Build a CTE aggregating COMPLETED spend per customer (customer_id, total_spend), join with customers to return customer_id, customer_name, and total_spend for customers exceeding the average customer total_spend. Order by total_spend DESC, customer_id ASC.',
    constraints: ['Output columns: customer_id, customer_name, total_spend.'],
    hints: ['First CTE summarizes per-customer COMPLETED spend; second step filters against (SELECT AVG(total_spend) FROM SpendCTE).'],
    explanation: 'Multi-stage CTEs model analytics pipelines step by step without nesting multiple subqueries inside FROM.',
    schemas: COMMERCE_SCHEMA.tables,
    setupSql: COMMERCE_SCHEMA.setupSql,
    validationSetupSql: COMMERCE_SCHEMA.validationSql,
    starterQuery: "WITH CustomerSpend AS (\n  SELECT customer_id, SUM(amount) AS total_spend\n  FROM orders\n  WHERE status = 'COMPLETED'\n  GROUP BY customer_id\n)\nSELECT c.customer_id, c.customer_name, cs.total_spend\nFROM CustomerSpend cs\nJOIN customers c ON c.customer_id = cs.customer_id;",
    expectedQuery: "WITH CustomerSpend AS (SELECT customer_id, SUM(amount) AS total_spend FROM orders WHERE status = 'COMPLETED' GROUP BY customer_id) SELECT c.customer_id, c.customer_name, cs.total_spend FROM CustomerSpend cs INNER JOIN customers c ON c.customer_id = cs.customer_id WHERE cs.total_spend > (SELECT AVG(total_spend) FROM CustomerSpend) ORDER BY cs.total_spend DESC, c.customer_id ASC;",
    orderSensitive: true
  },

  // 11. Advanced SQL
  {
    slug: 'sql-consecutive-login-streaks',
    title: 'Users With 3+ Consecutive Login Days',
    topic: 'Advanced SQL',
    difficulty: 'Hard',
    order: 27,
    description: 'Identify user_id values that logged in on at least 3 consecutive calendar days in user_logins. Return distinct user_id sorted ascending.',
    constraints: ['Output column: user_id.', 'Sorted ascending without duplicates.'],
    hints: ['Subtract ROW_NUMBER() days from login_date (or check JULIANDAY gap / LAG 2 rows back = 2 days).'],
    explanation: 'Gaps-and-islands detects contiguous date sequences by grouping on date(login_date, -ROW_NUMBER days) or checking LAG offsets.',
    schemas: ACTIVITY_SCHEMA.tables,
    setupSql: ACTIVITY_SCHEMA.setupSql,
    validationSetupSql: ACTIVITY_SCHEMA.validationSql,
    starterQuery: 'SELECT DISTINCT user_id\nFROM user_logins\nORDER BY user_id ASC;',
    expectedQuery: "WITH Ordered AS (SELECT DISTINCT user_id, login_date FROM user_logins), Streaks AS (SELECT user_id, DATE(login_date, '-' || ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) || ' days') AS grp FROM Ordered) SELECT DISTINCT user_id FROM Streaks GROUP BY user_id, grp HAVING COUNT(*) >= 3 ORDER BY user_id ASC;",
    orderSensitive: true
  },
  {
    slug: 'sql-org-hierarchy-recursive-cte',
    title: 'Organizational Depth Level Using Recursive CTE',
    topic: 'Advanced SQL',
    difficulty: 'Hard',
    order: 28,
    description: 'Compute each employee\'s reporting depth starting from top-level executives (manager_id IS NULL at depth 1) down to reports (manager depth + 1) using WITH RECURSIVE. Return emp_id, name, and org_depth ordered by org_depth ASC, emp_id ASC.',
    constraints: ['Output columns: emp_id, name, org_depth.'],
    hints: ['Anchor: WHERE manager_id IS NULL (org_depth = 1). Recursive step: JOIN employees e ON e.manager_id = h.emp_id with h.org_depth + 1.'],
    explanation: 'Recursive CTEs traverse arbitrary-depth parent-child hierarchies natively in SQL.',
    schemas: COMPANY_SCHEMA.tables,
    setupSql: COMPANY_SCHEMA.setupSql,
    validationSetupSql: COMPANY_SCHEMA.validationSql,
    starterQuery: 'WITH RECURSIVE Org AS (\n  SELECT emp_id, name, 1 AS org_depth\n  FROM employees\n  WHERE manager_id IS NULL\n)\nSELECT emp_id, name, org_depth\nFROM Org;',
    expectedQuery: 'WITH RECURSIVE Org AS (SELECT emp_id, name, 1 AS org_depth FROM employees WHERE manager_id IS NULL UNION ALL SELECT e.emp_id, e.name, o.org_depth + 1 FROM employees e INNER JOIN Org o ON e.manager_id = o.emp_id) SELECT emp_id, name, org_depth FROM Org ORDER BY org_depth ASC, emp_id ASC;',
    orderSensitive: true
  }
];
