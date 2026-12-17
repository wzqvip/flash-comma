import { Suspense } from 'react'
import { expect, test } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import App from '.'
import config, { manifestUrlFor } from '../config'

test('comma four offers a choice of AGNOS version', async () => {
  render(<Suspense fallback="loading"><App /></Suspense>)
  fireEvent.click(screen.getByText('Start'))

  expect(screen.queryByText('AGNOS version')).toBeNull()
  fireEvent.click(screen.getByText('comma four'))
  expect(screen.getByText('AGNOS version')).toBeInTheDocument()
  for (const v of config.versions.release_mici) {
    expect(screen.getByText(v.label)).toBeInTheDocument()
  }

  fireEvent.click(screen.getByText('AGNOS 18.4'))
  fireEvent.click(screen.getByText('Next'))
  expect(screen.queryByText('Which device are you flashing?')).toBeNull()
})

test('manifest URL for each version', () => {
  expect(manifestUrlFor('release_mici', null)).toBe(config.manifests.release_mici)
  expect(manifestUrlFor('release_mici', 'latest')).toBe(config.manifests.release_mici)
  expect(manifestUrlFor('release_mici', '18.4')).toMatch(/sunnypilot\/[0-9a-f]{40}\/system\/hardware\/tici\/all-partitions\.json$/)
  expect(manifestUrlFor('release_tizi', '18.4')).toBe(config.manifests.release_tizi)
})
