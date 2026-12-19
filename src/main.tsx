import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { requestPersistentStorage } from './lib/persistentStorage'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('В index.html нет элемента root')

void requestPersistentStorage()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
