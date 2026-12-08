import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { buildOpticalGuidancePlan, DEFAULT_SHOT_REQUIREMENTS } = require('../.test-dist/services/guidanceService.js');
const { buildTelemetryCoaching } = require('../.test-dist/services/geminiService.js');
const { buildSmartTroubleshootingReply } = require('../.test-dist/services/chatService.js');
const {
  computeAiAutoGrade,
  computeAiPhotoEnhancement,
  COLOR_PRESETS,
} = require('../.test-dist/utils/colorGrading.js');
const { AI_FILTER_STRINGS } = require('../.test-dist/utils/photoFilters.js');
const { getInitials } = require('../.test-dist/utils/authSession.js');
const { buildPersonalizedSuggestions, DEFAULT_PROFILE } = require('../.test-dist/data/coachingData.js');

const SAMPLE_TELEMETRY = {
  histogram: new Array(32).fill(0.4),
  meanLuminance: 42,
  contrastScore: 68,
  sharpnessScore: 62,
  shadowClipPercent: 3.5,
  highlightClipPercent: 1.2,
  colorTempKelvin: 5400,
  keyLightDirection: 'Top-Left',
  horizonTiltDeg: 2.6,
  focalPoint: { x: 0.34, y: 0.35 },
  powerPoints: { topLeft: 100, topRight: 52, bottomLeft: 44, bottomRight: 30 },
  dominantColors: ['#15131c', '#ff72a8', '#ffb36b'],
};

test('buildOpticalGuidancePlan adapts camera angle and placement to requirements', () => {
  const heroPlan = buildOpticalGuidancePlan({
    ...DEFAULT_SHOT_REQUIREMENTS,
    mood: 'Hero / Power',
    framing: 'Full Body',
    customPrompt: 'Make subject look taller',
  });
  assert.ok(heroPlan.cameraAngle.pitchDeg < 0);
  assert.equal(heroPlan.intelligentSuggestions.length, 4);

  const macroPlan = buildOpticalGuidancePlan({
    ...DEFAULT_SHOT_REQUIREMENTS,
    subjectType: 'Macro / Product',
    framing: 'Close-Up Headshot',
  });
  assert.ok(macroPlan.cameraAngle.pitchDeg > 0);
  assert.equal(macroPlan.subjectPlacement.gazeDirection, 'right');
});

test('buildTelemetryCoaching produces dynamic scores without hardcoded constants', () => {
  const centeredTelemetry = {
    ...SAMPLE_TELEMETRY,
    focalPoint: { x: 0.5, y: 0.5 },
    powerPoints: { topLeft: 100, topRight: 95, bottomLeft: 94, bottomRight: 92 },
    horizonTiltDeg: 5.5,
  };

  const goodRes = buildTelemetryCoaching(SAMPLE_TELEMETRY, DEFAULT_PROFILE, []);
  const centeredRes = buildTelemetryCoaching(centeredTelemetry, DEFAULT_PROFILE, []);

  assert.ok(goodRes.compositionScore > centeredRes.compositionScore);
  assert.equal(goodRes.recommendations.length, 4);
  assert.equal(goodRes.source, 'telemetry');
});

test('computeAiPhotoEnhancement maps all 5 uploaded filters with straighten locked to 0', () => {
  const modes = [
    { mode: 'auto', expectedPreset: 'auto', upscale: false },
    { mode: 'heritage', expectedPreset: 'heritage', upscale: false },
    { mode: 'portrait', expectedPreset: 'portrait', upscale: false },
    { mode: 'low-light', expectedPreset: 'lowlight', upscale: false },
    { mode: 'hd-upscale', expectedPreset: 'hd2x', upscale: true },
  ];

  for (const item of modes) {
    const res = computeAiPhotoEnhancement(SAMPLE_TELEMETRY, item.mode, 'Original');
    assert.equal(res.settings.aiFilterId, item.expectedPreset);
    assert.equal(res.settings.straighten, 0);
    assert.equal(res.settings.upscale2x, item.upscale);
    assert.ok(AI_FILTER_STRINGS[item.expectedPreset].length > 0);
  }

  const autoGrade = computeAiAutoGrade(SAMPLE_TELEMETRY, '4:3');
  assert.equal(autoGrade.aspect, '4:3');
  assert.ok(COLOR_PRESETS.some((p) => p.id === 'heritage-terracotta'));
});

test('buildSmartTroubleshootingReply addresses photography and app issues with relevant routes', () => {
  const ctx = { route: '/dashboard', profile: DEFAULT_PROFILE, latestSession: null };

  const blurReply = buildSmartTroubleshootingReply('My photos look blurry', ctx);
  assert.equal(blurReply.suggestedAction?.to, '/studio');
  assert.match(blurReply.text, /Shutter Speed/i);

  const otpReply = buildSmartTroubleshootingReply('OTP code not working', ctx);
  assert.equal(otpReply.suggestedAction?.to, '/signin');

  const colorReply = buildSmartTroubleshootingReply('How to color grade?', ctx);
  assert.equal(colorReply.suggestedAction?.to, '/editor');
});

test('authSession getInitials and buildPersonalizedSuggestions handle edge cases', () => {
  assert.equal(getInitials('Aarav Sharma'), 'AS');
  assert.equal(getInitials('aaksha'), 'AA');
  assert.equal(getInitials(''), 'AA');

  const suggestions = buildPersonalizedSuggestions([], DEFAULT_PROFILE);
  assert.equal(suggestions.length, 3);
});
