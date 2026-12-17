import { mount } from 'svelte'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import './style.css'
import App from './App.svelte'
import { siteRoot } from './lib/state/locale.svelte'

// Keep the static FAQ in the archive after the editor takes over.
const target = document.getElementById('app')!
const guide = target.querySelector<HTMLDetailsElement>('#guide')!
target.replaceChildren()
mount(App, { target, props: { guide } })

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(siteRoot + 'sw.js').catch(console.error)
  })
}
