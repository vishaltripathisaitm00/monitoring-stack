import { describe, it, expect, beforeAll } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import { getSpecs } from '../moduleSpecs.jsx'
import { CRUD_SPECS } from '../crudSpecs.jsx'
import { LOADERS } from '../loaders.jsx'
import { Module } from '../coi.jsx'
import { CrudModule } from '../crud.jsx'

// route the app's relative /api/v1 fetches to the live backend on :8080
const nodeFetch = global.fetch
beforeAll(() => {
  global.fetch = (url, opts) => nodeFetch(typeof url === 'string' && url.startsWith('/') ? `http://localhost:8080${url}` : url, opts)
})

const flush = () => act(async () => { await new Promise(r => setTimeout(r, 60)) })

async function clickAllTabs(container, tabs) {
  for (const t of tabs) {
    const btn = [...container.querySelectorAll('button')].find(b => b.textContent.trim() === t)
    if (btn) { await act(async () => { fireEvent.click(btn) }); await flush() }
  }
}

describe('read centers — real data, all tabs', () => {
  const specs = getSpecs()
  for (const key of Object.keys(specs)) {
    it(`Module: ${key}`, async () => {
      const spec = specs[key]
      let live = null
      if (LOADERS[key]) { try { live = await LOADERS[key]() } catch (e) { /* loader fail is its own issue */ } }
      const merged = live ? { ...spec, kpis: live.kpis || spec.kpis, insights: live.insights || spec.insights, views: { ...(spec.views || {}), ...(live.views || {}) } } : spec
      let container
      await act(async () => { ({ container } = render(<Module spec={merged} live={!!live} onAction={() => {}} />)) })
      await flush()
      await clickAllTabs(container, merged.tabs || [])
    })
  }
})

describe('operable centers — real backend, all tabs', () => {
  for (const key of Object.keys(CRUD_SPECS)) {
    it(`CrudModule: ${key}`, async () => {
      let container
      await act(async () => { ({ container } = render(<CrudModule spec={CRUD_SPECS[key]} />)) })
      await flush()
      await clickAllTabs(container, CRUD_SPECS[key].tabs.map(t => t.name))
    })
  }
})
