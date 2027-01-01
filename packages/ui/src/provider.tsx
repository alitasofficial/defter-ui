import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type { Mode } from './hooks/useDisplayMode.js'
import type { ButtonProps, ControlSize } from './components/primitives.js'
import { english } from './messages.js'

export interface DefterTheme {
  colors?: Partial<
    Record<
      | 'text'
      | 'muted'
      | 'surface'
      | 'subtle'
      | 'primary'
      | 'primaryFill'
      | 'onPrimary'
      | 'primarySoft'
      | 'success'
      | 'successSoft'
      | 'danger'
      | 'dangerSoft'
      | 'dangerBorder'
      | 'warning'
      | 'warningSoft'
      | 'neutralSoft'
      | 'purple'
      | 'purpleSoft'
      | 'border'
      | 'divider'
      | 'controlBorder'
      | 'focus'
      | 'focusRing'
      | 'hover'
      | 'highlight'
      | 'selected'
      | 'disabled'
      | 'placeholder'
      | 'inverse'
      | 'backdrop',
      string
    >
  >
  fontFamily?: string
  shadows?: Partial<
    Record<'card' | 'button' | 'field' | 'focus' | 'pressed' | 'menu' | 'dialog' | 'floating', string>
  >
  radii?: Partial<Record<'sm' | 'md' | 'pill', string>>
  /** Trusted CSS tokens, for instance --text-body and --leading-body. */
  variables?: Readonly<Record<`--${string}`, string>>
}
export interface DefterDefaults {
  Button?: Pick<ButtonProps, 'variant' | 'size'>
  Field?: { classNames?: Partial<Record<'root' | 'label' | 'hint' | 'error', string>> }
  Input?: { size?: ControlSize }
  Select?: { size?: ControlSize }
  SearchInput?: { size?: ControlSize; placeholder?: string }
  Combobox?: { size?: ControlSize; placeholder?: string }
  DecimalInput?: { decimals?: number }
  MoneyInput?: {
    currency?: string
    decimals?: number
    currencyDecimals?: Readonly<Record<string, number>>
  }
  DateInput?: { placeholder?: string }
  Toast?: { duration?: number }
  Modal?: { wide?: boolean }
}

export interface DefterProviderProps {
  children: ReactNode
  className?: string
  theme?: DefterTheme
  locale?: string
  messages?: Readonly<Record<string, string>>
  density?: Mode
  defaultDensity?: Mode
  onDensityChange?: (mode: Mode) => void
  defaults?: DefterDefaults
}
type Tokens = Record<`--${string}`, string>
export interface DefterContext {
  locale: string
  density: Mode
  setDensity: (mode: Mode) => void
  defaults: DefterDefaults
  messages: Readonly<Record<string, string>>
  variables: Readonly<Tokens>
  t: (key: string, fallback: string) => string
}

const base: DefterContext = {
  locale: 'tr-TR',
  density: 'classic',
  setDensity: () => {},
  defaults: {},
  messages: {},
  variables: {},
  t: (_, fallback) => fallback,
}
const Context = createContext<DefterContext | null>(null)
export function useDefterScope() {
  return useContext(Context)
}
export function useDefter() {
  return useDefterScope() ?? base
}

function themeTokens(theme?: DefterTheme) {
  const tokens: Tokens = {}
  for (const [prefix, values] of [
    ['color', theme?.colors],
    ['shadow', theme?.shadows],
    ['radius', theme?.radii],
  ] as const) {
    for (const [key, value] of Object.entries(values ?? {})) {
      if (value !== undefined)
        tokens[`--${prefix}-${key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())}`] = value
    }
  }
  if (theme?.fontFamily) tokens['--font-family'] = theme.fontFamily
  // Do not keep the default blue gradient when the primary fill has changed.
  if (theme?.colors?.primaryFill) tokens['--primary-fill'] = 'var(--color-primary-fill)'
  for (const [key, value] of Object.entries(theme?.variables ?? {})) {
    if (/^--[\w-]+$/.test(key)) tokens[key as keyof Tokens] = value
  }
  return tokens
}
function languageTag(candidate: string | undefined, parent: string) {
  if (!candidate) return parent
  try {
    return Intl.getCanonicalLocales(candidate)[0] ?? parent
  } catch {
    return parent
  }
}
function mergeDefaults(parent: DefterDefaults, local?: DefterDefaults) {
  if (!local) return parent
  const merged = { ...parent }
  for (const key of Object.keys(local) as Array<keyof DefterDefaults>) {
    merged[key] = { ...parent[key], ...local[key] }
  }
  return merged
}

export function scopeAttributes(scope: DefterContext) {
  return {
    lang: scope.locale,
    'data-defter-provider': '',
    'data-defter-density': scope.density,
    style: scope.variables as CSSProperties,
  }
}

export function DefterProvider({
  children,
  className,
  theme,
  defaults,
  messages,
  locale,
  density,
  defaultDensity,
  onDensityChange,
}: DefterProviderProps) {
  const parent = useDefter()
  const [local, setLocal] = useState(defaultDensity)
  const setDensity = useCallback(
    (next: Mode) => {
      if (density === undefined) setLocal(next)
      onDensityChange?.(next)
    },
    [density, onDensityChange],
  )
  const value = useMemo<DefterContext>(() => {
    const language = languageTag(locale, parent.locale)
    const labels = { ...parent.messages, ...messages }
    const dictionary = /^en(?:-|$)/i.test(language) ? english : undefined
    return {
      locale: language,
      density: density ?? local ?? parent.density,
      setDensity,
      defaults: mergeDefaults(parent.defaults, defaults),
      variables: { ...parent.variables, ...themeTokens(theme) },
      messages: labels,
      t: (key, fallback) =>
        Object.hasOwn(labels, key)
          ? labels[key]
          : dictionary && Object.hasOwn(dictionary, key)
            ? dictionary[key]
            : fallback,
    }
  }, [parent, locale, messages, density, local, setDensity, defaults, theme])
  return (
    <Context value={value}>
      <div
        data-defter-ui={value.density === 'wide' ? 'wide' : ''}
        {...scopeAttributes(value)}
        className={className}
      >
        {children}
      </div>
    </Context>
  )
}
