import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DemoProvider } from './app/Demo'
import Shell from './app/Shell'
import Router from './app/Router'
import './styles/fonts.css'
import './styles/theme.css'
import './styles/controls.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoProvider>
      <Shell>
        <Router />
      </Shell>
    </DemoProvider>
  </StrictMode>,
)
