import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setImmediate as flush } from 'node:timers/promises'
import { createUpdatePrompt } from '../desktop/update-prompt.mjs'
import { createUpdater } from '../desktop/updater.mjs'

function fixture(t, overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), 'skydive-offer-'))
  const targetPath = join(root, 'Open Skydive.app')
  const body = Buffer.from('macOS update fixture')
  const asset = {
    name: 'Open-Skydive-0.7.0-mac-arm64.dmg',
    url: 'https://github.com/Valen-Team/open-skydive/releases/download/v0.7.0/Open-Skydive-0.7.0-mac-arm64.dmg',
    sha256: createHash('sha256').update(body).digest('hex'),
  }
  const manifest = { version: '0.7.0', assets: { 'darwin-arm64-dmg': asset } }
  const calls = []
  const options = {
    currentVersion: '0.6.5', directory: join(root, 'profile'), env: {},
    isPackaged: true, platform: 'darwin', arch: 'arm64',
    installTarget: { assetKey: 'darwin-arm64-dmg', canInstallInPlace: true, targetPath, installRoot: root },
    async fetchImpl(url) {
      calls.push(url.endsWith('/latest.json') ? 'manifest' : 'download')
      return url.endsWith('/latest.json') ? Response.json(manifest) : new Response(body)
    },
    execFileSyncImpl(cmd, args) {
      calls.push(cmd)
      if (cmd === 'hdiutil' && args[0] === 'attach')
        mkdirSync(join(args[args.indexOf('-mountpoint') + 1], 'Open Skydive.app'))
      if (cmd === 'codesign') assert.match(args.join(' '), /org\.valenteam\.open-skydive.*763Q4QSXXM/)
      if (cmd === 'plutil') return '0.7.0\n'
    },
    spawnImpl() {
      calls.push('swap')
      return { unref() {} }
    },
    quit() { calls.push('quit') },
    ...overrides,
  }
  const updater = createUpdater(options)
  t.after(() => {
    updater.dispose()
    rmSync(root, { recursive: true, force: true })
  })
  return { updater, calls, options, manifest, asset }
}

test('the default packaged Mac schedule checks metadata only, then one acceptance downloads and restarts', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  let idle = false
  const { updater, calls } = fixture(t, { canRestart: () => idle })
  assert.equal(updater.status().autoCheck, true)
  updater.startSchedule()
  t.mock.timers.tick(14999)
  assert.deepEqual(calls, [])
  t.mock.timers.tick(1)
  await flush()
  assert.deepEqual(calls, ['manifest'])
  assert.equal(updater.status().automaticOffer, true)
  assert.equal(updater.status().canDownload, true)
  assert.deepEqual(await updater.apply(), { action: 'deferred' })
  assert.deepEqual(calls, ['manifest', 'manifest', 'download'])
  assert.equal(updater.status().phase, 'ready')
  t.mock.timers.tick(86400000)
  assert.equal(updater.status().phase, 'ready')
  idle = true
  assert.deepEqual(await updater.apply(), { action: 'restarting' })
  assert.deepEqual(calls.slice(3), ['hdiutil', 'ditto', 'hdiutil', 'codesign', 'plutil', 'swap', 'quit'])
})

test('an idle Mac installs the offered build with one apply call', async t => {
  const { updater, calls } = fixture(t)
  await updater.check({ notifyOnly: true })
  assert.equal((await updater.apply()).action, 'restarting')
  assert.equal(calls.filter(x => x === 'download').length, 1)
  assert.equal(calls.at(-1), 'quit')
})

test('preserve explicit opt-out, leave dev and custom feeds opt-in, suppress sandbox traffic', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const { updater, options, calls } = fixture(t)
  updater.setAutoCheck(false)
  const restored = createUpdater(options)
  assert.equal(restored.status().autoCheck, false)
  restored.startSchedule()
  const sandbox = fixture(t, { env: { SKYDIVE_TEST_SANDBOX: '1' } })
  sandbox.updater.startSchedule()
  t.mock.timers.tick(86400000)
  assert.deepEqual(calls, [])
  assert.deepEqual(sandbox.calls, [])
  restored.dispose()
  assert.equal(fixture(t, { isPackaged: false }).updater.status().autoCheck, false)
  assert.equal(fixture(t, { env: { SKYDIVE_UPDATE_URL: 'https://example.org/feed' } }).updater.status().autoCheck, false)
})

test('failed Mac relaunch restores the original and cleans up the staged app', { skip: process.platform === 'win32' }, async t => {
  let helper
  const { updater, options } = fixture(t, {
    spawnImpl(cmd, args) {
      helper = args
      return { unref() {} }
    },
  })
  const { installRoot, targetPath } = options.installTarget
  mkdirSync(targetPath)
  writeFileSync(join(targetPath, 'original'), 'old')
  writeFileSync(join(installRoot, 'open'), '#!/bin/sh\n[ -f "$1/original" ] && touch "$1/reopened"\n', { mode: 0o700 })
  await updater.check({ notifyOnly: true })
  await updater.apply()
  mkdirSync(helper[3])
  helper[1] = '999999999'
  const result = spawnSync('/bin/sh', helper, { env: { PATH: installRoot + ':/bin:/usr/bin' } })
  assert.equal(result.status, 1)
  assert.ok(existsSync(join(targetPath, 'reopened')))
  assert.ok(!existsSync(helper[3]))
  assert.ok(!existsSync(helper[0]))
})

test('a changed manifest cannot substitute a different update after consent', async t => {
  for (const field of ['version', 'sha256', 'name']) {
    const { updater, manifest, asset, calls } = fixture(t)
    await updater.check({ notifyOnly: true })
    if (field === 'version') manifest.version = '0.7.1'
    else asset[field] = field === 'name' ? 'other.dmg' : 'a'.repeat(64)
    await assert.rejects(updater.apply())
    assert.deepEqual(calls, ['manifest', 'manifest'])
  }
})

test('read-only and missing-asset offers only open a trusted release page', async t => {
  for (const missing of [true, false]) {
    const { updater, calls, manifest } = fixture(t, missing ? {} : {
      installTarget: { assetKey: 'darwin-arm64-dmg', canInstallInPlace: false },
    })
    if (missing) manifest.assets = {}
    const state = await updater.check({ notifyOnly: true })
    assert.equal(state.canDownload, false)
    assert.deepEqual(await updater.apply(), {
      action: 'openExternal', url: 'https://github.com/Valen-Team/open-skydive/releases/tag/v0.7.0',
    })
    assert.deepEqual(calls, ['manifest'])
  }
})

test('prompt waits for an idle foreground window, deduplicates Later and ignores stale consent', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let idle = false
  const state = { automaticOffer: true, offerId: 'initial', canDownload: true, latestVersion: '0.7.0' }
  const dialogs = []
  let applied = 0
  const prompt = createUpdatePrompt({
    status: () => ({ ...state }), available: () => idle, language: () => 'zh',
    async show(options) {
      dialogs.push(options)
      if (dialogs.length === 2) state.offerId = 'same-version-new-manifest'
      if (dialogs.length === 3) state.automaticOffer = false
      return { response: dialogs.length === 1 ? 1 : 0 }
    },
    async apply() { applied++ },
  })
  async function tick() {
    prompt.schedule()
    t.mock.timers.tick(5000)
    await flush()
  }
  await tick()
  assert.equal(dialogs.length, 0)
  idle = true
  await tick()
  await tick()
  assert.equal(dialogs.length, 1)
  assert.deepEqual(dialogs[0].buttons, ['更新并重启', '稍后'])
  assert.equal(dialogs[0].cancelId, 1)
  state.latestVersion = '0.7.1'
  await tick()
  assert.equal(applied, 0)
  await tick()
  assert.equal(applied, 0)
  state.automaticOffer = true
  await tick()
  assert.equal(applied, 1)
  prompt.dispose()
  state.latestVersion = '0.7.2'
  await tick()
  assert.equal(dialogs.length, 4)
})
