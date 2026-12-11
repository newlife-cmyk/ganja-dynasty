#!/usr/bin/env node
import assert from 'node:assert/strict';
import { auditRuntimeReport } from './audit-runtime-report.mjs';

const version = '0.12.3-preview.20';
const currentSession = 'preview5-session';
const baseReport = () => ({
  product: 'GANJA DYNASTY',
  appVersion: version,
  generatedAt: '2026-12-10T23:00:00.000Z',
  runtimeErrorSummary: [{ message: 'ancienne erreur Three', count: 9812 }],
  lastRenderObjectSnapshot: {
    object: {
      type: 'Mesh', name: 'Bud',
      morphTargetInfluences: { type: 'array', length: 2, values: [0, 0] },
      morphTargetDictionary: { blink: 0, smile: 1 },
    },
  },
  records: [
    { appVersion: version, sessionId: currentSession, event: 'session.started', timestamp: '2026-12-10T22:59:00.000Z' },
    // Historical records remain in the F8 ring after a deployment and must not fail the new build.
    { appVersion: '0.12.3-preview.2', sessionId: 'old-session', event: 'window.error.hydrated_repeats', message: 'old error' },
    { appVersion: version, sessionId: currentSession, event: 'zone.committed', details: { zone: 'serre7' } },
    { appVersion: version, sessionId: currentSession, event: 'transition.committed', details: { label: 'serre7_to_zone_verte' } },
    { appVersion: version, sessionId: currentSession, event: 'geometry.morph_owner_initialized', details: { morphTargetCount: 2 } },
  ],
});

let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const equal = (actual, expected, message) => { assert.equal(actual, expected, message); assertions += 1; };

const clean = auditRuntimeReport(baseReport());
check(clean.ok, 'current build passes despite historical error summary and hydrated old-build records');
equal(clean.runtimeErrors.length, 0, 'old-build runtime errors are ignored for current-build verdict');
equal(clean.morphOwnerRepairs, 1, 'morph owner repairs are counted');
equal(clean.morphSnapshot.influenceLength, 2, 'last morph influence length is extracted');
equal(clean.morphSnapshot.dictionaryState, 'object:2', 'last morph dictionary key count is extracted');
equal(clean.transitionLabels[0], 'serre7', 'zone evidence is extracted');
check(clean.warnings.some(item => item.includes('historiques')), 'persistent historical summary is disclosed as warning');

const oldBuild = baseReport();
oldBuild.appVersion = '0.12.3-preview.2';
const oldBuildAudit = auditRuntimeReport(oldBuild);
check(!oldBuildAudit.ok, 'wrong report version fails the release gate');

const broken = baseReport();
broken.records.push({
  appVersion: version,
  sessionId: currentSession,
  event: 'window.error.repeated',
  timestamp: '2026-12-10T23:00:00.000Z',
  details: {
    filename: '/assets/vendor-three.js', line: 4072, column: 6036,
    repeatedCount: 27,
    error: { name: 'TypeError', message: "can't access property 'length', c is undefined", stack: 'renderBufferDirect' },
  },
});
const brokenAudit = auditRuntimeReport(broken);
check(!brokenAudit.ok, 'current-build runtime error fails the release gate');
equal(brokenAudit.renderBufferDirectErrors.length, 1, 'renderBufferDirect error is identified');
equal(brokenAudit.renderBufferDirectErrors[0].count, 27, 'cumulative repeat counter is not double-counted');

const quarantined = baseReport();
quarantined.records.push({ appVersion: version, event: 'geometry.quarantined', details: {} });
const quarantinedAudit = auditRuntimeReport(quarantined);
equal(quarantinedAudit.quarantinedObjects, 1, 'quarantined meshes are counted');
check(quarantinedAudit.warnings.some(item => item.includes('quarantaine')), 'quarantine is called out as a warning');

const missingSession = baseReport();
missingSession.records = missingSession.records.filter(record => record.event !== 'session.started');
check(!auditRuntimeReport(missingSession).ok, 'report without a current-build session is not accepted');

console.log(`Runtime report audit: ${assertions} assertions passed; version gate, historical filtering, runtime errors, morph diagnostics and scene integrity verified.`);
