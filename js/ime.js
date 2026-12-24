import {
  PHRASES, ENVIRONMENT, EVENT_TYPES, unknownEnvironment, classifyValue,
  validateRecord, checkOutcome, compareRecords
} from './index.js';
import { summarizeEvent, appendEvent } from './recorder.js';

const $ = id => document.getElementById(id);
const fields = { title: $('title'), next: $('next') };
const composing = { title: false, next: false };
let session = null;
let result = null;
let generation = 0;
for (const name of ['os', 'browser', 'ime']) {
  for (const value of ENVIRONMENT[name]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    $(name).append(option);
  }
  $(name).value = 'unknown';
}
function updateInstructions() {
  const language = $('language').value;
  const scenario = $('scenario').value;
  $('phrase').textContent = PHRASES[language].target;
  $('phrase').lang = language;
  $('nextLabel').hidden = scenario !== 'title-change';
  $('instructions').textContent = {
    commit: 'Use your IME to compose the phrase, then confirm it.',
    cancel: 'Start composing the phrase, then cancel the composition using your IME. The title should remain empty.',
    'title-change': 'The title starts with a synthetic old title. Replace it with the phrase, confirm it, then move focus to the next field.'
  }[scenario];
}
$('language').addEventListener('change', updateInstructions);
$('scenario').addEventListener('change', updateInstructions);
updateInstructions();
function setSettingsDisabled(disabled) {
  for (const el of $('settings').querySelectorAll('input, select')) el.disabled = disabled;
}
function readEnvironment() {
  const env = unknownEnvironment();
  for (const name of ['os', 'browser', 'ime']) {
    env[name] = $(name).value;
    env[name + 'Version'] = $(name + 'Version').value.trim() || null;
  }
  return env;
}
function newRecord(environment) {
  return {
    schemaVersion: 1, language: $('language').value, scenario: $('scenario').value,
    source: 'recorded', environment, reviewCount: 0, events: [], finalState: 'empty'
  };
}
for (const [name, el] of Object.entries(fields)) {
  for (const type of EVENT_TYPES) {
    el.addEventListener(type, event => {
      if (!session) return;
      if (type === 'compositionstart') composing[name] = true;
      const summary = summarizeEvent(event, name, el.value, session.language, session.scenario, composing[name]);
      if (!appendEvent(session.events, summary)) {
        session.overflow = true;
        $('status').textContent = 'Event limit reached. Finish and start a new recording.';
      }
      if (type === 'compositionend') composing[name] = false;
    });
  }
  for (const type of ['paste', 'drop']) el.addEventListener(type, event => event.preventDefault());
}
$('start').addEventListener('click', () => {
  if (session) return;
  const candidate = newRecord(readEnvironment());
  if (!validateRecord(candidate).valid) {
    $('status').textContent = 'Use numeric versions with up to four dot-separated components.';
    return;
  }
  generation++;
  result = null;
  $('output').value = '';
  $('comparison').textContent = '';
  $('reference').value = '';
  $('download').disabled = true;
  $('reference').disabled = true;
  fields.title.value = candidate.scenario === 'title-change' ? PHRASES[candidate.language].initial : '';
  fields.next.value = '';
  composing.title = composing.next = false;
  fields.title.disabled = false;
  fields.next.disabled = candidate.scenario !== 'title-change';
  session = candidate;
  setSettingsDisabled(true);
  $('start').disabled = true;
  $('finish').disabled = false;
  $('status').textContent = 'Recording. Use the displayed phrase only.';
  fields.title.focus();
});
$('finish').addEventListener('click', () => {
  if (!session) return;
  const record = session;
  session = null;
  record.finalState = classifyValue(fields.title.value, record.language, record.scenario);
  const overflow = record.overflow;
  delete record.overflow;
  fields.title.value = fields.next.value = '';
  fields.title.disabled = fields.next.disabled = true;
  setSettingsDisabled(false);
  $('start').disabled = false;
  $('finish').disabled = true;
  const validation = validateRecord(record);
  if (overflow || !validation.valid) {
    $('status').textContent = 'Recording discarded. Start again.';
    return;
  }
  result = record;
  $('output').value = JSON.stringify(record, null, 2);
  $('download').disabled = false;
  $('reference').disabled = false;
  $('status').textContent = checkOutcome(record).matchesExpected ?
    'Recording saved locally. Expected outcome observed.' :
    'Recording saved locally. Expected outcome was not observed.';
});
$('download').addEventListener('click', () => {
  if (!result) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2) + '\n'], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ime-atlas-' + result.language + '-' + result.scenario + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('reference').addEventListener('change', async () => {
  const file = $('reference').files[0];
  const current = result;
  const token = generation;
  if (!file || !current) return;
  try {
    if (file.size > 256000) throw new Error('size');
    const reference = JSON.parse(await file.text());
    if (generation !== token || result !== current) return;
    const comparison = compareRecords(reference, current);
    $('comparison').textContent = !comparison.valid ? 'Invalid reference record.' :
      comparison.equal ? 'Sequences and final states match.' :
      'Difference: ' + JSON.stringify(comparison.difference);
  } catch {
    if (generation === token && result === current) $('comparison').textContent = 'Could not read the reference JSON.';
  }
});
