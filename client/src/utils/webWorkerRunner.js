/**
 * Compatibility stub for the former same-origin Web Worker runner.
 * Untrusted interview code must run only in a separately isolated service.
 */
export async function runInWebWorker() {
  return {
    status: 'no_provider',
    stdout: '',
    stderr: 'Browser-side code execution is disabled. Configure an isolated remote runner to execute code.',
    exitCode: 1,
    durationMs: 0,
    provider: 'none'
  };
}
