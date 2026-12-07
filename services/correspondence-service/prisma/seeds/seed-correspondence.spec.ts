import {
  type CorrespondenceSeedStore,
  type CorrespondenceSettingSeedItem,
  DEFAULT_LETTER_CATEGORIES,
  DEFAULT_LETTER_TEMPLATES,
  seedCorrespondence,
} from './correspondence-seed-data.js'

describe('seedCorrespondence', () => {
  it('seeds default setting, 12 categories, and 4 templates idempotently', async () => {
    const settings = new Map<string, CorrespondenceSettingSeedItem>()
    const categories: { id: string; code: string; name: string }[] = []
    const templates: {
      id: string
      categoryId: string
      name: string
    }[] = []

    const store: CorrespondenceSeedStore = {
      upsertSetting: (item) => {
        if (!settings.has(item.key)) {
          settings.set(item.key, item)
        }
        return Promise.resolve()
      },
      findActiveCategoryByCode: (code) => {
        const found = categories.find((c) => c.code === code)
        return Promise.resolve(found ? { id: found.id } : null)
      },
      createCategory: (item) => {
        categories.push({ id: item.id, code: item.code, name: item.name })
        return Promise.resolve({ id: item.id })
      },
      findActiveTemplateByCategoryAndName: (categoryId, name) => {
        const found = templates.find(
          (t) => t.categoryId === categoryId && t.name === name,
        )
        return Promise.resolve(found ? { id: found.id } : null)
      },
      createTemplate: (item) => {
        templates.push({
          id: item.id,
          categoryId: item.categoryId,
          name: item.name,
        })
        return Promise.resolve({ id: item.id })
      },
    }

    await seedCorrespondence(store)
    await seedCorrespondence(store)

    expect(settings.size).toBe(1)
    expect(categories).toHaveLength(12)
    expect(categories.map((c) => c.code)).toEqual(
      DEFAULT_LETTER_CATEGORIES.map((c) => c.code),
    )
    expect(templates).toHaveLength(4)
    expect(templates.map((t) => t.name)).toEqual(
      DEFAULT_LETTER_TEMPLATES.map((t) => t.name),
    )
  })
})
