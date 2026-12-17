// Images are served from comma's CDN (commadist); a manifest is the all-partitions.json of an openpilot branch.
// Pinned manifests are pinned to a commit, so they keep pointing at the same AGNOS when the branch moves on.
const SUNNYPILOT_RELEASE_MICI_AGNOS_18_4 = '802cfde316258e978fd5de3c954e7b82574a2bf2'

const config = {
  manifests: {
    release_mici: 'https://raw.githubusercontent.com/commaai/openpilot/release-mici/openpilot/common/hardware/comma/all-partitions.json',
    release_tizi: 'https://raw.githubusercontent.com/commaai/openpilot/release-tizi/openpilot/common/hardware/comma/all-partitions.json',
    release_tici: 'https://raw.githubusercontent.com/commaai/openpilot/release-tici/system/hardware/tici/all-partitions.json',
  },
  // AGNOS versions offered per device, first is the default. `?manifest=<url>` overrides them all.
  versions: {
    release_mici: [
      {
        id: 'latest',
        label: 'Latest (comma release-mici)',
        description: 'What comma ships today. For stock openpilot.',
      },
      {
        id: '18.4',
        label: 'AGNOS 18.4',
        description: 'For branches that still need AGNOS 18.4, like sunnypilot release-mici and release-mici-staging.',
        manifest: `https://raw.githubusercontent.com/sunnypilot/sunnypilot/${SUNNYPILOT_RELEASE_MICI_AGNOS_18_4}/system/hardware/tici/all-partitions.json`,
      },
    ],
  },
  loader: {
    url: 'https://raw.githubusercontent.com/commaai/flash/master/src/QDL/programmer.bin',
  },
  // flash.comma.ai's own analytics; forks hosted elsewhere don't report to comma
  analytics: typeof window !== 'undefined' && window.location.hostname === 'flash.comma.ai',
}

/**
 * Manifest URL for a device's release key ("release_mici", ...) and the chosen version id.
 * @param {string} releaseKey
 * @param {string|null} versionId
 * @returns {string}
 */
export function manifestUrlFor(releaseKey, versionId) {
  const override = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('manifest') : null
  if (override) return override
  const version = (config.versions[releaseKey] || []).find((v) => v.id === versionId)
  return version?.manifest || config.manifests[releaseKey]
}

export default config
