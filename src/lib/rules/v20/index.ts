import { z } from 'zod'

const generationTable = [
  [50, 10],
  [40, 8],
  [30, 6],
  [20, 4],
  [15, 3],
  [14, 2],
  [13, 1],
  [12, 1],
  [11, 1],
  [10, 1],
]
export function limits(generation: number) {
  const [pool, perTurn] = generationTable[Math.max(4, Math.min(generation, 13)) - 4]
  return { pool, perTurn, trait: Math.max(5, 13 - generation) }
}
const text = z.string()
const score = (max: number, min = 0) => z.int().min(min).max(max)
const trait = z.strictObject({ name: text, value: score(9) })
const timestamp = score(8640000000000000)
const commonFields = {
  player: text,
  nature: text,
  demeanor: text,
  clan: text,
  sire: text,
  portrait: z.union([
    z.literal(''),
    z.enum(['0', '1', '2']),
    z.string().regex(/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+=*$/),
  ]),
  generation: score(15, 4),
  attributes: z.array(score(9, 1)).length(9),
  abilities: z.array(score(9)).length(30),
  disciplines: z.array(trait),
  backgrounds: z.array(trait),
  virtues: z.array(score(5)).length(3),
  conviction: z.boolean(),
  instinct: z.boolean(),
  path: text,
  humanity: score(10),
  willpower: score(10),
  currentWill: score(10),
  blood: score(50),
  health: z.array(score(3)).length(7),
  merits: text,
  flaws: text,
  rituals: text,
  weakness: text,
  notes: text,
  xp: score(999999),
  spent: score(999999),
}
const profileV2 = z.strictObject({ ...commonFields, age: text, role: text })
const profileV3 = profileV2.extend({ items: text })
const profileV4 = profileV3.extend({ chronicle: text })
export const V20Data = profileV4.extend({ contacts: text }).refine((d) => {
  const { pool, trait } = limits(d.generation)
  return (
    d.blood <= pool &&
    d.currentWill <= d.willpower &&
    d.spent <= d.xp &&
    [...d.attributes, ...d.abilities, ...d.disciplines.map((item) => item.value)].every(
      (value) => value <= trait,
    )
  )
})
const metadata = {
  id: z.uuid(),
  edition: z.literal('v20'),
  name: text,
  createdAt: timestamp,
  updatedAt: timestamp,
}
export const characterSchema = z.discriminatedUnion('edition', [
  z.strictObject({ ...metadata, schemaVersion: z.literal(5), data: V20Data }),
])
const recordV4 = z.strictObject({ ...metadata, schemaVersion: z.literal(4), data: profileV4 })
const recordV3 = z.strictObject({ ...metadata, schemaVersion: z.literal(3), data: profileV3 })
const recordV2 = z.strictObject({ ...metadata, schemaVersion: z.literal(2), data: profileV2 })
const legacyRecord = z.strictObject({
  ...metadata,
  schemaVersion: z.literal(1),
  data: z.strictObject({ ...commonFields, chronicle: text, concept: text }),
})

export function migrate(input: unknown): CharacterRecord {
  if (!input || typeof input !== 'object' || !('schemaVersion' in input))
    return characterSchema.parse(input)
  if (input.schemaVersion === 1) {
    const { data, ...record } = legacyRecord.parse(input)
    const { concept, ...fields } = data
    return characterSchema.parse({
      ...record,
      schemaVersion: 5,
      data: { ...fields, age: '', role: concept, items: '', contacts: '' },
    })
  }
  if (input.schemaVersion === 2 || input.schemaVersion === 3) {
    const record = input.schemaVersion === 2 ? recordV2.parse(input) : recordV3.parse(input)
    // The old v1 migration appended the chronicle as a separate final paragraph.
    // Copy it without deleting anything from user-authored notes.
    const chronicle = /(?:^|\r?\n\r?\n)Хроника: ([^\r\n]+)$/.exec(record.data.notes)?.[1] ?? ''
    return characterSchema.parse({
      ...record,
      schemaVersion: 5,
      data: { items: '', ...record.data, chronicle, contacts: '' },
    })
  }
  if (input.schemaVersion === 4) {
    const record = recordV4.parse(input)
    return characterSchema.parse({
      ...record,
      schemaVersion: 5,
      data: { ...record.data, contacts: '' },
    })
  }
  return characterSchema.parse(input)
}
export type CharacterRecord = z.infer<typeof characterSchema>
export type Data = z.infer<typeof V20Data>
export function createCharacter(name = ''): CharacterRecord {
  const now = Date.now()
  return {
    id: crypto.randomUUID(),
    edition: 'v20',
    schemaVersion: 5,
    name,
    createdAt: now,
    updatedAt: now,
    data: {
      player: '',
      chronicle: '',
      age: '',
      nature: '',
      demeanor: '',
      role: '',
      clan: '',
      sire: '',
      portrait: '',
      generation: 13,
      attributes: Array(9).fill(1),
      abilities: Array(30).fill(0),
      disciplines: [],
      backgrounds: [],
      virtues: [1, 1, 1],
      conviction: false,
      instinct: false,
      path: '',
      humanity: 7,
      willpower: 1,
      currentWill: 1,
      blood: 10,
      health: Array(7).fill(0),
      merits: '',
      flaws: '',
      rituals: '',
      weakness: '',
      items: '',
      contacts: '',
      notes: '',
      xp: 0,
      spent: 0,
    },
  }
}
export function changeGeneration(data: Data, generation: number) {
  const { pool, trait } = limits(generation)
  data.generation = generation
  data.blood = Math.min(pool, data.blood)
  data.attributes = data.attributes.map((n) => Math.min(trait, n))
  data.abilities = data.abilities.map((n) => Math.min(trait, n))
  for (const item of data.disciplines) item.value = Math.min(item.value, trait)
}
export function examples() {
  return [
    ['Эвелин Морроу', 'Toreador', 9, 'Presence', 'Auspex', 'Celerity'],
    ['Виктор Крейн', 'Ventrue', 10, 'Dominate', 'Fortitude', 'Presence'],
    ['Селена Вольф', 'Gangrel', 11, 'Protean', 'Animalism', 'Fortitude'],
  ].map(([name, clan, generation, ...disciplines], i) => {
    const hero = createCharacter(String(name))
    Object.assign(hero.data, {
      clan,
      generation,
      portrait: String(i),
      attributes: [
        [2, 3, 2, 4, 3, 3, 2, 2, 3],
        [3, 2, 3, 3, 4, 2, 2, 3, 2],
        [3, 4, 3, 2, 2, 3, 3, 2, 2],
      ][i],
      abilities: Array.from({ length: 30 }, (_, j) => (i + j * 3) % 4),
      disciplines: disciplines.map((name) => ({ name, value: 1 })),
      virtues: [3, 4, 3],
      willpower: 3,
      currentWill: 3,
    })
    hero.createdAt -= i
    hero.updatedAt = hero.createdAt
    return hero
  })
}
