import { en, type Messages } from './en.ts'
import { es } from './es.ts'
import { ptBR } from './ptBR.ts'

export const languages = { en: 'English', 'pt-BR': 'Português (Brasil)', es: 'Español' }
export type Locale = keyof typeof languages
export const catalogs = { en, 'pt-BR': ptBR, es } satisfies Record<Locale, Messages>

export function localeOf(value: string | null): Locale {
  return value && Object.hasOwn(languages, value) ? value as Locale : 'en'
}

export function withFallback(messages: Partial<Messages>): Messages {
  return { ...en, ...messages }
}
