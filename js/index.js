import { LANGUAGES, SCENARIOS, PHRASES, classifyValue, expectedValue } from './cases.js';
export { LANGUAGES, SCENARIOS, PHRASES, classifyValue, expectedValue };

export const EVENT_TYPES = Object.freeze([
  'compositionstart', 'compositionupdate', 'compositionend',
  'beforeinput', 'input', 'keydown', 'keyup', 'focus', 'blur'
]);
export const INPUT_TYPES = Object.freeze([
  'insertText', 'insertCompositionText', 'insertFromComposition',
  'deleteCompositionText', 'deleteContentBackward', 'deleteContentForward',
  'insertFromPaste', 'insertLineBreak', 'other'
]);
export const ENVIRONMENT = Object.freeze({
  os: Object.freeze(['macos', 'windows', 'linux', 'android', 'ios', 'other', 'unknown']),
  browser: Object.freeze(['chrome', 'firefox', 'safari', 'edge', 'other', 'unknown']),
  ime: Object.freeze(['korean', 'japanese', 'chinese', 'other', 'unknown'])
});
export const MAX_EVENTS = 500;
const STATES = ['empty', 'initial', 'target', 'other'];
const FIELDS = ['title', 'next'];
const VERSION = /^\d{1,4}(?:\.\d{1,4}){0,3}$/;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const onlyKeys = (obj, keys) => Object.keys(obj).length === keys.length &&
  keys.every(key => Object.hasOwn(obj, key));

export function unknownEnvironment() {
  return { os: 'unknown', osVersion: null, browser: 'unknown', browserVersion: null, ime: 'unknown', imeVersion: null };
}

// Validate the entire envelope and reject extra fields, including raw text and keys.
export function validateRecord(record) {
  const errors = [];
  const fail = message => { errors.push(message); };
  if (!isObject(record)) return { valid: false, errors: ['Record must be an object.'] };
  if (!onlyKeys(record, ['schemaVersion', 'language', 'scenario', 'source', 'environment', 'reviewCount', 'events', 'finalState'])) {
    fail('Record has missing or unexpected fields.');
  }
  if (record.schemaVersion !== 1) fail('Unsupported schema version.');
  if (!LANGUAGES.includes(record.language)) fail('Invalid language.');
  if (!SCENARIOS.includes(record.scenario)) fail('Invalid scenario.');
  if (!['synthetic', 'recorded'].includes(record.source)) fail('Invalid source.');
  if (![0, 1, 2].includes(record.reviewCount)) fail('Review count must be 0, 1, or 2.');
  if (record.source === 'synthetic' && record.reviewCount !== 0) fail('Synthetic records cannot claim review.');
  if (!STATES.includes(record.finalState)) fail('Invalid final state.');
  const env = record.environment;
  if (!isObject(env) || !onlyKeys(env, ['os', 'osVersion', 'browser', 'browserVersion', 'ime', 'imeVersion'])) {
    fail('Environment has missing or unexpected fields.');
  } else {
    for (const name of ['os', 'browser', 'ime']) {
      if (!ENVIRONMENT[name].includes(env[name])) fail('Invalid environment category.');
      const version = env[name + 'Version'];
      if (version !== null && (typeof version !== 'string' || !VERSION.test(version))) fail('Invalid environment version.');
    }
  }
  if (!Array.isArray(record.events) || record.events.length > MAX_EVENTS) {
    fail('Events must be an array of at most ' + MAX_EVENTS + ' entries.');
  } else {
    for (let i = 0; i < record.events.length; i++) {
      const e = record.events[i];
      if (!isObject(e) || !onlyKeys(e, ['type', 'field', 'composing', 'state', 'detail'])) {
        fail('Event ' + i + ' has missing or unexpected fields.');
        continue;
      }
      if (!EVENT_TYPES.includes(e.type) || !FIELDS.includes(e.field) ||
          typeof e.composing !== 'boolean' || !STATES.includes(e.state)) {
        fail('Event ' + i + ' has invalid values.');
      }
      if (e.field === 'next' && record.scenario !== 'title-change') fail('Event ' + i + ' uses an unavailable field.');
      const details = ['input', 'beforeinput'].includes(e.type) ? INPUT_TYPES :
        ['keydown', 'keyup'].includes(e.type) ? ['confirm', 'cancel'] : ['none'];
      if (!details.includes(e.detail)) fail('Event ' + i + ' has an invalid detail.');
    }
  }
  return { valid: errors.length === 0, errors };
}

export function checkOutcome(record) {
  const validation = validateRecord(record);
  if (!validation.valid) return { valid: false, errors: validation.errors };
  const titleEvents = record.events.filter(event => event.field === 'title');
  const start = titleEvents.findIndex(event => event.type === 'compositionstart');
  const end = titleEvents.findIndex((event, index) => index > start && event.type === 'compositionend');
  const titleBlur = record.events.findIndex(event => event.field === 'title' && event.type === 'blur' && event.state === 'target');
  const nextFocus = record.events.findIndex((event, index) => index > titleBlur && event.field === 'next' && event.type === 'focus');
  const checks = {
    finalState: record.finalState === expectedValue(record.scenario),
    composition: start >= 0 && end > start,
    titleMoved: record.scenario !== 'title-change' || (titleBlur >= 0 && nextFocus > titleBlur)
  };
  return { valid: true, matchesExpected: Object.values(checks).every(Boolean), checks };
}

// Exact event comparison deliberately excludes source, environment and review count.
export function compareRecords(reference, actual) {
  const a = validateRecord(reference);
  const b = validateRecord(actual);
  if (!a.valid || !b.valid) return { valid: false, referenceErrors: a.errors, actualErrors: b.errors };
  if (reference.language !== actual.language || reference.scenario !== actual.scenario) {
    return { valid: true, equal: false, difference: { kind: 'case' } };
  }
  const n = Math.max(reference.events.length, actual.events.length);
  for (let i = 0; i < n; i++) {
    const left = reference.events[i] ?? null;
    const right = actual.events[i] ?? null;
    if (!left || !right) return { valid: true, equal: false, difference: { kind: 'length', index: i } };
    for (const field of ['type', 'field', 'composing', 'state', 'detail']) {
      if (left[field] !== right[field]) return { valid: true, equal: false, difference: { kind: 'event', index: i, field } };
    }
  }
  if (reference.finalState !== actual.finalState) return { valid: true, equal: false, difference: { kind: 'finalState' } };
  return { valid: true, equal: true, difference: null };
}
