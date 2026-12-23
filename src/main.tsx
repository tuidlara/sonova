import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import './styles/tokens.css'
import './styles/global.css'
import { LanguageProvider } from './i18n/LanguageProvider'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider><App /></LanguageProvider>
  </StrictMode>,
)
