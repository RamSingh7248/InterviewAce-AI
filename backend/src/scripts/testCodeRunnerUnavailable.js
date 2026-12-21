import assert from 'node:assert/strict';
import { getCodeRunner, runCode } from '../services/codeRunner.service.js';
import { executeInterviewCode, submitCodeSolution } from '../controllers/interview.controller.js';

process.env.CODE_RUNNER_PROVIDER = 'mock';
delete process.env.JUDGE0_API_URL;
delete process.env.JUDGE0_URL;
delete process.env.JUDGE0_API_KEY;
delete process.env.JUDGE0_KEY;
delete process.env.PISTON_API_URL;
delete process.env.PISTON_API_KEY;
delete process.env.CODAPI_API_URL;
delete process.env.CODAPI_API_KEY;
delete process.env.WANDBOX_API_URL;

const runner = getCodeRunner();
assert.equal(runner.isConfigured(), false, 'Mock mode must not be treated as a real runner.');

const result = await runCode({
  code: 'console.log("this must not execute")',
  language: 'javascript',
  stdin: ''
});
assert.equal(result.status, 'no_provider');
assert.equal(result.provider, 'none');
assert.equal(result.exitCode, 1);

const callUnavailableEndpoint = async (handler) => {
  const res = {
    statusCode: null,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    }
  };
  await handler({ params: { id: 'not-used-without-a-runner' }, body: { code: 'console.log("no")' } }, res, (error) => {
    throw error;
  });
  return res;
};

for (const endpoint of [executeInterviewCode, submitCodeSolution]) {
  const response = await callUnavailableEndpoint(endpoint);
  assert.equal(response.statusCode, 503);
  assert.equal(response.data.code, 'CODE_RUNNER_UNAVAILABLE');
}

console.log('Code runner fail-closed checks: 8 passed.');
