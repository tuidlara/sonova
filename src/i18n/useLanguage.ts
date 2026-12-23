import { createContext, useContext } from 'react'
import { catalogs, withFallback, type Locale } from './catalog'

export function languageTools(locale: Locale) {
  const percent = new Intl.NumberFormat(locale, { style: 'percent' })
  return { locale, t: withFallback(catalogs[locale]), percent: percent.format }
}

type Language = ReturnType<typeof languageTools> & { changeLanguage: (code: string) => void }
export const LanguageContext = createContext<Language | null>(null)

export function useLanguage() {
  const language = useContext(LanguageContext)
  if (!language) throw new Error('Missing LanguageProvider')
  return language
}
