// Materialize complete trees for only the locked commits. Partial clones can
// otherwise open another network connection while checking out individual blobs.
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'

const lock = JSON.parse(readFileSync('lake-manifest.json', 'utf8'))
for (const { name, type, url, rev } of lock.packages) {
  assert.equal(type, 'git')
  assert.match(name, /^[a-zA-Z0-9_-]+$/)
  assert.match(url, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
  assert.match(rev, /^[a-f0-9]{40}$/)
  const cwd = '.lake/packages/' + name
  mkdirSync(cwd, { recursive: true })
  const git = (...args) => execFileSync('git', args, {
    cwd, timeout: 90000, stdio: ['ignore', 'pipe', 'inherit'],
    encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim()

  git('init', '-q')
  git('remote', 'add', 'origin', url)
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      console.log('Fetching', name, rev, 'attempt', attempt)
      git('-c', 'http.version=HTTP/1.1', 'fetch', '--no-tags', '--depth=1', 'origin', rev)
      break
    } catch (error) {
      if (attempt === 4) throw error
      await sleep(2000 * attempt)
    }
  }
  git('checkout', '--detach', '-q', rev)
  assert.equal(git('rev-parse', 'HEAD'), rev)
}
