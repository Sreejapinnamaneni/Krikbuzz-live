import test from 'node:test';
import assert from 'node:assert';
import { nextBall } from '../simulator.js';

test('wides do not count as legal balls, and seq increases', () => {
  let b;
  for (let i = 0; i < 500; i++) {
    const prev = b;
    b = nextBall(prev);
    assert.equal(b.seq, i + 1);
    const before = !prev || prev.inningsOver ? 0 : prev.legal;
    assert.equal(b.legal, before + (b.wide ? 0 : 1));
    assert.ok(b.legal <= 30 && b.wickets <= 10);
  }
});