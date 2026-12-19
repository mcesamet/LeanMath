import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, normalize, version } from '../lib/algorithm.ts'
import { inspect, sha } from '../lib/evidence.ts'
const p = { id: 'research', model: 1, args: [10, 5, 0.5] }
const build = { version, compiler: 'compiler', manifest: 'manifest', library: 'library' }
const source = compile(p)
const run = {
  ...build,
  project: p.id,
  input: normalize(p),
  key: sha(JSON.stringify(normalize(p))),
  hash: sha(source),
  source,
  finish: 1,
  log: "'LeanMath.Generated.certificate' depends on axioms: [propext]",
  status: 'verified',
}
function current(row, project = p, environment = build) {
  return inspect(project, [row], environment).history[0]?.current
}
test('Proof evidence follows parameters, independent of display metadata', () => {
  assert.equal(current(run), true)
  assert.equal(current(run, { ...p, notes: 'Draft', name: 'Renamed' }), true)
  assert.equal(current(run, { ...p, args: [10, 6, 0.5] }), false)
  assert.equal(current(run, { ...p, id: 'other' }), undefined)
})
test('Changed compiler, source, library or manifest invalidates evidence', () => {
  for (const k of ['version', 'compiler', 'manifest', 'library', 'source', 'hash', 'key'])
    assert.equal(current({ ...run, [k]: 'changed' }), false, k)
  assert.equal(current({ ...run, source: undefined }), false)
  assert.equal(current(run, p, {}), false)
})
test('The latest matching attempt determines the badge, even on failure', () => {
  const rows = [{ ...run, status: 'failed' }, run]
  assert.equal(inspect(p, rows, build).history.find((j) => j.current)?.status, 'failed')
})
