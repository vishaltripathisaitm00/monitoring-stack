import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { getSpecs } from '../moduleSpecs.jsx'
import { CRUD_SPECS } from '../crudSpecs.jsx'
import { Module } from '../coi.jsx'
import { CrudModule } from '../crud.jsx'

// stub fetch so loaders/CRUD don't hit the network
beforeEach(() => {
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }))
})

describe('every read center renders without crashing', () => {
  const specs = getSpecs()
  for (const key of Object.keys(specs)) {
    it(`Module: ${key}`, () => {
      expect(() => render(<Module spec={specs[key]} onAction={() => {}} />)).not.toThrow()
    })
  }
})

describe('every operable center renders without crashing', () => {
  for (const key of Object.keys(CRUD_SPECS)) {
    it(`CrudModule: ${key}`, () => {
      expect(() => render(<CrudModule spec={CRUD_SPECS[key]} />)).not.toThrow()
    })
  }
})
