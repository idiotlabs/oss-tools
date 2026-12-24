import assert from 'node:assert/strict';
import { parse } from 'csv-parse/sync';
import Papa from 'papaparse';
import { decodeCsv, loadFixtures } from 'csv-locale-lab';

// Supply the known encoding and delimiter from your import contract.
const fixtures = await loadFixtures();
for (const { id, bytes, encoding, delimiter, expected } of fixtures) {
  const text = decodeCsv(bytes, encoding);
  const csvParseRows = parse(text, { delimiter });
  const papaResult = Papa.parse(text, { delimiter, skipEmptyLines: true });
  assert.deepEqual(papaResult.errors, [], id + ': Papa Parse errors');
  assert.deepEqual(csvParseRows, expected, id + ': csv-parse');
  assert.deepEqual(papaResult.data, expected, id + ': Papa Parse');
}
console.log(`csv-parse and Papa Parse verified ${fixtures.length} CSV fixtures`);
