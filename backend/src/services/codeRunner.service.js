/**
 * InterviewAce AI - Secure CodeRunner Interface
 *
 * SECURITY STRICT RULE:
 * NEVER execute user code directly on the backend host (no eval, vm, child_process, exec, or spawn).
 * Remote execution is delegated strictly to configured isolated sandboxed providers:
 * Judge0, Piston, Wandbox, or Codapi.
 * If no provider is configured (or CODE_RUNNER_PROVIDER=mock), the runner fails closed with 'no_provider'.
 */

const MAX_OUTPUT_BYTES = 10 * 1024; // 10 KB limit
const DEFAULT_TIMEOUT_MS = 5000;    // 5 seconds max CPU hint
const DEFAULT_MEMORY_LIMIT_KB = 128 * 1024; // 128 MB

// Judge0 Language IDs
const JUDGE0_LANGUAGE_IDS = {
  javascript: 63, // Node.js
  typescript: 74, // TypeScript
  python: 71,     // Python 3
  java: 62,       // OpenJDK
  cpp: 54,        // C++ (GCC 9.2.0)
  'c++': 54,
  c: 50,          // C (GCC 9.2.0)
  go: 60,         // Go
  rust: 73        // Rust
};

// Piston language aliases and entry filenames
const PISTON_RUNTIMES = {
  javascript: { language: 'javascript', version: '*', filename: 'main.js' },
  typescript: { language: 'typescript', version: '*', filename: 'main.ts' },
  python: { language: 'python', version: '*', filename: 'main.py' },
  java: { language: 'java', version: '*', filename: 'Main.java' },
  cpp: { language: 'c++', version: '*', filename: 'main.cpp' },
  'c++': { language: 'c++', version: '*', filename: 'main.cpp' },
  c: { language: 'c', version: '*', filename: 'main.c' },
  go: { language: 'go', version: '*', filename: 'main.go' },
  rust: { language: 'rust', version: '*', filename: 'main.rs' }
};

// Default Wandbox compilers (dynamically verified against /api/list.json fallback if needed)
const WANDBOX_DEFAULT_COMPILERS = {
  javascript: 'nodejs-20.17.0',
  typescript: 'typescript-5.6.2',
  python: 'cpython-3.14.10',
  java: 'openjdk-jdk-21+35',
  cpp: 'gcc-13.2.0',
  'c++': 'gcc-13.2.0',
  c: 'gcc-13.2.0-c',
  go: 'go-1.26.11',
  rust: 'rust-1.99.1'
};

const WANDBOX_LANGUAGE_NAMES = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  'c++': 'C++',
  c: 'C',
  go: 'Go',
  rust: 'Rust'
};

let wandboxCompilerCache = { fetchedAt: 0, map: null };

const DRAFT_FALLBACK_HINT =
  'Your draft saving, personal notes, bookmarks, and self-verified Solved tracking still work normally.';

/**
 * Truncate output to avoid denial of service through huge logs
 */
function truncateOutput(str) {
  if (!str) return '';
  if (typeof str !== 'string') str = String(str);
  if (str.length > MAX_OUTPUT_BYTES) {
    return str.slice(0, MAX_OUTPUT_BYTES) + '\n... [Output truncated: exceeded 10KB limit]';
  }
  return str;
}

/**
 * Extract readable error message from JSON or raw text response body
 */
function extractErrorMessage(rawText) {
  if (!rawText) return '';
  try {
    const parsed = JSON.parse(rawText);
    return parsed.message || parsed.error || rawText;
  } catch {
    return String(rawText).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
  }
}

/**
 * Classify HTTP failures from remote execution providers into consistent, user-friendly results
 */
function classifyHttpError(provider, status, rawBody) {
  const detail = extractErrorMessage(rawBody);
  const label =
    provider === 'judge0'
      ? 'Judge0'
      : provider === 'piston'
      ? 'Piston'
      : provider === 'codapi'
      ? 'Codapi'
      : 'Wandbox';

  if (status === 429) {
    return {
      status: 'rate_limited',
      httpStatus: 429,
      stdout: '',
      stderr: truncateOutput(
        `${label} rate limit reached (HTTP 429). Please wait a few seconds and try again. ${DRAFT_FALLBACK_HINT}`
      ),
      exitCode: 1,
      provider
    };
  }

  if (status === 401 || status === 403) {
    const isPistonWhitelist =
      provider === 'piston' && /whitelist/i.test(detail || '');
    const msg = isPistonWhitelist
      ? `The public Piston API (emkc.org) is whitelist-only as of Feb 15, 2026 (HTTP ${status}). Self-host Piston, configure PISTON_API_KEY, or switch CODE_RUNNER_PROVIDER to 'wandbox' or 'judge0'. ${DRAFT_FALLBACK_HINT}`
      : `${label} rejected the request (HTTP ${status}): ${detail || 'Authentication or authorization required.'} ${DRAFT_FALLBACK_HINT}`;
    return {
      status: 'auth_error',
      httpStatus: 502,
      stdout: '',
      stderr: truncateOutput(msg),
      exitCode: 1,
      provider
    };
  }

  if (status === 404) {
    return {
      status: 'error',
      httpStatus: 502,
      stdout: '',
      stderr: truncateOutput(
        `${label} endpoint not found (HTTP 404). Please verify the configured API URL. ${detail}`
      ),
      exitCode: 1,
      provider
    };
  }

  if (status >= 500) {
    return {
      status: 'error',
      httpStatus: 502,
      stdout: '',
      stderr: truncateOutput(
        `${label} remote execution service is temporarily unavailable (HTTP ${status}). Please try again shortly. ${DRAFT_FALLBACK_HINT}`
      ),
      exitCode: 1,
      provider
    };
  }

  return {
    status: 'error',
    httpStatus: 502,
    stdout: '',
    stderr: truncateOutput(`${label} execution error (HTTP ${status}): ${detail || 'Unexpected error.'}`),
    exitCode: 1,
    provider
  };
}

/**
 * Resolve Judge0 submissions endpoint cleanly whether base URL or full path is provided
 */
export function resolveJudge0SubmitEndpoint(rawUrl) {
  const base = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/submissions(\?.*)?$/i.test(base)) {
    return base.includes('?') ? base : `${base}?base64_encoded=false&wait=true`;
  }
  return `${base}/submissions?base64_encoded=false&wait=true`;
}

/**
 * Resolve Piston execute endpoint cleanly for:
 * - full endpoint: https://emkc.org/api/v2/piston/execute
 * - public prefix: https://emkc.org/api/v2/piston  -> .../api/v2/piston/execute
 * - API v2 prefix: https://host/api/v2             -> .../api/v2/execute
 * - self-hosted root: http://localhost:2000        -> .../api/v2/execute
 */
export function resolvePistonExecuteEndpoint(rawUrl) {
  const base = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/execute$/i.test(base)) return base;
  if (/\/api\/v2\/piston$/i.test(base) || /\/piston$/i.test(base) || /\/api\/v2$/i.test(base)) {
    return `${base}/execute`;
  }
  return `${base}/api/v2/execute`;
}

/**
 * Resolve Wandbox compile.json endpoint cleanly from base URL or full endpoint
 */
export function resolveWandboxCompileEndpoint(rawUrl) {
  const base = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/compile\.json$/i.test(base)) return base;
  if (/\/api$/i.test(base)) return `${base}/compile.json`;
  return `${base}/api/compile.json`;
}

function resolveWandboxListEndpoint(rawUrl) {
  const base = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/compile\.json$/i.test(base)) return base.replace(/\/compile\.json$/i, '/list.json');
  if (/\/api$/i.test(base)) return `${base}/list.json`;
  return `${base}/api/list.json`;
}

/**
 * Judge0 Provider Implementation
 */
class Judge0Provider {
  constructor() {
    this.apiUrl = process.env.JUDGE0_API_URL || process.env.JUDGE0_URL || '';
    this.apiKey = process.env.JUDGE0_API_KEY || process.env.JUDGE0_KEY || '';
    this.name = 'judge0';
    this.label = 'Judge0 Remote Sandbox';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiUrl.trim());
  }

  async execute({ code, language, stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const langKey = (language || 'javascript').toLowerCase().trim();
    const languageId = JUDGE0_LANGUAGE_IDS[langKey] || JUDGE0_LANGUAGE_IDS.javascript;
    const startTime = Date.now();

    const headers = {
      'Content-Type': 'application/json'
    };

    if (this.apiKey) {
      headers['X-Auth-Token'] = this.apiKey;
      headers['x-rapidapi-key'] = this.apiKey;
    }

    const payload = {
      source_code: code,
      language_id: languageId,
      stdin: stdin || '',
      cpu_time_limit: Math.min(Math.max(1, Math.floor(timeoutMs / 1000)), 10),
      memory_limit: DEFAULT_MEMORY_LIMIT_KB
    };

    const endpoint = resolveJudge0SubmitEndpoint(this.apiUrl);
    const requestTimeoutMs = Math.max(timeoutMs + 5000, 12000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const response = await globalThis.fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text();
        return {
          ...classifyHttpError('judge0', response.status, errText),
          durationMs: Date.now() - startTime
        };
      }

      const result = await response.json();
      const stdout = truncateOutput(result.stdout || '');
      const compileErr = truncateOutput(result.compile_output || '');
      const stderr = truncateOutput(result.stderr || '');
      const statusId = result.status?.id;

      // Judge0 status IDs: 3 = Accepted, 4 = Wrong Answer, 5 = Time Limit Exceeded, 6 = Compilation Error, etc.
      let execStatus = 'success';
      if (statusId === 6) {
        execStatus = 'compile_error';
      } else if (statusId === 5) {
        execStatus = 'time_limit_exceeded';
      } else if (statusId > 3) {
        execStatus = 'runtime_error';
      }

      return {
        status: execStatus,
        stdout,
        stderr: compileErr ? `${compileErr}\n${stderr}`.trim() : stderr,
        exitCode: statusId === 3 ? 0 : 1,
        durationMs: Date.now() - startTime,
        memoryUsedKb: result.memory || 0,
        provider: 'judge0'
      };
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err.name === 'AbortError' || err.name === 'TimeoutError';
      return {
        status: isTimeout ? 'timeout' : 'error',
        httpStatus: isTimeout ? 504 : 502,
        stdout: '',
        stderr: isTimeout
          ? `Judge0 execution request timed out. Please try again. ${DRAFT_FALLBACK_HINT}`
          : `Judge0 connection failed: ${err.message}. ${DRAFT_FALLBACK_HINT}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'judge0'
      };
    }
  }
}

/**
 * Piston Provider Implementation (self-hosted Piston, whitelisted emkc.org, or Piston-compatible API)
 */
class PistonProvider {
  constructor() {
    this.apiUrl = process.env.PISTON_API_URL || '';
    this.apiKey = process.env.PISTON_API_KEY || '';
    this.name = 'piston';
    this.label = 'Piston Remote Sandbox';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiUrl.trim());
  }

  async execute({ code, language, stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const langKey = (language || 'javascript').toLowerCase().trim();
    const runtime = PISTON_RUNTIMES[langKey] || PISTON_RUNTIMES.javascript;
    const startTime = Date.now();
    const endpoint = resolvePistonExecuteEndpoint(this.apiUrl);

    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey && this.apiKey.trim()) {
      const token = this.apiKey.trim();
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      headers['x-api-key'] = token;
    }

    const runTimeout = Math.min(Math.max(timeoutMs, 1000), 10000);
    const requestTimeoutMs = Math.max(runTimeout + 7000, 15000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const response = await globalThis.fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          language: runtime.language,
          version: runtime.version,
          files: [{ name: runtime.filename, content: code }],
          stdin: stdin || '',
          compile_timeout: 10000,
          run_timeout: runTimeout
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text();
        return {
          ...classifyHttpError('piston', response.status, errText),
          durationMs: Date.now() - startTime
        };
      }

      const result = await response.json();
      const compile = result.compile || {};
      const run = result.run || {};
      if (compile.code !== undefined && compile.code !== 0) {
        return {
          status: 'compile_error',
          stdout: truncateOutput(compile.stdout || ''),
          stderr: truncateOutput(compile.stderr || compile.output || 'Compilation error'),
          exitCode: compile.code || 1,
          durationMs: Date.now() - startTime,
          provider: 'piston'
        };
      }

      const timedOut = run.signal === 'SIGKILL' || /timed?\s*out/i.test(run.stderr || '');
      let execStatus = 'success';
      if (timedOut) execStatus = 'time_limit_exceeded';
      else if ((run.code ?? 0) !== 0) execStatus = 'runtime_error';

      return {
        status: execStatus,
        stdout: truncateOutput(run.stdout || ''),
        stderr: truncateOutput(run.stderr || ''),
        exitCode: run.code ?? 0,
        durationMs: Date.now() - startTime,
        provider: 'piston'
      };
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err.name === 'AbortError' || err.name === 'TimeoutError';
      return {
        status: isTimeout ? 'timeout' : 'error',
        httpStatus: isTimeout ? 504 : 502,
        stdout: '',
        stderr: isTimeout
          ? `Piston execution request timed out. The service may be busy—please try again. ${DRAFT_FALLBACK_HINT}`
          : `Piston connection failed: ${err.message}. ${DRAFT_FALLBACK_HINT}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'piston'
      };
    }
  }
}

/**
 * Wandbox Provider Implementation (free, no-key public remote sandbox or self-hosted Wandbox)
 */
class WandboxProvider {
  constructor() {
    this.apiUrl = process.env.WANDBOX_API_URL || '';
    this.name = 'wandbox';
    this.label = 'Wandbox Remote Sandbox';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiUrl.trim());
  }

  async resolveCompiler(langKey) {
    const fallback = WANDBOX_DEFAULT_COMPILERS[langKey] || WANDBOX_DEFAULT_COMPILERS.javascript;
    const now = Date.now();
    if (wandboxCompilerCache.map && now - wandboxCompilerCache.fetchedAt < 6 * 60 * 60 * 1000) {
      return wandboxCompilerCache.map[langKey] || fallback;
    }

    try {
      const listUrl = resolveWandboxListEndpoint(this.apiUrl);
      const res = await globalThis.fetch(listUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      });
      if (!res.ok) return fallback;
      const list = await res.json();
      if (!Array.isArray(list)) return fallback;

      const resolved = {};
      for (const [key, langName] of Object.entries(WANDBOX_LANGUAGE_NAMES)) {
        const candidates = list.filter((item) => item.language === langName && !/head$/i.test(item.name));
        const preferredDefault = WANDBOX_DEFAULT_COMPILERS[key];
        const exact = candidates.find((item) => item.name === preferredDefault);
        if (exact) {
          resolved[key] = exact.name;
        } else if (candidates.length > 0) {
          resolved[key] = candidates[0].name;
        } else {
          const anyMatch = list.find((item) => item.language === langName);
          resolved[key] = anyMatch?.name || preferredDefault;
        }
      }
      wandboxCompilerCache = { fetchedAt: now, map: resolved };
      return resolved[langKey] || fallback;
    } catch {
      return fallback;
    }
  }

  async executeOnce({ code, language, stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const langKey = (language || 'javascript').toLowerCase().trim();
    const compiler = await this.resolveCompiler(langKey);
    const startTime = Date.now();
    const endpoint = resolveWandboxCompileEndpoint(this.apiUrl);

    const requestTimeoutMs = Math.max(timeoutMs + 15000, 22000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const response = await globalThis.fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compiler,
          code,
          stdin: stdin || ''
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text();
        return {
          ...classifyHttpError('wandbox', response.status, errText),
          durationMs: Date.now() - startTime
        };
      }

      const result = await response.json();
      const statusNum = Number(result.status ?? 0);
      const compileErr = truncateOutput(result.compiler_error || '');
      const programErr = truncateOutput(result.program_error || '');
      const stdout = truncateOutput(result.program_output || '');
      const signal = String(result.signal || '');

      // Wandbox container fork/resource exhaustion is an infrastructure failure, not user code error
      if (/OCI runtime error|Resource temporarily unavailable/i.test(compileErr)) {
        return {
          status: 'error',
          transientOverload: true,
          httpStatus: 502,
          stdout: '',
          stderr: truncateOutput(
            `Wandbox remote sandbox is temporarily overloaded. Please wait a moment and retry. ${DRAFT_FALLBACK_HINT}`
          ),
          exitCode: 1,
          durationMs: Date.now() - startTime,
          provider: 'wandbox'
        };
      }

      let execStatus = 'success';
      if (compileErr && statusNum !== 0) {
        execStatus = 'compile_error';
      } else if (signal === 'SIGKILL' || signal === 'Killed' || /timed?\s*out/i.test(programErr)) {
        execStatus = 'time_limit_exceeded';
      } else if (statusNum !== 0) {
        execStatus = 'runtime_error';
      }

      return {
        status: execStatus,
        stdout,
        stderr: compileErr ? `${compileErr}\n${programErr}`.trim() : programErr,
        exitCode: Number.isNaN(statusNum) ? 1 : statusNum,
        durationMs: Date.now() - startTime,
        provider: 'wandbox'
      };
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err.name === 'AbortError' || err.name === 'TimeoutError';
      return {
        status: isTimeout ? 'timeout' : 'error',
        httpStatus: isTimeout ? 504 : 502,
        stdout: '',
        stderr: isTimeout
          ? `Wandbox remote sandbox timed out while running ${langKey}. The shared service may be busy—please try again. ${DRAFT_FALLBACK_HINT}`
          : `Wandbox connection failed: ${err.message}. ${DRAFT_FALLBACK_HINT}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'wandbox'
      };
    }
  }

  async execute(params) {
    const first = await this.executeOnce(params);
    if (first.transientOverload) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const second = await this.executeOnce(params);
      delete second.transientOverload;
      return second;
    }
    delete first.transientOverload;
    return first;
  }
}

/**
 * Resolve Codapi /v1/exec endpoint cleanly from base URL or full endpoint
 */
export function resolveCodapiExecEndpoint(rawUrl) {
  const base = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/v1\/exec$/i.test(base) || /\/exec$/i.test(base)) return base;
  if (/\/v1$/i.test(base)) return `${base}/exec`;
  return `${base}/v1/exec`;
}

const CODAPI_SANDBOXES = {
  javascript: 'typescript',
  typescript: 'typescript',
  python: 'python',
  java: 'java',
  cpp: 'cpp',
  'c++': 'cpp',
  c: 'gcc',
  go: 'go',
  rust: 'rust'
};

/**
 * Codapi public cloud ignores top-level `stdin` JSON field, while additional
 * files in `files` are mounted in the working directory. Adapt stdin reads to
 * read from `__stdin__.txt` inside the isolated remote sandbox.
 */
function adaptCodeForCodapiFileStdin(code, langKey, hasStdin) {
  let src = String(code || '');
  if (langKey === 'javascript') {
    if (!/^\s*\/\/\s*@ts-nocheck/.test(src)) {
      src = `// @ts-nocheck\n${src}`;
    }
    if (hasStdin && /require\(['"]fs['"]\)\.readFileSync\(\s*0/.test(src)) {
      src = `import * as __dsaFs from 'node:fs';\n${src.replace(
        /require\(['"]fs['"]\)\.readFileSync\(\s*0(?:\s*,\s*['"][^'"]+['"])?\s*\)/g,
        "__dsaFs.readFileSync('__stdin__.txt', 'utf8')"
      )}`;
    }
    return src;
  }

  if (langKey === 'typescript') {
    if (hasStdin && /require\(['"]fs['"]\)\.readFileSync\(\s*0/.test(src)) {
      src = `import * as __dsaFs from 'node:fs';\n${src
        .replace(/declare const require:\s*any;\s*/g, '')
        .replace(
          /require\(['"]fs['"]\)\.readFileSync\(\s*0(?:\s*,\s*['"][^'"]+['"])?\s*\)/g,
          "__dsaFs.readFileSync('__stdin__.txt', 'utf8')"
        )}`;
    }
    return src;
  }

  if (langKey === 'python' && hasStdin && /\bsys\.stdin\b|\binput\s*\(/.test(src)) {
    return `import sys as __dsa_sys\n__dsa_sys.stdin = open('__stdin__.txt', 'r', encoding='utf-8')\n${src}`;
  }

  if (langKey === 'java' && hasStdin && /System\.in\.readAllBytes\(\)/.test(src)) {
    return src.replace(
      /System\.in\.readAllBytes\(\)/g,
      'java.nio.file.Files.readAllBytes(java.nio.file.Path.of("__stdin__.txt"))'
    );
  }

  if ((langKey === 'cpp' || langKey === 'c++') && hasStdin && /std::cin\.rdbuf\(\)/.test(src)) {
    const withFstream = /<fstream>/.test(src) ? src : `#include <fstream>\n${src}`;
    return withFstream.replace(
      /std::cin\.rdbuf\(\)/g,
      '([&]() -> std::streambuf* { static std::ifstream __dsaIn("__stdin__.txt"); return __dsaIn.rdbuf(); })()'
    );
  }

  return src;
}

/**
 * Codapi Provider Implementation (Apache-2.0 open-source sandbox; free cloud tier or self-hosted)
 */
class CodapiProvider {
  constructor() {
    this.apiUrl = process.env.CODAPI_API_URL || '';
    this.apiKey = process.env.CODAPI_API_KEY || '';
    this.name = 'codapi';
    this.label = 'Codapi Remote Sandbox';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiUrl.trim());
  }

  async execute({ code, language, stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const langKey = (language || 'javascript').toLowerCase().trim();
    const sandbox = CODAPI_SANDBOXES[langKey] || CODAPI_SANDBOXES.javascript;
    const startTime = Date.now();
    const endpoint = resolveCodapiExecEndpoint(this.apiUrl);

    const hasStdin = typeof stdin === 'string' && stdin.length > 0;
    const adaptedCode = adaptCodeForCodapiFileStdin(code, langKey, hasStdin);
    const files = { '': adaptedCode };
    if (hasStdin) {
      files['__stdin__.txt'] = stdin;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey && this.apiKey.trim()) {
      const token = this.apiKey.trim();
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }

    const requestTimeoutMs = Math.max(timeoutMs + 10000, 15000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const response = await globalThis.fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sandbox,
          command: 'run',
          files
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text();
        return {
          ...classifyHttpError('codapi', response.status, errText),
          durationMs: Date.now() - startTime
        };
      }

      const result = await response.json();
      const stdout = truncateOutput(result.stdout || '');
      const stderr = truncateOutput(result.stderr || '');
      const ok = result.ok !== false;

      let execStatus = 'success';
      if (!ok) {
        if (/timed?\s*out|exceeded/i.test(stderr)) execStatus = 'time_limit_exceeded';
        else if (/error:|SyntaxError|IndentationError|Compilation|cannot find symbol/i.test(stderr)) {
          execStatus = 'compile_error';
        } else {
          execStatus = 'runtime_error';
        }
      } else if (stderr && !stdout) {
        if (/SyntaxError|Could not resolve|\[ERROR\]|error:/i.test(stderr)) {
          execStatus = 'compile_error';
        } else {
          execStatus = 'runtime_error';
        }
      }

      return {
        status: execStatus,
        stdout,
        stderr,
        exitCode: execStatus === 'success' ? 0 : 1,
        durationMs: typeof result.duration === 'number' ? result.duration : Date.now() - startTime,
        provider: 'codapi'
      };
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err.name === 'AbortError' || err.name === 'TimeoutError';
      return {
        status: isTimeout ? 'timeout' : 'error',
        httpStatus: isTimeout ? 504 : 502,
        stdout: '',
        stderr: isTimeout
          ? `Codapi remote sandbox timed out while running ${langKey}. Please try again. ${DRAFT_FALLBACK_HINT}`
          : `Codapi connection failed: ${err.message}. ${DRAFT_FALLBACK_HINT}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'codapi'
      };
    }
  }
}

/**
 * Null Provider when no remote runner is configured
 */
class NullProvider {
  constructor() {
    this.name = 'none';
    this.label = 'Unconfigured';
  }

  isConfigured() {
    return false;
  }

  async execute({ language }) {
    return {
      status: 'no_provider',
      stdout: '',
      stderr: `No isolated remote execution service (Judge0, Piston, Codapi, or Wandbox) is configured for ${language || 'this language'}.`,
      exitCode: 1,
      durationMs: 0,
      provider: 'none'
    };
  }
}

function escapeRegExp(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasValidDriver(driver) {
  return Boolean(
    driver &&
      typeof driver.methodName === 'string' &&
      /^[A-Za-z_][A-Za-z0-9_]*$/.test(driver.methodName) &&
      Array.isArray(driver.params) &&
      typeof driver.returnType === 'string'
  );
}

function codeDefinesMethod(src, methodName) {
  const escaped = escapeRegExp(methodName);
  return new RegExp(`\\b${escaped}\\s*\\(`).test(String(src || ''));
}

function buildTypedJavaWrapper(src, driver) {
  const delim = JSON.stringify(driver.outputDelimiter ?? ' ');
  const importSet = new Set(['import java.io.*;', 'import java.util.*;']);
  const bodyLines = [];
  for (const line of src.split(/\r?\n/)) {
    if (/^\s*import\s+/.test(line)) {
      importSet.add(line.trim());
    } else {
      bodyLines.push(line);
    }
  }
  const bodyWithoutImports = bodyLines.join('\n').replace(/public\s+class\s+Solution/, 'class Solution');

  const parseLines = [];
  const argNames = [];
  if (driver.params.length === 1 && driver.params[0].type === 'string') {
    parseLines.push('        String __arg0 = __raw.replaceAll("\\r?\\n$", "");');
    argNames.push('__arg0');
  } else {
    parseLines.push('        String[] __lines = __raw.replaceAll("\\r\\n", "\\n").split("\\n", -1);');
    driver.params.forEach((param, idx) => {
      const lineVar = `(__lines.length > ${idx} ? __lines[${idx}] : "")`;
      const argVar = `__arg${idx}`;
      argNames.push(argVar);
      if (param.type === 'int[]') {
        parseLines.push(
          `        String __l${idx} = ${lineVar}.trim();`,
          `        int[] ${argVar} = __l${idx}.isEmpty() ? new int[0] : Arrays.stream(__l${idx}.split("\\\\s+")).mapToInt(Integer::parseInt).toArray();`
        );
      } else if (param.type === 'string[]') {
        parseLines.push(
          `        String __l${idx} = ${lineVar}.trim();`,
          `        String[] ${argVar} = __l${idx}.isEmpty() ? new String[0] : __l${idx}.split("\\\\s+");`
        );
      } else if (param.type === 'int') {
        parseLines.push(`        int ${argVar} = Integer.parseInt(${lineVar}.trim());`);
      } else if (param.type === 'long') {
        parseLines.push(`        long ${argVar} = Long.parseLong(${lineVar}.trim());`);
      } else if (param.type === 'double') {
        parseLines.push(`        double ${argVar} = Double.parseDouble(${lineVar}.trim());`);
      } else if (param.type === 'boolean') {
        parseLines.push(`        boolean ${argVar} = Boolean.parseBoolean(${lineVar}.trim());`);
      } else {
        parseLines.push(`        String ${argVar} = ${lineVar};`);
      }
    });
  }

  const callExpr = `new Solution().${driver.methodName}(${argNames.join(', ')})`;
  const rt = driver.returnType;
  let formatLines = [];
  if (rt === 'List<Integer>' || rt === 'ArrayList<Integer>') {
    formatLines = [
      `        List<Integer> __res = ${callExpr};`,
      '        if (__res != null) {',
      '            StringBuilder __sb = new StringBuilder();',
      '            for (int __i = 0; __i < __res.size(); __i++) {',
      `                if (__i > 0) __sb.append(${delim});`,
      '                __sb.append(__res.get(__i));',
      '            }',
      '            System.out.print(__sb.toString());',
      '        }'
    ];
  } else if (rt === 'int[]') {
    formatLines = [
      `        int[] __res = ${callExpr};`,
      '        if (__res != null) {',
      '            StringBuilder __sb = new StringBuilder();',
      '            for (int __i = 0; __i < __res.length; __i++) {',
      `                if (__i > 0) __sb.append(${delim});`,
      '                __sb.append(__res[__i]);',
      '            }',
      '            System.out.print(__sb.toString());',
      '        }'
    ];
  } else if (rt === 'List<String>') {
    formatLines = [
      `        List<String> __res = ${callExpr};`,
      `        if (__res != null) System.out.print(String.join(${delim}, __res));`
    ];
  } else if (rt === 'String[]') {
    formatLines = [
      `        String[] __res = ${callExpr};`,
      `        if (__res != null) System.out.print(String.join(${delim}, __res));`
    ];
  } else if (rt === 'boolean') {
    formatLines = [
      `        boolean __res = ${callExpr};`,
      '        System.out.print(__res ? "true" : "false");'
    ];
  } else {
    formatLines = [
      `        System.out.print(String.valueOf(${callExpr}));`
    ];
  }

  return `${[...importSet].join('\n')}\nclass Main {\n    public static void main(String[] args) throws Exception {\n        String __raw = new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);\n${parseLines.join('\n')}\n${formatLines.join('\n')}\n    }\n}\n${bodyWithoutImports}\n`;
}

function buildJsDriverHelpers(driver) {
  const paramsJson = JSON.stringify(driver.params);
  const delimJson = JSON.stringify(driver.outputDelimiter ?? ' ');
  return `
function __dsaParseArgs(__raw) {
  const __params = ${paramsJson};
  if (__params.length === 1 && __params[0].type === 'string') {
    return [String(__raw).replace(/\\r?\\n$/, '')];
  }
  const __lines = String(__raw).replace(/\\r\\n/g, '\\n').split('\\n');
  return __params.map((__p, __i) => {
    const __line = __i < __lines.length ? __lines[__i] : '';
    if (__p.type === 'int[]') return __line.trim() ? __line.trim().split(/\\s+/).map(Number) : [];
    if (__p.type === 'string[]') return __line.trim() ? __line.trim().split(/\\s+/) : [];
    if (__p.type === 'int' || __p.type === 'long' || __p.type === 'double') return Number(__line.trim());
    if (__p.type === 'boolean') return __line.trim().toLowerCase() === 'true';
    return __line;
  });
}
function __dsaFormatOutput(__res) {
  if (__res === undefined || __res === null) return '';
  if (Array.isArray(__res)) return __res.join(${delimJson});
  if (typeof __res === 'boolean') return __res ? 'true' : 'false';
  return String(__res);
}
function __dsaInvoke(__args) {
  if (typeof ${driver.methodName} === 'function') return ${driver.methodName}(...__args);
  if (typeof Solution === 'function') {
    const __sol = new Solution();
    if (typeof __sol.${driver.methodName} === 'function') return __sol.${driver.methodName}(...__args);
    if (typeof Solution.${driver.methodName} === 'function') return Solution.${driver.methodName}(...__args);
  }
  throw new Error('Expected method "${driver.methodName}" not found.');
}
`;
}

function buildPythonDriverHelpers(driver) {
  const paramsJson = JSON.stringify(driver.params);
  const delimJson = JSON.stringify(driver.outputDelimiter ?? ' ');
  return `
def __dsa_parse_args(__raw):
    import json as __j
    __params = __j.loads(${JSON.stringify(paramsJson)})
    if len(__params) == 1 and __params[0]['type'] == 'string':
        return [__raw.rstrip('\\r\\n')]
    __lines = __raw.replace('\\r\\n', '\\n').split('\\n')
    __args = []
    for __i, __p in enumerate(__params):
        __line = __lines[__i] if __i < len(__lines) else ''
        __t = __p['type']
        if __t == 'int[]':
            __args.append([int(__x) for __x in __line.split()] if __line.strip() else [])
        elif __t == 'string[]':
            __args.append(__line.split() if __line.strip() else [])
        elif __t in ('int', 'long'):
            __args.append(int(__line.strip()))
        elif __t == 'double':
            __args.append(float(__line.strip()))
        elif __t == 'boolean':
            __args.append(__line.strip().lower() == 'true')
        else:
            __args.append(__line)
    return __args

def __dsa_format_output(__res):
    if __res is None:
        return ''
    if isinstance(__res, bool):
        return 'true' if __res else 'false'
    if isinstance(__res, (list, tuple)):
        return ${delimJson}.join(str(__x) for __x in __res)
    return str(__res)

def __dsa_invoke(__args):
    if 'Solution' in globals() and hasattr(Solution, '${driver.methodName}'):
        return getattr(Solution(), '${driver.methodName}')(*__args)
    if '${driver.methodName}' in globals():
        return globals()['${driver.methodName}'](*__args)
    raise NameError('Expected method "${driver.methodName}" not found.')
`;
}

function buildTypedCppWrapper(src, driver) {
  const delim = JSON.stringify(driver.outputDelimiter ?? ' ');
  const headers = [];
  if (!/<iostream>/.test(src)) headers.push('#include <iostream>');
  if (!/<sstream>/.test(src)) headers.push('#include <sstream>');
  if (!/<string>/.test(src)) headers.push('#include <string>');
  if (!/<vector>/.test(src)) headers.push('#include <vector>');

  const parseLines = [];
  const argNames = [];
  if (driver.params.length === 1 && driver.params[0].type === 'string') {
    parseLines.push(
      '    std::string __arg0 = __raw;',
      '    while (!__arg0.empty() && (__arg0.back() == \'\\n\' || __arg0.back() == \'\\r\')) __arg0.pop_back();'
    );
    argNames.push('__arg0');
  } else {
    parseLines.push(
      '    std::vector<std::string> __lines;',
      '    std::istringstream __ls(__raw);',
      '    std::string __tmpLine;',
      '    while (std::getline(__ls, __tmpLine)) {',
      '        if (!__tmpLine.empty() && __tmpLine.back() == \'\\r\') __tmpLine.pop_back();',
      '        __lines.push_back(__tmpLine);',
      '    }'
    );
    driver.params.forEach((param, idx) => {
      const argVar = `__arg${idx}`;
      const lineExpr = `(__lines.size() > ${idx} ? __lines[${idx}] : "")`;
      argNames.push(argVar);
      if (param.type === 'int[]') {
        parseLines.push(
          `    std::vector<int> ${argVar};`,
          `    { std::istringstream __as(${lineExpr}); int __v; while (__as >> __v) ${argVar}.push_back(__v); }`
        );
      } else if (param.type === 'string[]') {
        parseLines.push(
          `    std::vector<std::string> ${argVar};`,
          `    { std::istringstream __as(${lineExpr}); std::string __v; while (__as >> __v) ${argVar}.push_back(__v); }`
        );
      } else if (param.type === 'int') {
        parseLines.push(`    int ${argVar} = std::stoi(${lineExpr});`);
      } else if (param.type === 'long') {
        parseLines.push(`    long long ${argVar} = std::stoll(${lineExpr});`);
      } else if (param.type === 'double') {
        parseLines.push(`    double ${argVar} = std::stod(${lineExpr});`);
      } else if (param.type === 'boolean') {
        parseLines.push(`    bool ${argVar} = (${lineExpr} == "true");`);
      } else {
        parseLines.push(`    std::string ${argVar} = ${lineExpr};`);
      }
    });
  }

  const callExpr = `Solution().${driver.methodName}(${argNames.join(', ')})`;
  const rt = driver.returnType;
  let formatLines = [];
  if (rt === 'List<Integer>' || rt === 'ArrayList<Integer>' || rt === 'int[]') {
    formatLines = [
      `    std::vector<int> __res = ${callExpr};`,
      `    for (size_t __i = 0; __i < __res.size(); ++__i) { if (__i > 0) std::cout << ${delim}; std::cout << __res[__i]; }`
    ];
  } else if (rt === 'List<String>' || rt === 'String[]') {
    formatLines = [
      `    std::vector<std::string> __res = ${callExpr};`,
      `    for (size_t __i = 0; __i < __res.size(); ++__i) { if (__i > 0) std::cout << ${delim}; std::cout << __res[__i]; }`
    ];
  } else if (rt === 'boolean') {
    formatLines = [`    std::cout << (${callExpr} ? "true" : "false");`];
  } else {
    formatLines = [`    std::cout << ${callExpr};`];
  }

  return `${headers.join('\n')}\n${src}\nint main() {\n    std::ostringstream __ss;\n    __ss << std::cin.rdbuf();\n    std::string __raw = __ss.str();\n${parseLines.join('\n')}\n${formatLines.join('\n')}\n    return 0;\n}\n`;
}

/**
 * Wrap problem solution with remote stdin/stdout entrypoint.
 * Supports:
 *   1. Typed LeetCode/GFG-style driver signatures (when `driver` is configured and code defines `driver.methodName`)
 *   2. Backward-compatible fallback to legacy `solve(input)` wrapper when unmigrated or when user draft uses `solve`
 */
export function wrapDsaEntryPoint(code, language = 'javascript', driver = null) {
  const lang = (language || 'javascript').toLowerCase().trim();
  const src = String(code || '');
  const useTyped = hasValidDriver(driver) && codeDefinesMethod(src, driver.methodName);

  if (lang === 'javascript') {
    if (useTyped && !/fs\.readFileSync/.test(src)) {
      return `${src}\n${buildJsDriverHelpers(driver)}\nconst __dsaInput = require('fs').readFileSync(0, 'utf8');\nconst __dsaResult = __dsaInvoke(__dsaParseArgs(__dsaInput));\nprocess.stdout.write(__dsaFormatOutput(__dsaResult));\n`;
    }
    if (/\bfunction\s+solve\s*\(|\b(?:const|let|var)\s+solve\s*=/.test(src) && !/fs\.readFileSync/.test(src)) {
      return `${src}\nconst __dsaInput = require('fs').readFileSync(0, 'utf8');\nconst __dsaResult = solve(__dsaInput);\nif (__dsaResult !== undefined && __dsaResult !== null) process.stdout.write(String(__dsaResult));\n`;
    }
    return src;
  }

  if (lang === 'typescript') {
    if (/\bfunction\s+solve\s*\(|\b(?:const|let|var)\s+solve\s*=/.test(src) && !/fs\.readFileSync/.test(src)) {
      return `${src}\ndeclare const require: any;\ndeclare const process: any;\nconst __dsaInput = require('fs').readFileSync(0, 'utf8');\nconst __dsaResult = solve(__dsaInput);\nif (__dsaResult !== undefined && __dsaResult !== null) process.stdout.write(String(__dsaResult));\n`;
    }
    return src;
  }

  if (lang === 'python') {
    if (useTyped && !/__name__\s*==\s*['"]__main__['"]/.test(src)) {
      return `${src}\n${buildPythonDriverHelpers(driver)}\nif __name__ == '__main__':\n    import sys\n    __dsa_raw = sys.stdin.read()\n    __dsa_res = __dsa_invoke(__dsa_parse_args(__dsa_raw))\n    sys.stdout.write(__dsa_format_output(__dsa_res))\n`;
    }
    if (/\bdef\s+solve\s*\(/.test(src) && !/__name__\s*==\s*['"]__main__['"]/.test(src)) {
      return `${src}\nif __name__ == '__main__':\n    import sys\n    __dsa_raw = sys.stdin.read()\n    __dsa_res = solve(__dsa_raw)\n    if __dsa_res is not None:\n        sys.stdout.write(str(__dsa_res))\n`;
    }
    return src;
  }

  if (lang === 'java') {
    if (useTyped && /class\s+Solution\b/.test(src) && !/public\s+static\s+void\s+main\s*\(/.test(src)) {
      return buildTypedJavaWrapper(src, driver);
    }
    if (/class\s+Solution\b/.test(src) && !/public\s+static\s+void\s+main\s*\(/.test(src)) {
      // Hoist user imports to top; declare non-public Main first so both Main.java and prog.java (Wandbox) work.
      const importLines = [];
      const bodyWithoutImports = src
        .split(/\r?\n/)
        .filter((line) => {
          if (/^\s*import\s+/.test(line)) {
            importLines.push(line);
            return false;
          }
          return true;
        })
        .join('\n')
        .replace(/public\s+class\s+Solution/, 'class Solution');
      const importsBlock = ['import java.io.*;', 'import java.util.*;', ...importLines].join('\n');
      return `${importsBlock}\nclass Main {\n    public static void main(String[] args) throws Exception {\n        String input = new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);\n        String res = Solution.solve(input);\n        if (res != null) System.out.print(res);\n    }\n}\n${bodyWithoutImports}\n`;
    }
    return src;
  }

  if (lang === 'cpp' || lang === 'c++') {
    if (useTyped && /class\s+Solution\b/.test(src) && !/\bint\s+main\s*\(/.test(src)) {
      return buildTypedCppWrapper(src, driver);
    }
    if (/std::string\s+solve\s*\(|string\s+solve\s*\(/.test(src) && !/\bint\s+main\s*\(/.test(src)) {
      const headers = [];
      if (!/<iostream>/.test(src)) headers.push('#include <iostream>');
      if (!/<sstream>/.test(src)) headers.push('#include <sstream>');
      if (!/<string>/.test(src)) headers.push('#include <string>');
      return `${headers.join('\n')}\n${src}\nint main() {\n    std::ostringstream __ss;\n    __ss << std::cin.rdbuf();\n    std::cout << solve(__ss.str());\n    return 0;\n}\n`;
    }
    return src;
  }

  return src;
}

/**
 * Factory to retrieve the active CodeRunner provider
 */
export function getCodeRunner() {
  const preferred = String(process.env.CODE_RUNNER_PROVIDER || '').toLowerCase().trim();
  if (preferred === 'mock') {
    return new NullProvider();
  }

  const judge0 = new Judge0Provider();
  const piston = new PistonProvider();
  const codapi = new CodapiProvider();
  const wandbox = new WandboxProvider();

  if (preferred === 'codapi' && codapi.isConfigured()) {
    return codapi;
  }
  if (preferred === 'wandbox' && wandbox.isConfigured()) {
    return wandbox;
  }
  if (preferred === 'piston' && piston.isConfigured()) {
    return piston;
  }
  if (preferred === 'judge0' && judge0.isConfigured()) {
    return judge0;
  }

  if (judge0.isConfigured()) {
    return judge0;
  }
  if (piston.isConfigured()) {
    return piston;
  }
  if (codapi.isConfigured()) {
    return codapi;
  }
  if (wandbox.isConfigured()) {
    return wandbox;
  }

  return new NullProvider();
}

/**
 * Non-secret runner metadata for health/UI status displays
 */
export function getCodeRunnerInfo() {
  const runner = getCodeRunner();
  return {
    available: runner.isConfigured(),
    provider: runner.name || 'none',
    label: runner.label || 'Unconfigured'
  };
}

const BATCH_MARKER = '__INTERVIEWACE_BATCH_RESULT__:';

/**
 * Build a single-invocation batch test harness for pure functions (JS/Python)
 * supporting both typed driver signatures and legacy solve(input).
 * Expected outputs are NEVER passed into the sandbox.
 */
export function buildBatchDsaHarness(code, language = 'javascript', testInputs = [], driver = null) {
  const lang = (language || 'javascript').toLowerCase().trim();
  const src = String(code || '');
  if (!Array.isArray(testInputs) || testInputs.length === 0) return null;
  const useTyped = hasValidDriver(driver) && codeDefinesMethod(src, driver.methodName);

  if (lang === 'javascript') {
    if (useTyped && !/fs\.readFileSync/.test(src)) {
      return {
        code: `${src}\n${buildJsDriverHelpers(driver)}\n;(function(){\n  const __raw = require('fs').readFileSync(0, 'utf8');\n  const __cases = JSON.parse(__raw);\n  const __out = [];\n  for (let __i = 0; __i < __cases.length; __i++) {\n    try {\n      const __r = __dsaInvoke(__dsaParseArgs(__cases[__i]));\n      __out.push({ ok: true, output: __dsaFormatOutput(__r), err: '' });\n    } catch (__e) {\n      __out.push({ ok: false, output: '', err: __e && __e.message ? String(__e.message) : String(__e) });\n    }\n  }\n  process.stdout.write('\\n${BATCH_MARKER}' + JSON.stringify(__out) + '\\n');\n})();\n`,
        stdin: JSON.stringify(testInputs)
      };
    }
    if (!/\bfunction\s+solve\s*\(|\b(?:const|let|var)\s+solve\s*=/.test(src) || /fs\.readFileSync/.test(src)) {
      return null;
    }
    return {
      code: `${src}\n;(function(){\n  const __raw = require('fs').readFileSync(0, 'utf8');\n  const __cases = JSON.parse(__raw);\n  const __out = [];\n  for (let __i = 0; __i < __cases.length; __i++) {\n    try {\n      const __r = solve(__cases[__i]);\n      __out.push({ ok: true, output: __r === undefined || __r === null ? '' : String(__r), err: '' });\n    } catch (__e) {\n      __out.push({ ok: false, output: '', err: __e && __e.message ? String(__e.message) : String(__e) });\n    }\n  }\n  process.stdout.write('\\n${BATCH_MARKER}' + JSON.stringify(__out) + '\\n');\n})();\n`,
      stdin: JSON.stringify(testInputs)
    };
  }

  if (lang === 'python') {
    if (useTyped && !/__name__\s*==\s*['"]__main__['"]/.test(src)) {
      return {
        code: `${src}\n${buildPythonDriverHelpers(driver)}\nif __name__ == '__main__':\n    import json, sys\n    __cases = json.loads(sys.stdin.read())\n    __out = []\n    for __inp in __cases:\n        try:\n            __r = __dsa_invoke(__dsa_parse_args(__inp))\n            __out.append({'ok': True, 'output': __dsa_format_output(__r), 'err': ''})\n        except Exception as __e:\n            __out.append({'ok': False, 'output': '', 'err': str(__e)})\n    sys.stdout.write('\\n${BATCH_MARKER}' + json.dumps(__out) + '\\n')\n`,
        stdin: JSON.stringify(testInputs)
      };
    }
    if (!/\bdef\s+solve\s*\(/.test(src) || /__name__\s*==\s*['"]__main__['"]/.test(src)) {
      return null;
    }
    return {
      code: `${src}\nif __name__ == '__main__':\n    import json, sys\n    __cases = json.loads(sys.stdin.read())\n    __out = []\n    for __inp in __cases:\n        try:\n            __r = solve(__inp)\n            __out.append({'ok': True, 'output': '' if __r is None else str(__r), 'err': ''})\n        except Exception as __e:\n            __out.append({'ok': False, 'output': '', 'err': str(__e)})\n    sys.stdout.write('\\n${BATCH_MARKER}' + json.dumps(__out) + '\\n')\n`,
      stdin: JSON.stringify(testInputs)
    };
  }

  return null;
}

export function parseBatchDsaOutput(stdout) {
  const text = String(stdout || '');
  const idx = text.lastIndexOf(BATCH_MARKER);
  if (idx === -1) return null;
  const jsonLine = text.slice(idx + BATCH_MARKER.length).split(/\r?\n/)[0].trim();
  try {
    const parsed = JSON.parse(jsonLine);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * High-level execution entry point
 */
export async function runCode({ code, language = 'javascript', stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const runner = getCodeRunner();
  return await runner.execute({ code, language, stdin, timeoutMs });
}
