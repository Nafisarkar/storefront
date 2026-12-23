import { Plus, Trash2 } from 'lucide-react'
import { createOptionDraft, type OptionDraft } from '../lib/product-options'
import Button from './Button'
import Input from './Input'

type ProductOptionsFieldProps = {
  options: OptionDraft[]
  disabled?: boolean
  onChange: (options: OptionDraft[]) => void
}

export default function ProductOptionsField({
  options,
  disabled = false,
  onChange,
}: ProductOptionsFieldProps) {
  const addRow = () => {
    onChange([...options, createOptionDraft()])
  }

  const updateRow = (key: string, field: 'name' | 'values', value: string) => {
    onChange(
      options.map((option) => (option.key === key ? { ...option, [field]: value } : option)),
    )
  }

  const removeRow = (key: string) => {
    onChange(options.filter((option) => option.key !== key))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="block text-xs text-neutral-400">
          Options <span className="text-neutral-600">(optional)</span>
        </span>
        <span className="text-[11px] text-neutral-600">Separate values with commas</span>
      </div>

      <div className="space-y-2">
        {options.map((option) => (
          <div key={option.key} className="flex items-start gap-2">
            <Input
              type="text"
              aria-label="Option name"
              placeholder="Size"
              value={option.name}
              onChange={(e) => updateRow(option.key, 'name', e.target.value)}
              maxLength={255}
              disabled={disabled}
              className="w-36 shrink-0"
            />
            <Input
              type="text"
              aria-label="Option values"
              placeholder="S, M, L"
              value={option.values}
              onChange={(e) => updateRow(option.key, 'values', e.target.value)}
              disabled={disabled}
              className="flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              className="shrink-0 px-2 py-1.5 text-neutral-500 hover:bg-transparent hover:text-red-400"
              aria-label={`Remove option ${option.name || 'row'}`}
              disabled={disabled}
              onClick={() => removeRow(option.key)}
            >
              <Trash2 size={13} />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="ghost"
        className="mt-1 px-0 py-1 text-xs text-neutral-400 hover:bg-transparent hover:text-white"
        disabled={disabled || options.length >= 10}
        onClick={addRow}
      >
        <Plus size={13} />
        Add option
      </Button>
    </div>
  )
}
