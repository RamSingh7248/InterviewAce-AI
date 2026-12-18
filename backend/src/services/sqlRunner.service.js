const MAX_SQL_LENGTH = 8000;
const MAX_RETURNED_ROWS = 200;

const FORBIDDEN_KEYWORDS_REGEX =
  /\b(ATTACH|DETACH|PRAGMA|VACUUM|LOAD_EXTENSION|CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|TRUNCATE|GRANT|REVOKE|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|ANALYZE|REINDEX)\b|\b(?:OR\s+)?REPLACE\s+INTO\b|\bOR\s+REPLACE\b/i;

let cachedSqliteModule = null;

async function getSqliteModule() {
  if (cachedSqliteModule !== null) {
    return cachedSqliteModule;
  }
  try {
    const mod = await import('node:sqlite');
    cachedSqliteModule = typeof mod?.DatabaseSync === 'function' ? mod : false;
  } catch {
    cachedSqliteModule = false;
  }
  return cachedSqliteModule;
}

export async function isSqlRunnerAvailable() {
  const mod = await getSqliteModule();
  return Boolean(mod);
}

/**
 * Remove SQL comments and string literals safely when scanning structural tokens.
 */
function stripComments(sql) {
  return String(sql || '')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .trim();
}

function stripStringLiterals(sql) {
  return sql.replace(/'(?:''|[^'])*'/g, "''").replace(/"(?:""|[^"])*"/g, '""');
}

export function validateReadOnlySql(rawSql) {
  if (typeof rawSql !== 'string' || !rawSql.trim()) {
    return { valid: false, message: 'SQL query cannot be empty.' };
  }
  if (rawSql.length > MAX_SQL_LENGTH) {
    return { valid: false, message: `SQL query exceeds maximum length of ${MAX_SQL_LENGTH} characters.` };
  }

  const withoutComments = stripComments(rawSql);
  if (!withoutComments) {
    return { valid: false, message: 'SQL query contains no executable statements.' };
  }

  // Allow at most a single optional trailing semicolon
  const trimmedSemi = withoutComments.replace(/;+\s*$/, '');
  const sanitizedForTokenCheck = stripStringLiterals(trimmedSemi);

  if (sanitizedForTokenCheck.includes(';')) {
    return {
      valid: false,
      message: 'Multiple SQL statements are not allowed. Submit a single SELECT or WITH query.'
    };
  }

  if (!/^(SELECT|WITH)\b/i.test(sanitizedForTokenCheck)) {
    return {
      valid: false,
      message: 'Only read-only SELECT or WITH (CTE) queries are permitted in the practice sandbox.'
    };
  }

  const forbiddenMatch = sanitizedForTokenCheck.match(FORBIDDEN_KEYWORDS_REGEX);
  if (forbiddenMatch) {
    return {
      valid: false,
      message: `Disallowed SQL keyword "${forbiddenMatch[1].toUpperCase()}". The sandbox only permits read-only queries.`
    };
  }

  return { valid: true, executableSql: trimmedSemi };
}

/**
 * Run a single read-only SQL query against an isolated ephemeral in-memory SQLite database.
 */
export async function executeSqlInSandbox({ setupSql, userSql, timeoutLimitRows = MAX_RETURNED_ROWS }) {
  const sqlite = await getSqliteModule();
  if (!sqlite) {
    return {
      status: 'unavailable',
      error: 'In-memory SQL engine (node:sqlite) is unavailable in this Node runtime.',
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      durationMs: 0
    };
  }

  const validation = validateReadOnlySql(userSql);
  if (!validation.valid) {
    return {
      status: 'validation_error',
      error: validation.message,
      columns: [],
      rows: [],
      rowCount: 0,
      truncated: false,
      durationMs: 0
    };
  }

  const { DatabaseSync } = sqlite;
  let db = null;
  const start = Date.now();

  try {
    db = new DatabaseSync(':memory:', { allowExtension: false });
    db.exec(setupSql);
    // Engine-level read-only enforcement on top of token validation
    db.exec('PRAGMA query_only = ON;');

    const stmt = db.prepare(validation.executableSql);

    let columns = [];
    if (typeof stmt.columns === 'function') {
      try {
        columns = stmt.columns().map((c) => c.name);
      } catch {
        columns = [];
      }
    }

    let rawRowValues;
    let boundedRows;
    if (typeof stmt.setReturnArrays === 'function') {
      stmt.setReturnArrays(true);
      const rawArrays = stmt.all();
      const sliced = rawArrays.slice(0, timeoutLimitRows);
      rawRowValues = sliced;
      boundedRows = sliced.map((cells) => {
        const obj = {};
        columns.forEach((col, i) => {
          const key = Object.prototype.hasOwnProperty.call(obj, col) ? `${col}_${i + 1}` : col;
          obj[key] = cells[i];
        });
        return obj;
      });
      var totalCount = rawArrays.length;
    } else {
      const rawRows = stmt.all();
      if (columns.length === 0 && rawRows.length > 0) {
        columns = Object.keys(rawRows[0]);
      }
      const sliced = rawRows.slice(0, timeoutLimitRows);
      boundedRows = sliced.map((row) => Object.assign({}, row));
      rawRowValues = boundedRows.map((row) => columns.map((col) => row[col]));
      var totalCount = rawRows.length;
    }

    const truncated = totalCount > timeoutLimitRows;

    return {
      status: 'success',
      error: null,
      columns,
      rows: boundedRows,
      rowValues: rawRowValues,
      rowCount: totalCount,
      truncated,
      durationMs: Date.now() - start
    };
  } catch (err) {
    return {
      status: 'sql_error',
      error: err.message || 'SQL execution failed.',
      columns: [],
      rows: [],
      rowValues: [],
      rowCount: 0,
      truncated: false,
      durationMs: Date.now() - start
    };
  } finally {
    if (db) {
      try {
        db.close();
      } catch {
        // ignore close error
      }
    }
  }
}

function normalizeCell(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return String(val);
    return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(4)));
  }
  const str = String(val).trim();
  if (/^-?\d+(\.\d+)?$/.test(str)) {
    const num = Number(str);
    return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(4)));
  }
  return str;
}

/**
 * Compare candidate query output vs expected query output.
 */
export function compareSqlResults({ userResult, expectedResult, orderSensitive = true }) {
  if (userResult.status !== 'success') {
    return { passed: false, reason: userResult.error || 'User query failed to execute.' };
  }
  if (expectedResult.status !== 'success') {
    return { passed: false, reason: 'Reference query execution failed.' };
  }

  const userCols = (userResult.columns || []).map((c) => c.trim().toLowerCase());
  const expectedCols = (expectedResult.columns || []).map((c) => c.trim().toLowerCase());

  if (userCols.length !== expectedCols.length) {
    return {
      passed: false,
      reason: `Column count mismatch: expected ${expectedCols.length} (${expectedCols.join(', ')}), got ${userCols.length} (${userCols.join(', ')}).`
    };
  }

  for (let i = 0; i < expectedCols.length; i++) {
    if (userCols[i] !== expectedCols[i]) {
      return {
        passed: false,
        reason: `Column name mismatch at position ${i + 1}: expected "${expectedResult.columns[i]}", got "${userResult.columns[i]}".`
      };
    }
  }

  const extractMatrix = (res) => {
    if (Array.isArray(res.rowValues) && res.rowValues.length === res.rows.length) {
      return res.rowValues.map((cells) => cells.map(normalizeCell));
    }
    const cols = (res.columns || []).map((c) => c.trim().toLowerCase());
    return (res.rows || []).map((row) =>
      cols.map((colKey, idx) => {
        const actualKey = Object.keys(row)[idx];
        return normalizeCell(actualKey !== undefined ? row[actualKey] : row[colKey]);
      })
    );
  };

  const userMatrix = extractMatrix(userResult);
  const expectedMatrix = extractMatrix(expectedResult);

  if (userMatrix.length !== expectedMatrix.length) {
    return {
      passed: false,
      reason: `Row count mismatch: expected ${expectedMatrix.length} row(s), got ${userMatrix.length}.`
    };
  }

  const rowKey = (cells) => JSON.stringify(cells);
  const userSerialized = userMatrix.map(rowKey);
  const expectedSerialized = expectedMatrix.map(rowKey);

  if (!orderSensitive) {
    userSerialized.sort();
    expectedSerialized.sort();
  }

  for (let i = 0; i < expectedSerialized.length; i++) {
    if (userSerialized[i] !== expectedSerialized[i]) {
      return {
        passed: false,
        reason: `Result row mismatch at ${orderSensitive ? `row ${i + 1}` : 'sorted comparison'}: expected ${expectedSerialized[i]}, got ${userSerialized[i]}.`
      };
    }
  }

  return { passed: true, reason: 'Query output matches expected results across columns and rows.' };
}
