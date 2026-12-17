// WEBILL restarted its version line at 1.0.0 (CHANGELOG.md). The one thing
// that must not happen is a copy on the inherited 1.10.x numbering deciding
// there is nothing to update to, for ever, because 1.0.0 looks older.
//
// Run: `node scripts/update-line-test.mjs`
import { compareSemver, onLegacyVersionLine, isUpdate } from '../src/utils/updateLine.js';

let passed = 0, failed = 0;
const ok = (cond, label) => { if (cond) { passed++; } else { failed++; console.log(`  FAIL ${label}`); } };

console.log('[compareSemver]');
ok(compareSemver('1.0.1', '1.0.0') === 1, 'patch up');
ok(compareSemver('1.0.0', '1.0.1') === -1, 'patch down');
ok(compareSemver('1.0.0', '1.0.0') === 0, 'same');
ok(compareSemver('1.10.0', '1.9.0') === 1, 'ten beats nine, not "1.1"');
ok(compareSemver('2.0.0', '1.99.99') === 1, 'major wins');
ok(compareSemver(undefined, '0.0.0') === 0, 'missing reads as zero');
ok(compareSemver('1.0', '1.0.0') === 0, 'a short version is not an error');

console.log('[the inherited line]');
ok(onLegacyVersionLine('1.10.89'), 'the version WEBILL forked at');
ok(onLegacyVersionLine('1.10.0'), 'the bottom of the line');
ok(!onLegacyVersionLine('1.9.99'), 'below it is not the line');
ok(!onLegacyVersionLine('1.11.0'), 'the upper bound is exclusive');
ok(!onLegacyVersionLine('1.0.0'), "WEBILL's own first release is not legacy");
ok(!onLegacyVersionLine('1.2.0'), 'nor a later WEFIK release');

console.log('[what counts as an update]');
ok(isUpdate('1.0.0', '1.10.89'), 'the old line IS offered the WEFIK release');
ok(isUpdate('1.2.0', '1.10.5'), 'any WEFIK release beats the old line');
ok(isUpdate('1.0.1', '1.0.0'), 'a normal bump is an update');
ok(!isUpdate('1.0.0', '1.0.0'), 'the same version is not an update');
ok(!isUpdate('1.0.0', '1.0.1'), 'a downgrade is never offered');
ok(!isUpdate('1.0.0', '2.0.0'), 'nor a downgrade across a major');
ok(isUpdate('1.10.89', '1.10.88'), 'the old line still compares normally to itself');
ok(!isUpdate('1.10.88', '1.10.89'), '...including refusing its own downgrades');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
