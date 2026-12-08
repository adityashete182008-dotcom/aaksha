import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PHOTO_SUGGESTIONS } = require('../.test-dist/data/photoSuggestions.js');
const { CURATED_SAMPLES } = require('../.test-dist/data/sampleSessions.js');

test('PHOTO_SUGGESTIONS has unique IDs, unique imageUrls, and valid files in public/poses', () => {
  assert.ok(PHOTO_SUGGESTIONS.length >= 21);
  const ids = new Set();
  const urls = new Set();

  for (const item of PHOTO_SUGGESTIONS) {
    assert.equal(ids.has(item.id), false, `Duplicate pose id: ${item.id}`);
    assert.equal(urls.has(item.imageUrl), false, `Duplicate imageUrl: ${item.imageUrl}`);
    ids.add(item.id);
    urls.add(item.imageUrl);

    const diskPath = path.resolve('public', item.imageUrl.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Missing pose image on disk: ${diskPath}`);
    assert.ok(item.categories.length > 0);
    assert.ok(item.cameraRecipe.length > 0);
  }
});

test('CURATED_SAMPLES have valid telemetry and image files in public/samples', () => {
  assert.ok(CURATED_SAMPLES.length >= 4);
  for (const sample of CURATED_SAMPLES) {
    const diskPath = path.resolve('public', sample.imageUrl.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Missing sample image on disk: ${diskPath}`);
    assert.equal(sample.telemetry.histogram.length, 32);
    assert.ok(sample.analysis.overallScore >= 0 && sample.analysis.overallScore <= 100);
  }
});
