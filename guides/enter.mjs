export function createChatEnterHandler(send) {
  let composing = false;
  return {
    compositionstart() { composing = true; },
    compositionend() { composing = false; },
    keydown(event) {
      // Some browsers report the IME confirmation key with legacy keyCode 229.
      if (event.key !== 'Enter' || event.shiftKey || composing ||
          event.isComposing || event.keyCode === 229 || event.repeat) return;
      event.preventDefault();
      send();
    }
  };
}

// Synthetic test. In the browser attach these three handlers to the textarea.
let sends = 0;
const chat = createChatEnterHandler(() => sends++);
const enter = { key: 'Enter', preventDefault() {} };
chat.compositionstart();
chat.keydown({ ...enter, isComposing: true });
chat.compositionend();
if (sends !== 0) throw Error('Unexpected send during conversion');
chat.keydown(enter);
if (sends !== 1) throw Error('Expected one ordinary send');
console.log('Conversion: 0 sends. Ordinary Enter: 1 send.');

if (process.argv[2]) {
  const { readFile } = await import('node:fs/promises');
  const { validateRecord } = await import('ime-atlas');
  const record = JSON.parse(await readFile(process.argv[2], 'utf8'));
  if (!validateRecord(record).valid) throw Error('Invalid IME Atlas record');
  let confirmations = 0;
  let submitted = 0;
  const replay = createChatEnterHandler(() => submitted++);
  for (const e of record.events) {
    if (e.type === 'compositionstart') replay.compositionstart();
    if (e.type === 'compositionend') replay.compositionend();
    if (e.type === 'keydown' && e.detail === 'confirm') {
      confirmations++;
      replay.keydown({ ...enter, isComposing: e.composing });
    }
  }
  // Sanitized records omit keyCode, repeat and modifier keys.
  console.log({ confirmations, simulatedSends: submitted });
}
