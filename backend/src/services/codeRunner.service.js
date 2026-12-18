/**
 * InterviewAce AI - Secure CodeRunner Interface
 * 
 * SECURITY STRICT RULE:
 * NEVER execute user code directly on the backend host (no eval, vm, child_process, exec, or spawn).
 * Remote execution is delegated to configured sandboxed providers (Judge0, Piston).
 * If no provider is configured, the runner reports 'no_provider'.
 */

const MAX_OUTPUT_BYTES = 10 * 1024; // 10 KB limit
const DEFAULT_TIMEOUT_MS = 5000;    // 5 seconds max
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
 * Judge0 Provider Implementation
 */
class Judge0Provider {
  constructor() {
    this.apiUrl = process.env.JUDGE0_API_URL || process.env.JUDGE0_URL || '';
    this.apiKey = process.env.JUDGE0_API_KEY || process.env.JUDGE0_KEY || '';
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

    const endpoint = `${this.apiUrl.replace(/\/+$/, '')}/submissions?base64_encoded=false&wait=true`;
    
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);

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
          status: 'error',
          stdout: '',
          stderr: truncateOutput(`Judge0 execution error (${response.status}): ${errText}`),
          exitCode: 1,
          durationMs: Date.now() - startTime,
          provider: 'judge0'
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
      const isTimeout = err.name === 'AbortError';
      return {
        status: isTimeout ? 'time_limit_exceeded' : 'error',
        stdout: '',
        stderr: isTimeout ? 'Execution timed out.' : `Judge0 connection failed: ${err.message}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'judge0'
      };
    }
  }
}

const PISTON_RUNTIMES = {
  javascript: { language: 'javascript', version: '18.15.0' },
  typescript: { language: 'typescript', version: '5.0.3' },
  python: { language: 'python', version: '3.10.0' },
  java: { language: 'java', version: '15.0.2' },
  cpp: { language: 'c++', version: '10.2.0' },
  'c++': { language: 'c++', version: '10.2.0' }
};

/**
 * Optional Piston Provider (when PISTON_API_URL is configured)
 */
class PistonProvider {
  constructor() {
    this.apiUrl = process.env.PISTON_API_URL || '';
  }

  isConfigured() {
    return Boolean(this.apiUrl && this.apiUrl.trim());
  }

  async execute({ code, language, stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const langKey = (language || 'javascript').toLowerCase().trim();
    const runtime = PISTON_RUNTIMES[langKey] || PISTON_RUNTIMES.javascript;
    const startTime = Date.now();
    const endpoint = `${this.apiUrl.replace(/\/+$/, '')}/api/v2/execute`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);

    try {
      const response = await globalThis.fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: runtime.language,
          version: runtime.version,
          files: [{ content: code }],
          stdin: stdin || '',
          run_timeout: Math.min(timeoutMs, 10000)
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text();
        return {
          status: 'error',
          stdout: '',
          stderr: truncateOutput(`Piston execution error (${response.status}): ${errText}`),
          exitCode: 1,
          durationMs: Date.now() - startTime,
          provider: 'piston'
        };
      }

      const result = await response.json();
      const compile = result.compile || {};
      const run = result.run || {};
      if (compile.code && compile.code !== 0) {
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
      const isTimeout = err.name === 'AbortError';
      return {
        status: isTimeout ? 'time_limit_exceeded' : 'error',
        stdout: '',
        stderr: isTimeout ? 'Execution timed out.' : `Piston connection failed: ${err.message}`,
        exitCode: 1,
        durationMs: Date.now() - startTime,
        provider: 'piston'
      };
    }
  }
}

/**
 * Null Provider when no remote runner is configured
 */
class NullProvider {
  isConfigured() {
    return false;
  }

  async execute({ language }) {
    return {
      status: 'no_provider',
      stdout: '',
      stderr: `No isolated remote execution service (Judge0 or Piston) is configured for ${language || 'this language'}.`,
      exitCode: 1,
      durationMs: 0,
      provider: 'none'
    };
  }
}

/**
 * Wrap problem solve(...) signature with remote stdin/stdout entrypoint
 * when user code defines solve(...) without its own main/console entrypoint.
 */
export function wrapDsaEntryPoint(code, language = 'javascript') {
  const lang = (language || 'javascript').toLowerCase().trim();
  const src = String(code || '');

  if (lang === 'javascript') {
    if (/\bfunction\s+solve\s*\(|\b(?:const|let|var)\s+solve\s*=/.test(src) && !/fs\.readFileSync/.test(src)) {
      return `${src}\nconst __dsaInput = require('fs').readFileSync(0, 'utf8');\nconst __dsaResult = solve(__dsaInput);\nif (__dsaResult !== undefined && __dsaResult !== null) process.stdout.write(String(__dsaResult));\n`;
    }
    return src;
  }

  if (lang === 'python') {
    if (/\bdef\s+solve\s*\(/.test(src) && !/__name__\s*==\s*['"]__main__['"]/.test(src)) {
      return `${src}\nif __name__ == '__main__':\n    import sys\n    __dsa_raw = sys.stdin.read()\n    __dsa_res = solve(__dsa_raw)\n    if __dsa_res is not None:\n        sys.stdout.write(str(__dsa_res))\n`;
    }
    return src;
  }

  if (lang === 'java') {
    if (/class\s+Solution\b/.test(src) && !/public\s+static\s+void\s+main\s*\(/.test(src)) {
      return `import java.io.*;\nimport java.util.*;\n${src.replace(/public\s+class\s+Solution/, 'class Solution')}\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        String input = new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);\n        String res = Solution.solve(input);\n        if (res != null) System.out.print(res);\n    }\n}\n`;
    }
    return src;
  }

  if (lang === 'cpp' || lang === 'c++') {
    if (/std::string\s+solve\s*\(|string\s+solve\s*\(/.test(src) && !/\bint\s+main\s*\(/.test(src)) {
      return `#include <iostream>\n#include <sstream>\n#include <string>\n${src}\nint main() {\n    std::ostringstream __ss;\n    __ss << std::cin.rdbuf();\n    std::cout << solve(__ss.str());\n    return 0;\n}\n`;
    }
    return src;
  }

  return src;
}

/**
 * Factory to retrieve the active CodeRunner provider
 */
export function getCodeRunner() {
  if (String(process.env.CODE_RUNNER_PROVIDER || '').toLowerCase().trim() === 'mock') {
    return new NullProvider();
  }

  const preferred = String(process.env.CODE_RUNNER_PROVIDER || '').toLowerCase().trim();
  const judge0 = new Judge0Provider();
  const piston = new PistonProvider();

  if (preferred === 'piston' && piston.isConfigured()) {
    return piston;
  }
  if (judge0.isConfigured()) {
    return judge0;
  }
  if (piston.isConfigured()) {
    return piston;
  }

  return new NullProvider();
}

/**
 * High-level execution entry point
 */
export async function runCode({ code, language = 'javascript', stdin = '', timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const runner = getCodeRunner();
  return await runner.execute({ code, language, stdin, timeoutMs });
}
