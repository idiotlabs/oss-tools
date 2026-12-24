import { classifyValue } from './cases.js';
import { INPUT_TYPES, MAX_EVENTS } from './index.js';

// Extract only bounded, allowlisted metadata. Never read event.data, code or key
// for general keys. The two special key intents are discarded if unrecognized.
export function summarizeEvent(event, field, value, language, scenario, composing) {
  let detail = 'none';
  if (event.type === 'keydown' || event.type === 'keyup') {
    if (event.key === 'Enter') detail = 'confirm';
    else if (event.key === 'Escape') detail = 'cancel';
    else return null;
  } else if (event.type === 'beforeinput' || event.type === 'input') {
    detail = INPUT_TYPES.includes(event.inputType) ? event.inputType : 'other';
  } else if (!['compositionstart', 'compositionupdate', 'compositionend', 'focus', 'blur'].includes(event.type)) {
    return null;
  }
  return {
    type: event.type,
    field,
    composing: typeof event.isComposing === 'boolean' ? event.isComposing : Boolean(composing),
    state: classifyValue(value, language, scenario),
    detail
  };
}

export function appendEvent(events, event) {
  if (event === null) return true;
  if (events.length >= MAX_EVENTS) return false;
  events.push(event);
  return true;
}
