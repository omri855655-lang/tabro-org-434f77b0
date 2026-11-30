import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardRead } from '../src/lib/dashboardRead.ts';

test('an unresponsive read releases the dashboard and a new request can recover', async () => {
  const parent = new AbortController();
  let first;
  await assert.rejects(dashboardRead(parent.signal, signal => {
    first = signal;
    return new Promise(() => {});
  }, 10), /interrupted/);
  assert.equal(first.aborted, true);
  assert.equal(parent.signal.aborted, false);
  assert.deepEqual(await dashboardRead(parent.signal, async () => []), []);
});

test('leaving the panel cancels its read; a cancelled panel does not start a new fetch', async () => {
  const parent = new AbortController();
  let started = 0;
  const read = dashboardRead(parent.signal, async () => {
    started++;
    return new Promise(() => {});
  });
  await Promise.resolve();
  parent.abort();
  await assert.rejects(read, /interrupted/);
  await assert.rejects(dashboardRead(parent.signal, async () => ++started), /interrupted/);
  assert.equal(started, 1);
});
