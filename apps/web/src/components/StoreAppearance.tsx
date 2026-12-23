import { useState } from 'react'
import { Check } from 'lucide-react'
import { client, readErrorMessage } from '../lib/api'
import { getThemeStyle, isValidHexColor, STORE_THEME_PRESETS } from '../lib/theme'
import Button from './Button'
import Input from './Input'

type StoreAppearanceProps = {
  storeId: number
  storeName: string
  backgroundColor: string
  accentColor: string
  onChanged: () => Promise<void> | void
}

type ColorFieldProps = {
  id: string
  label: string
  value: string
  disabled?: boolean
  onChange: (value: string) => void
}

function ColorField({ id, label, value, disabled = false, onChange }: ColorFieldProps) {
  const valid = isValidHexColor(value)

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs text-neutral-400">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={valid ? value.trim().toLowerCase() : '#000000'}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-md border border-neutral-800 bg-neutral-950 p-1 disabled:opacity-50"
        />
        <Input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={7}
          placeholder="#0a0a0a"
          spellCheck={false}
          disabled={disabled}
          className="font-mono"
        />
      </div>
    </div>
  )
}

export default function StoreAppearance({
  storeId,
  storeName,
  backgroundColor: initialBackground,
  accentColor: initialAccent,
  onChanged,
}: StoreAppearanceProps) {
  const [backgroundColor, setBackgroundColor] = useState(initialBackground)
  const [accentColor, setAccentColor] = useState(initialAccent)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid = isValidHexColor(backgroundColor) && isValidHexColor(accentColor)

  const changeBackground = (value: string) => {
    setBackgroundColor(value)
    setSaved(false)
    setError(null)
  }

  const changeAccent = (value: string) => {
    setAccentColor(value)
    setSaved(false)
    setError(null)
  }

  const applyPreset = (preset: { backgroundColor: string; accentColor: string }) => {
    setBackgroundColor(preset.backgroundColor)
    setAccentColor(preset.accentColor)
    setSaved(false)
    setError(null)
  }

  const save = async () => {
    if (!valid) return
    setError(null)
    setSaving(true)
    try {
      const res = await client.api.store[':storeId'].theme.$put({
        param: { storeId: String(storeId) },
        json: {
          backgroundColor: backgroundColor.trim().toLowerCase(),
          accentColor: accentColor.trim().toLowerCase(),
        },
      })
      if (!res.ok) {
        setError(await readErrorMessage(res, 'Failed to save appearance'))
        return
      }
      setSaved(true)
      await onChanged()
    } catch {
      setError('Could not connect to server')
    } finally {
      setSaving(false)
    }
  }

  const normalizedBackground = backgroundColor.trim().toLowerCase()
  const normalizedAccent = accentColor.trim().toLowerCase()
  const selectedPreset = STORE_THEME_PRESETS.find(
    (preset) =>
      preset.backgroundColor === normalizedBackground && preset.accentColor === normalizedAccent,
  )

  return (
    <section className="space-y-5">
      <h2 className="text-xs uppercase tracking-wider text-neutral-500">Appearance</h2>

      <div className="space-y-5 rounded border border-neutral-800 p-4">
        <div className="space-y-2">
          <span className="block text-xs text-neutral-400">Color scheme</span>
          <div className="flex flex-wrap gap-2">
            {STORE_THEME_PRESETS.map((preset) => {
              const active = selectedPreset?.name === preset.name
              return (
                <button
                  key={preset.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-neutral-500 bg-neutral-900 text-neutral-100'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                  }`}
                >
                  <span className="flex h-4 w-4 overflow-hidden rounded-sm border border-white/10">
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: preset.backgroundColor }}
                    />
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                  </span>
                  {preset.name}
                  {active && <Check size={12} />}
                </button>
              )
            })}
          </div>
        </div>

        <div
          style={getThemeStyle(backgroundColor, accentColor)}
          className="rounded-md bg-[var(--shop-bg)] p-4 text-[var(--shop-fg)]"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[var(--shop-muted)]">
                Preview
              </p>
              <p className="mt-1 truncate text-base font-medium">{storeName}</p>
            </div>
            <span className="shrink-0 text-xs text-[var(--shop-muted)]">
              /cart <span className="font-medium text-[var(--shop-fg)]">0</span>
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-md bg-[var(--shop-accent)] px-3 py-1.5 text-xs text-[var(--shop-accent-fg)]">
              Accent
            </span>
            <span className="rounded-md bg-[var(--shop-surface)] px-3 py-1.5 text-xs text-[var(--shop-muted)]">
              Surface
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            id="store-background-color"
            label="Background"
            value={backgroundColor}
            disabled={saving}
            onChange={changeBackground}
          />
          <ColorField
            id="store-accent-color"
            label="Accent"
            value={accentColor}
            disabled={saving}
            onChange={changeAccent}
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {saved ? (
            <span className="text-xs text-emerald-400">Appearance saved</span>
          ) : (
            <span className="text-[11px] text-neutral-600">Colors apply to your public shop.</span>
          )}
          <Button
            type="button"
            variant="primary"
            disabled={saving || !valid}
            onClick={() => void save()}
          >
            {saving ? 'Saving...' : 'Save appearance'}
          </Button>
        </div>
      </div>
    </section>
  )
}
