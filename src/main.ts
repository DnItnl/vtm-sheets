import { mount } from 'svelte'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import './style.css'
import App from './App.svelte'
mount(App, { target: document.getElementById('app')! })
