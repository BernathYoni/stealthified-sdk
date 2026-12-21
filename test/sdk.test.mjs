import assert from 'node:assert/strict';
import test from 'node:test';
import { StealthifiedClient, StealthifiedError } from '../index.mjs';

test('humanize parses rewritten text and live GPTZero response headers', async () => {
  let capturedUrl = '';
  let capturedHeaders = {};
  let capturedBody = {};

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return new Response('Here is a natural human rewrite.', {
      status: 200,
      headers: {
        'x-humanize-human-score': '0.998',
        'x-humanize-ai-score': '0.002',
        'x-humanize-mixed-score': '0.0',
        'x-humanize-ai-detection': 'HUMAN_ONLY',
      },
    });
  };

  const client = new StealthifiedClient({ apiKey: 'test-key', fetchImpl: mockFetch });
  const result = await client.humanize('In today\'s rapidly evolving digital landscape, clarity matters.');

  assert.equal(capturedUrl, 'https://stealthified.com/v1/humanize');
  assert.equal(capturedHeaders.Authorization, 'Bearer test-key');
  assert.equal(capturedBody.detect, true);
  assert.equal(result.text, 'Here is a natural human rewrite.');
  assert.deepEqual(result.gptzero, {
    humanScore: 0.998,
    aiScore: 0.002,
    mixedScore: 0,
    verdict: 'HUMAN_ONLY',
  });
});

test('detect returns structured GPTZero JSON report', async () => {
  const mockFetch = async () =>
    new Response(JSON.stringify({ human: 0.97, ai: 0.03, mixed: 0.0, verdict: 'HUMAN_ONLY' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });

  const client = new StealthifiedClient({ apiKey: 'test-key', fetchImpl: mockFetch });
  const report = await client.detect('A sample paragraph with more than twenty-five words for testing standalone detection.');
  assert.equal(report.verdict, 'HUMAN_ONLY');
  assert.equal(report.human, 0.97);
});

test('throws StealthifiedError on non-2xx responses', async () => {
  const mockFetch = async () => new Response('Insufficient credits', { status: 402 });
  const client = new StealthifiedClient({ apiKey: 'test-key', fetchImpl: mockFetch });

  await assert.rejects(
    () => client.humanize('Test passage'),
    (err) => err instanceof StealthifiedError && err.status === 402 && err.body === 'Insufficient credits',
  );
});
