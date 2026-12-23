import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { localeOf } from './catalog'
import { LanguageContext, languageTools } from './useLanguage'

const key = 'sonova.language'

function readLanguage() {
  try { return localeOf(localStorage.getItem(key)) }
  catch { return 'en' }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(readLanguage)
  const value = useMemo(() => ({
    ...languageTools(locale),
    changeLanguage(code: string) {
      const next = localeOf(code)
      setLocale(next)
      try { localStorage.setItem(key, next) }
      catch { /* Keep the selection in memory when storage is blocked. */ }
    },
  }), [locale])

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.title = 'SONOVA — ' + value.t.title
  }, [locale, value])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
