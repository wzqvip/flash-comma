import { Suspense } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import App from '.'
import config, { manifestUrlFor } from '../config'

afterEach(() => vi.unstubAllGlobals())

const start = () => {
  render(<Suspense fallback="loading"><App /></Suspense>)
  fireEvent.click(screen.getByText('Start'))
}

test('comma four offers a choice of AGNOS version', async () => {
  start()
  expect(screen.queryByText('AGNOS version')).toBeNull()
  fireEvent.click(screen.getByText('comma four'))
  expect(screen.getByText('AGNOS version')).toBeInTheDocument()
  for (const v of config.versions.release_mici) {
    expect(screen.getByText(v.label)).toBeInTheDocument()
  }
  expect(screen.getByText('Branch or commit')).toBeInTheDocument()

  fireEvent.click(screen.getByText('AGNOS 18.4'))
  fireEvent.click(screen.getByText('Next'))
  expect(screen.queryByText('Which device are you flashing?')).toBeNull()
})

test('a branch is looked up before Next', async () => {
  const sha = '9d3f6be9bf5870b5acac6ba5b55daf4fa88619fb'
  const realFetch = globalThis.fetch
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (!/^https:\/\/(api\.github\.com|raw\.githubusercontent\.com\/sunnypilot)\//.test(url)) return realFetch(url, init)
    const body = url.startsWith('https://api.github.com/') ? sha
      : url.endsWith('launch_env.sh') ? 'export AGNOS_VERSION="18.4"'
        : url.endsWith('system/hardware/tici/all-partitions.json')
          ? JSON.stringify([{ name: 'boot', url: 'https://commadist.azureedge.net/agnosupdate/boot.img.xz', hash: 'x' }])
          : null
    return { ok: body !== null, status: body === null ? 404 : 200, text: async () => body, json: async () => JSON.parse(body) }
  }))

  start()
  fireEvent.click(screen.getByText('comma four'))
  fireEvent.click(screen.getByText('Branch or commit'))
  expect(screen.getByText('Next')).toBeDisabled()

  fireEvent.change(screen.getByLabelText('Branch or commit'), { target: { value: 'sunnypilot/release-mici-staging' } })
  fireEvent.click(screen.getByText('Look up'))
  expect(await screen.findByText('Needs AGNOS 18.4')).toBeInTheDocument()
  expect(screen.getByText(`sunnypilot/openpilot @ release-mici-staging (${sha.slice(0, 7)})`)).toBeInTheDocument()
  expect(screen.getByText('Next')).toBeEnabled()
})

test('comma 3/3X can flash a branch too', () => {
  start()
  fireEvent.click(screen.getByText(/comma three/))
  expect(screen.getByText('Latest')).toBeInTheDocument()
  expect(screen.getByText('Branch or commit')).toBeInTheDocument()
})

test('manifest URL for each version', () => {
  expect(manifestUrlFor('release_mici', null)).toBe(config.manifests.release_mici)
  expect(manifestUrlFor('release_mici', 'latest')).toBe(config.manifests.release_mici)
  expect(manifestUrlFor('release_mici', '18.4')).toMatch(/commaai\/openpilot\/[0-9a-f]{40}\/system\/hardware\/tici\/all-partitions\.json$/)
  expect(manifestUrlFor('release_tizi', '18.4')).toBe(config.manifests.release_tizi)
  expect(manifestUrlFor('release_tizi', 'source', 'https://example.com/m.json')).toBe('https://example.com/m.json')
})
