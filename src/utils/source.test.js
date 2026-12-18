import { describe, expect, test } from 'vitest'

import { compareAgnos, parseSource, resolveSource } from './source'

describe('parseSource', () => {
  test.each([
    ['sunnypilot/release-mici-staging', { owner: 'sunnypilot', repo: 'openpilot', ref: 'release-mici-staging' }],
    ['  release-mici ', { owner: 'commaai', repo: 'openpilot', ref: 'release-mici' }],
    ['6939d17', { owner: 'commaai', repo: 'openpilot', ref: '6939d17' }],
    ['someone/feature/qr-scan', { owner: 'someone', repo: 'openpilot', ref: 'feature/qr-scan' }],
    ['https://github.com/sunnypilot/sunnypilot/tree/staging', { owner: 'sunnypilot', repo: 'sunnypilot', ref: 'staging' }],
    ['github.com/commaai/openpilot/commit/6939d172e85e3b91f16d90cc8de72e8f938cc196',
      { owner: 'commaai', repo: 'openpilot', ref: '6939d172e85e3b91f16d90cc8de72e8f938cc196' }],
    ['https://github.com/commaai/openpilot.git', { owner: 'commaai', repo: 'openpilot', ref: 'HEAD' }],
  ])('%s', (input, expected) => {
    expect(parseSource(input)).toEqual(expected)
  })

  test.each(['', '   ', 'https://gitlab.com/a/b', 'bad owner/branch', 'a/../b'])('rejects %j', (input) => {
    expect(() => parseSource(input)).toThrow()
  })
})

test('compareAgnos', () => {
  expect(compareAgnos('15.1', '15.1')).toBe(0)
  expect(compareAgnos('16', '15.1')).toBeGreaterThan(0)
  expect(compareAgnos('14.7', '15.1')).toBeLessThan(0)
  expect(compareAgnos('20.8-sunnypilot.1', '20.8')).toBe(0)
  expect(compareAgnos('18.10', '18.4')).toBeGreaterThan(0)
})

const SHA = '9d3f6be9bf5870b5acac6ba5b55daf4fa88619fb'
const IMAGE = { name: 'boot', url: 'https://commadist.azureedge.net/agnosupdate/boot-x.img.xz', hash: 'x' }

// fake GitHub: { url: [status, body] }
function fakeFetch(routes) {
  const calls = []
  const impl = async (url) => {
    calls.push(url)
    const [status, body] = routes[url] || [404, 'Not Found']
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
      json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    }
  }
  impl.calls = calls
  return impl
}

describe('resolveSource', () => {
  const raw = (path, at = SHA) => `https://raw.githubusercontent.com/sunnypilot/openpilot/${at}/${path}`
  const api = 'https://api.github.com/repos/sunnypilot/openpilot/commits/release-mici-staging'
  const source = { owner: 'sunnypilot', repo: 'openpilot', ref: 'release-mici-staging' }

  test('pins the commit and finds the manifest at its old path', async () => {
    const fetchImpl = fakeFetch({
      [api]: [200, SHA],
      [raw('launch_env.sh')]: [200, 'if [ -z "$AGNOS_VERSION" ]; then\n  export AGNOS_VERSION="18.4"\nfi\n'],
      [raw('system/hardware/tici/all-partitions.json')]: [200, [IMAGE, { ...IMAGE, name: 'system' }]],
    })
    const found = await resolveSource(source, fetchImpl)
    expect(found).toMatchObject({ sha: SHA, agnosVersion: '18.4', imageCount: 2, hosts: ['commadist.azureedge.net'] })
    expect(found.manifestUrl).toBe(raw('system/hardware/tici/all-partitions.json'))
  })

  test('prefers the newest manifest path', async () => {
    const fetchImpl = fakeFetch({
      [api]: [200, SHA],
      [raw('launch_env.sh')]: [200, 'export AGNOS_VERSION="20.8-sunnypilot.1"'],
      [raw('openpilot/common/hardware/comma/all-partitions.json')]: [200, [{ ...IMAGE, url: 'https://huggingface.co/a/b.img.xz' }]],
      [raw('system/hardware/tici/all-partitions.json')]: [200, [IMAGE]],
    })
    const found = await resolveSource(source, fetchImpl)
    expect(found.manifestUrl).toBe(raw('openpilot/common/hardware/comma/all-partitions.json'))
    expect(found.hosts).toEqual(['huggingface.co'])
    expect(found.agnosVersion).toBe('20.8-sunnypilot.1')
  })

  test('a full commit hash skips the GitHub API', async () => {
    const fetchImpl = fakeFetch({
      [raw('launch_env.sh')]: [200, 'AGNOS_VERSION="18.4"'],
      [raw('system/hardware/tici/all-partitions.json')]: [200, [IMAGE]],
    })
    await resolveSource({ ...source, ref: SHA }, fetchImpl)
    expect(fetchImpl.calls.some((u) => u.startsWith('https://api.github.com'))).toBe(false)
  })

  test('follows the branch when the API is rate limited', async () => {
    const fetchImpl = fakeFetch({
      [api]: [403, '{"message":"API rate limit exceeded"}'],
      [raw('launch_env.sh', 'release-mici-staging')]: [200, 'AGNOS_VERSION="18.4"'],
      [raw('system/hardware/tici/all-partitions.json', 'release-mici-staging')]: [200, [IMAGE]],
    })
    const found = await resolveSource(source, fetchImpl)
    expect(found.sha).toBeNull()
    expect(found.manifestUrl).toBe(raw('system/hardware/tici/all-partitions.json', 'release-mici-staging'))
  })

  test('unknown branch', async () => {
    await expect(resolveSource({ ...source, ref: 'staging-mici' }, fakeFetch({}))).rejects.toThrow(/no branch or commit "staging-mici"/)
  })

  test('no manifest', async () => {
    const fetchImpl = fakeFetch({ [api]: [200, SHA], [raw('launch_env.sh')]: [200, 'AGNOS_VERSION="9"'] })
    await expect(resolveSource(source, fetchImpl)).rejects.toThrow(/no AGNOS manifest/)
  })

  test('not a manifest', async () => {
    const fetchImpl = fakeFetch({ [api]: [200, SHA], [raw('openpilot/common/hardware/comma/all-partitions.json')]: [200, { hello: 1 }] })
    await expect(resolveSource(source, fetchImpl)).rejects.toThrow(/isn't an AGNOS manifest/)
  })
})
