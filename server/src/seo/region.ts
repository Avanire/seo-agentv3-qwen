/**
 * Справочник городов РФ → regionId для Yandex Cloud Search API.
 * В продакшене можно подгружать полный каталог из Yandex.
 * Для MVP — основные города-миллионники.
 */
export const REGION_CATALOG: Record<string, number> = {
  'Москва': 213,
  'Санкт-Петербург': 2,
  'Новосибирск': 88,
  'Екатеринбург': 58,
  'Казань': 90,
  'Нижний Новгород': 45,
  'Челябинск': 62,
  'Самара': 55,
  'Омск': 73,
  'Ростов-на-Дону': 46,
  'Уфа': 57,
  'Красноярск': 64,
  'Воронеж': 44,
  'Пермь': 70,
  'Волгоград': 40,
  'Краснодар': 48,
}

/**
 * Преобразует название города в regionId для Yandex Cloud Search API.
 * @throws Error если город не найден в каталоге
 */
export function resolveRegion(city: string): number {
  // Нормализуем: Capitalize Words (учитываем дефисы, как в «Санкт-Петербург»)
  const normalized = city
    .trim()
    .split(/(-)/)
    .map((part) => part === '-' ? '-' : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('')
  const regionId = REGION_CATALOG[normalized]
  if (!regionId) {
    throw new Error(`Регион не найден для города: ${city}`)
  }
  return regionId
}
