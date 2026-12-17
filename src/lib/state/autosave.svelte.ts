import { onDestroy } from 'svelte'
import type { CharacterRecord } from '../rules/v20'
import { repository, draftKey } from '../storage'

export function autosave(character: CharacterRecord) {
  let status = $state<'saved' | 'pending' | 'failed'>('saved')
  const key = draftKey + character.id
  let previous = JSON.stringify(character)
  let timer: ReturnType<typeof setTimeout>
  let pending: CharacterRecord | undefined
  async function flush() {
    clearTimeout(timer)
    const record = pending
    if (!record) return
    try {
      await repository.save(record)
      if (pending === record) {
        if (localStorage.getItem(key) === JSON.stringify(record)) localStorage.removeItem(key)
        pending = undefined
        status = 'saved'
      }
    } catch {
      if (pending === record) status = 'failed'
    }
  }
  $effect(() => {
    const snapshot = $state.snapshot(character)
    if (JSON.stringify(snapshot) === previous) return
    snapshot.updatedAt = Math.max(Date.now(), snapshot.updatedAt + 1)
    previous = JSON.stringify(snapshot)
    character.updatedAt = snapshot.updatedAt
    pending = snapshot
    status = 'pending'
    clearTimeout(timer)
    try {
      localStorage.setItem(key, previous)
      timer = setTimeout(flush, 400)
    } catch {
      void flush()
    }
  })
  onDestroy(() => {
    void flush()
  })

  return {
    get status() {
      return status
    },
    flush,
  }
}
