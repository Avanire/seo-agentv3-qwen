import { describe, it, expect } from 'vitest'
import { resolveRegion, REGION_CATALOG } from './region.js'

describe('resolveRegion', () => {
  it('возвращает regionId для известного города (точное совпадение)', () => {
    expect(resolveRegion('Москва')).toBe(213)
    expect(resolveRegion('Санкт-Петербург')).toBe(2)
  })

  it('возвращает regionId при нечувствительном к регистру поиске', () => {
    expect(resolveRegion('москва')).toBe(213)
    expect(resolveRegion('МОСКВА')).toBe(213)
  })

  it('бросает ошибку для неизвестного города', () => {
    expect(() => resolveRegion('НеизвестныйГород')).toThrow(
      'Регион не найден для города: НеизвестныйГород',
    )
  })

  it('каталог содержит основные города РФ', () => {
    const cities = Object.keys(REGION_CATALOG)
    expect(cities.length).toBeGreaterThan(5)
    expect(cities).toContain('Москва')
    expect(cities).toContain('Санкт-Петербург')
  })
})
