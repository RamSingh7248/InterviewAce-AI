import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import app from '../app.js';
import Question from '../models/Question.js';

const testMongoUri = process.env.TEST_MONGODB_URI;
const databaseName = testMongoUri
  ? new URL(testMongoUri).pathname.replace(/^\/+/, '').split(/[/?]/)[0]
  : '';

if (!testMongoUri || !/test/i.test(databaseName)) {
  throw new Error('Set TEST_MONGODB_URI to an isolated test database to run question protection checks.');
}

const questionText = `Answer privacy test ${Date.now()}`;
let createdQuestionId;
const server = http.createServer(app);

try {
  await mongoose.connect(testMongoUri);
  const question = await Question.create({
    questionText,
    category: 'Security Test',
    topic: 'API privacy',
    difficulty: 'Easy',
    referenceAnswer: 'private-reference-answer',
    expectedKeyPoints: ['private-key-point'],
    evaluationRubric: { scoringCriteria: ['private-rubric'] },
    stepByStepExplanation: 'private-explanation',
    practicalExample: 'private-example',
    commonMistakes: ['private-mistake'],
    suggestedFollowUps: ['private-follow-up']
  });
  createdQuestionId = question._id;

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/questions`;
  const protectedFields = [
    'referenceAnswer',
    'expectedKeyPoints',
    'evaluationRubric',
    'stepByStepExplanation',
    'practicalExample',
    'commonMistakes',
    'suggestedFollowUps'
  ];

  const detailResponse = await fetch(`${baseUrl}/${createdQuestionId}?includeAnswers=true`);
  const detailPayload = await detailResponse.json();
  assert.equal(detailResponse.status, 200);
  const detail = detailPayload.data.question;
  assert.equal(detail.questionText, questionText);
  assert.ok(protectedFields.every((field) => !(field in detail)), 'Question detail hides all answer and scoring fields.');

  const listResponse = await fetch(`${baseUrl}?category=Security%20Test&includeAnswers=true`);
  const listPayload = await listResponse.json();
  assert.equal(listResponse.status, 200);
  const listedQuestion = listPayload.data.questions.find((item) => item._id === createdQuestionId.toString());
  assert.ok(listedQuestion, 'Question list returns the temporary test record.');
  assert.ok(protectedFields.every((field) => !(field in listedQuestion)), 'Question list hides all answer and scoring fields.');

  console.log('Question answer-key protection checks: 6 passed.');
} finally {
  if (server.listening) await new Promise((resolve) => server.close(resolve));
  if (createdQuestionId && mongoose.connection.readyState === 1) {
    await Question.deleteOne({ _id: createdQuestionId });
  }
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
