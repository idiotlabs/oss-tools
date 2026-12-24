import test from 'node:test';
import assert from 'node:assert/strict';
import { PHRASES, classifyValue, unknownEnvironment, validateRecord, checkOutcome, compareRecords } from '../js/index.js';
import { summarizeEvent, appendEvent } from '../js/recorder.js';

test('only allowlisted categories enter an event', () => {
  const event = { type: 'input', inputType: 'insertCompositionText', data: 'private', key: 'private', isComposing: true };
  assert.deepEqual(summarizeEvent(event, 'title', 'private', 'ja', 'commit', true),
    { type: 'input', field: 'title', composing: true, state: 'other', detail: 'insertCompositionText' });
  assert.equal(summarizeEvent({ type: 'keydown', key: 'a' }, 'title', '', 'ja', 'commit', false), null);
  assert.equal(classifyValue(PHRASES.ja.target, 'ja', 'commit'), 'target');
  const events = [];
  for (let i = 0; i < 500; i++) assert.equal(appendEvent(events, {}), true);
  assert.equal(appendEvent(events, {}), false);
});

test('export is compatible with Atlas schema and rejects unexpected text', () => {
  const record = {schemaVersion: 1, language: 'ja', scenario: 'commit', source: 'recorded',
    environment: unknownEnvironment(), reviewCount: 0, events: [
      {type:'compositionstart', field:'title', composing:false, state:'empty', detail:'none'},
      {type:'compositionend', field:'title', composing:false, state:'target', detail:'none'}
    ], finalState:'target'};
  assert.equal(validateRecord(record).valid, true);
  assert.equal(checkOutcome(record).matchesExpected, true);
  assert.equal(compareRecords(record, structuredClone(record)).equal, true);
  const changed = structuredClone(record);
  changed.events[0].raw = 'private';
  assert.equal(validateRecord(changed).valid, false);
  changed.events[0].raw = undefined;
  delete changed.events[0].raw;
  changed.events[0].state = 'other';
  assert.equal(compareRecords(record, changed).equal, false);
});
