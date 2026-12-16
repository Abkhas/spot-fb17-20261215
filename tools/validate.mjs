// Runs the game's own difference validator in Node (the game code is plain ES modules).
import { validateDifferences, stamp } from '../game/src/validate.js';
const v = validateDifferences();
console.log(stamp(v));
console.log(JSON.stringify({ scenes: v.scenes, sets: v.sets, total: v.total, insideOk: v.insideOk, clickableOk: v.clickableOk, differsOk: v.differsOk, cleanOk: v.cleanOk, failures: v.failures.length }));
for (const f of v.failures.slice(0, 12)) console.log('FAIL', f);
process.exitCode = v.proved ? 0 : 1;
