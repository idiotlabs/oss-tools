import assert from 'node:assert/strict';
import { marked } from 'marked';
import { checkChunks } from 'streammark-check';
import { markedAdapter } from 'streammark-check/adapters';

// Simulate an app that renders each incoming chunk independently.
const chunkRenderer = {
  render: source => marked.parse(source),
  createStream() {
    let html = '';
    return {
      async push(chunk) { html += await marked.parse(chunk); },
      finish() { return html; }
    };
  }
};

const chunks = ['Read [this](https://example.org', ')'];
const result = await checkChunks(chunkRenderer, chunks);
assert.equal(result.equal, false);
console.log('Independent chunk rendering differs from batch HTML');

// A baseline that buffers source before rendering produces batch-equivalent HTML.
// Replace it with your app's stream adapter to test its real state and finish().
assert.equal((await checkChunks(markedAdapter(marked), chunks)).equal, true);
console.log('Buffered marked rendering matches batch HTML');
