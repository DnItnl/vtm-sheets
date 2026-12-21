import { describe, it, expect } from 'vitest'
import {
  characterSchema,
  createCharacter,
  changeGeneration,
  limits,
  examples,
  migrate,
} from './index'

describe('V20', () => {
  it.each([
    [4, 50, 10, 9],
    [5, 40, 8, 8],
    [6, 30, 6, 7],
    [7, 20, 4, 6],
    [8, 15, 3, 5],
    [9, 14, 2, 5],
    [10, 13, 1, 5],
    [11, 12, 1, 5],
    [12, 11, 1, 5],
    [13, 10, 1, 5],
    [15, 10, 1, 5],
  ])('generation %i', (gen, pool, perTurn, trait) => {
    expect(limits(gen)).toEqual({ pool, perTurn, trait })
  })
  it('enforces limits when changing generation', () => {
    const c = createCharacter()
    changeGeneration(c.data, 4)
    c.data.blood = 47
    c.data.attributes[0] = 9
    c.data.disciplines.push({ name: 'Presence', value: 8 })
    changeGeneration(c.data, 13)
    expect(c.data.blood).toBe(10)
    expect(c.data.attributes[0]).toBe(5)
    expect(c.data.disciplines[0].value).toBe(5)
  })
  it('upgrades v1 sheets without losing the old concept or chronicle', () => {
    const current = createCharacter('Алекс')
    const { age, role, items, contacts, ...fields } = current.data
    const old = {
      ...current,
      schemaVersion: 1,
      data: { ...fields, concept: 'Сыщик', chronicle: 'Тени', notes: 'Запись' },
    }
    const upgraded = migrate(old)
    expect(upgraded).toEqual({
      ...current,
      data: { ...current.data, role: 'Сыщик', chronicle: 'Тени', notes: 'Запись' },
    })
    expect(migrate(upgraded)).toEqual(upgraded)
    expect(() => migrate({ ...old, data: { ...old.data, blood: 50 } })).toThrow()
  })
  it('migrates v2 sheets with empty items and preserves edited inventory', () => {
    const current = createCharacter()
    const { items, chronicle, contacts, ...data } = current.data
    expect(migrate({ ...current, schemaVersion: 2, data })).toEqual(current)
    current.data.items = 'Ключи\nБлокнот'
    expect(migrate(JSON.parse(JSON.stringify(current)))).toEqual(current)
  })
  it('copies a legacy chronicle paragraph once and keeps v3 notes and items intact', () => {
    const current = createCharacter()
    const { chronicle, contacts, ...data } = current.data
    data.items = 'Ключи'
    data.notes = 'Запись\n\nХроника: Тени'
    const record = migrate({ ...current, schemaVersion: 3, data })
    expect(record.data).toEqual({ ...data, contacts: '', chronicle: 'Тени' })
    record.data.chronicle = ''
    expect(migrate(record).data.chronicle).toBe('')
  })
  it('adds empty contacts to v4 and preserves edited contacts through JSON', () => {
    const current = createCharacter()
    current.data.items = 'Ключ'
    const { contacts, ...data } = current.data
    expect(migrate({ ...current, schemaVersion: 4, data })).toEqual(current)
    current.data.contacts = 'Анна\nБорис'
    expect(migrate(JSON.parse(JSON.stringify(current)))).toEqual(current)
  })
  it('round trips and rejects incompatible data', () => {
    for (const c of [...examples(), createCharacter()]) {
      expect(characterSchema.parse(JSON.parse(JSON.stringify(c)))).toEqual(c)
      for (const invalid of [
        { health: [] },
        { blood: 51 },
        { generation: 2 },
        { willpower: 0, currentWill: 3 },
        { abilities: Array(30).fill(-1) },
      ]) {
        expect(characterSchema.safeParse({ ...c, data: { ...c.data, ...invalid } }).success).toBe(
          false,
        )
      }
      expect(characterSchema.safeParse({ ...c, schemaVersion: 6 }).success).toBe(false)
    }
  })
})
