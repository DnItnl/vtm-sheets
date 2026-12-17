import Dexie, { type Table } from 'dexie'
import { migrate, examples, type CharacterRecord } from '../rules/v20'

export interface CharacterRepository {
  list(): Promise<CharacterRecord[]>
  get(id: string): Promise<CharacterRecord | undefined>
  save(record: CharacterRecord): Promise<void>
  delete(id: string): Promise<void>
  exportAll(): Promise<CharacterRecord[]>
  importAll(input: unknown): Promise<number>
}
const db = new Dexie('masquerade')
db.version(1).stores({ characters: 'id,name,edition,updatedAt' })
const characters: Table<CharacterRecord, string> = db.table('characters')
db.on('populate', async () => {
  await characters.bulkAdd(examples())
})

export const repository: CharacterRepository = {
  async list() {
    return (await characters.orderBy('updatedAt').reverse().toArray()).map(migrate)
  },
  async get(id) {
    const item = await characters.get(id)
    return item && migrate(item)
  },
  async save(record) {
    await characters.put(migrate(record))
  },
  delete: (id) => characters.delete(id),
  exportAll() {
    return this.list()
  },
  async importAll(input) {
    const records = (Array.isArray(input) ? input : [input]).map(migrate)
    await db.transaction('rw', characters, async () => {
      for (const record of records) {
        if (await characters.get(record.id)) record.id = crypto.randomUUID()
        await characters.add(record)
      }
    })
    return records.length
  },
}

export function download(payload: CharacterRecord | CharacterRecord[], filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = filename.replace(/[\\/:*?"<>|]/g, '_') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export const draftKey = 'v20:pending:'
export async function recover() {
  for (const key of Object.keys(localStorage).filter((k) => k.startsWith(draftKey))) {
    const raw = localStorage.getItem(key)
    if (raw === null) continue
    const draft = migrate(JSON.parse(raw))
    const saved = await repository.get(draft.id)
    if (!saved || saved.updatedAt < draft.updatedAt) await repository.save(draft)
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key)
  }
}
