import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { I18nProvider, LocalizedContent } from './i18n'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider><LocalizedContent><App /></LocalizedContent></I18nProvider>
  </StrictMode>,
)
