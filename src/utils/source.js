// Find the AGNOS an openpilot branch or commit needs, and the manifest to flash it.
//
// openpilot pins its AGNOS in launch_env.sh (AGNOS_VERSION) and lists the images of that AGNOS in
// all-partitions.json, which has moved over time. Images are prebuilt, so flashing a branch's AGNOS
// only means flashing the images its manifest names: nothing is built here.

const MANIFEST_PATHS = [
  'openpilot/common/hardware/comma/all-partitions.json', // AGNOS 19.9 and later
  'openpilot/common/hardware/tici/all-partitions.json', // AGNOS 18.5 to 19.8
  'system/hardware/tici/all-partitions.json', // up to AGNOS 18.4
]

const SHA_RE = /^[0-9a-f]{7,40}$/i
const NAME_RE = /^[A-Za-z0-9_.-]+$/

/**
 * Parse what someone would type to name openpilot code, the way installer.comma.ai does:
 *   "sunnypilot/release-mici-staging"  owner/branch, repo "openpilot" (GitHub follows renames)
 *   "release-mici", "6939d17"          a branch or commit of commaai/openpilot
 *   "commaai/1a2b3c4"                  a commit of owner/openpilot
 *   "https://github.com/owner/repo[/tree/<branch>|/commit/<sha>]"
 * @param {string} input
 * @returns {{owner: string, repo: string, ref: string}}
 */
export function parseSource(input) {
  const text = (input || '').trim().replace(/\/+$/, '')
  if (!text) throw new Error('Enter a branch or commit')

  const url = text.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/]+)\/([^/]+)(?:\/(?:tree|commit|commits)\/(.+))?$/i)
  if (url) {
    const [, owner, repo, ref] = url
    return checked({ owner, repo: repo.replace(/\.git$/, ''), ref: ref || 'HEAD' })
  }
  if (/^[a-z]+:\/\//i.test(text)) throw new Error('Only github.com links are supported')

  const slash = text.indexOf('/')
  if (slash === -1) return checked({ owner: 'commaai', repo: 'openpilot', ref: text })
  return checked({ owner: text.slice(0, slash), repo: 'openpilot', ref: text.slice(slash + 1) })
}

function checked(source) {
  if (!NAME_RE.test(source.owner) || !NAME_RE.test(source.repo)) throw new Error('That doesn\'t look like a GitHub repository')
  if (!source.ref || /\s|\.\.|^\/|\/$/.test(source.ref)) throw new Error('That doesn\'t look like a branch or commit')
  return source
}

/**
 * Compare AGNOS versions like "15.1", "20.8-sunnypilot.1" by their numbers.
 * @returns {number} < 0, 0 or > 0
 */
export function compareAgnos(a, b) {
  const nums = (v) => (String(v).match(/^\d+(?:\.\d+)*/)?.[0] || '0').split('.').map(Number)
  const [x, y] = [nums(a), nums(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0)
    if (d) return d
  }
  return 0
}

/**
 * Look a source up on GitHub: the commit it points at, the AGNOS it needs and its manifest.
 * @param {{owner: string, repo: string, ref: string}} source
 * @param {typeof fetch} [fetchImpl]
 */
export async function resolveSource(source, fetchImpl = fetch) {
  const { owner, repo, ref } = source

  // pin the commit, so a branch that moves on can't change what gets flashed
  let sha = SHA_RE.test(ref) && ref.length === 40 ? ref.toLowerCase() : null
  if (!sha) {
    const res = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(ref)}`, {
      headers: { Accept: 'application/vnd.github.sha' },
    })
    if (res.status === 404 || res.status === 422) throw new Error(`${owner}/${repo} has no branch or commit "${ref}"`)
    if (res.ok) {
      const text = (await res.text()).trim()
      if (/^[0-9a-f]{40}$/.test(text)) sha = text
    }
    // rate limited (60 lookups an hour without signing in): fall back to the ref itself
  }
  const at = sha || ref
  const raw = (path) => `https://raw.githubusercontent.com/${owner}/${repo}/${at}/${path}`

  let agnosVersion = null
  const env = await fetchImpl(raw('launch_env.sh'))
  if (env.status === 404 && !sha) throw new Error(`Couldn't find ${owner}/${repo} at "${ref}"`)
  if (env.ok) agnosVersion = (await env.text()).match(/AGNOS_VERSION="([^"]+)"/)?.[1] || null

  for (const path of MANIFEST_PATHS) {
    const res = await fetchImpl(raw(path))
    if (!res.ok) continue
    let manifest
    try {
      manifest = await res.json()
    } catch {
      continue
    }
    if (!Array.isArray(manifest) || !manifest.length || !manifest.every((i) => i && i.name && i.url && i.hash)) {
      throw new Error(`${path} at ${at.slice(0, 12)} isn't an AGNOS manifest`)
    }
    const hosts = [...new Set(manifest.map((i) => new URL(i.url).hostname))]
    return { owner, repo, ref, sha, agnosVersion, manifestUrl: raw(path), imageCount: manifest.length, hosts }
  }
  throw new Error(`${owner}/${repo} at "${ref}" has no AGNOS manifest (all-partitions.json)`)
}
