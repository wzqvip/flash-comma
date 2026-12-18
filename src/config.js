// Images are served from comma's CDN (commadist); a manifest is the all-partitions.json of an openpilot branch.
// Pinned manifests are pinned to a commit, so they keep pointing at the same AGNOS when the branch moves on.
const pinned = (sha, path) => `https://raw.githubusercontent.com/commaai/openpilot/${sha}/${path}`
const NEW_PATH = 'openpilot/common/hardware/comma/all-partitions.json'
const OLD_PATH = 'system/hardware/tici/all-partitions.json'

const config = {
  manifests: {
    release_mici: 'https://raw.githubusercontent.com/commaai/openpilot/release-mici/openpilot/common/hardware/comma/all-partitions.json',
    release_tizi: 'https://raw.githubusercontent.com/commaai/openpilot/release-tizi/openpilot/common/hardware/comma/all-partitions.json',
    release_tici: 'https://raw.githubusercontent.com/commaai/openpilot/release-tici/system/hardware/tici/all-partitions.json',
  },
  // AGNOS versions offered per device, first is the default. Anyone can also give a branch or commit
  // (src/utils/source.js). `?manifest=<url>` overrides them all.
  versions: {
    release_mici: [
      { id: 'latest', label: 'Latest', description: 'comma release-mici, what comma ships today' },
      { id: '19.9', label: 'AGNOS 19.9', description: 'openpilot 0.11.2', manifest: pinned('6939d172e85e3b91f16d90cc8de72e8f938cc196', NEW_PATH) },
      { id: '18.4', label: 'AGNOS 18.4', description: 'sunnypilot release-mici and release-mici-staging', manifest: pinned('c87f613659fa6d6f3d25214d05bdb085e14312c0', OLD_PATH) },
      { id: '17.2', label: 'AGNOS 17.2', description: 'openpilot 0.11.0', manifest: pinned('3469d9aadbc16eb854bad3d851bd580d2b8f132e', OLD_PATH) },
      { id: '16', label: 'AGNOS 16', description: 'openpilot 0.10.3', manifest: pinned('dfd7a8c8d74b822a15738a2afedc8159990cd042', OLD_PATH) },
      { id: '15.1', label: 'AGNOS 15.1', description: 'openpilot 0.10.2, the first with comma four support', manifest: pinned('ebc11fdbc83b1400e4829444869b5e6a89f8477c', OLD_PATH) },
    ],
    comma_3: [
      { id: 'latest', label: 'Latest', description: 'comma release-tizi for a comma 3X, release-tici for a comma three' },
    ],
  },
  // oldest AGNOS that runs on each device; older ones get a warning
  minAgnos: {
    release_mici: '15.1',
  },
  loader: {
    url: 'https://raw.githubusercontent.com/commaai/flash/master/src/QDL/programmer.bin',
  },
  // flash.comma.ai's own analytics; forks hosted elsewhere don't report to comma
  analytics: typeof window !== 'undefined' && window.location.hostname === 'flash.comma.ai',
}

/**
 * Manifest URL for a device's release key ("release_mici", ...) and the chosen version id, or the
 * manifest of a branch or commit someone chose.
 * @param {string} releaseKey
 * @param {string|null} versionId
 * @param {string|null} [chosenManifest]
 * @returns {string}
 */
export function manifestUrlFor(releaseKey, versionId, chosenManifest = null) {
  const override = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('manifest') : null
  if (override) return override
  if (chosenManifest) return chosenManifest
  const version = (config.versions[releaseKey] || []).find((v) => v.id === versionId)
  return version?.manifest || config.manifests[releaseKey]
}

export default config
