import { describe, it, expect } from 'vitest'
import { getSpecs } from '../moduleSpecs.jsx'

describe('COI module specs', () => {
  it('defines all 15 business-function modules', () => {
    const specs = getSpecs()
    const keys = ['home','executive','operations','kubernetes','applications','observability',
      'security','virtualization','ai-platform','registry','automation','capacity',
      'governance','reports','administration']
    keys.forEach(k => expect(specs[k]).toBeTruthy())
  })
  it('every module has a title and Overview tab', () => {
    const specs = getSpecs()
    Object.values(specs).forEach(s => {
      expect(s.title).toBeTruthy()
      expect(s.tabs[0]).toBe('Overview')
    })
  })
})
