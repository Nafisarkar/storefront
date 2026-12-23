export type OptionDraft = {
  key: string
  name: string
  values: string
}

export type ProductOptionPayload = {
  name: string
  values: string[]
}

export type ParsedOptions = { options: ProductOptionPayload[] } | { error: string }

let nextOptionKey = 0

export function createOptionDraft(name = '', values = ''): OptionDraft {
  nextOptionKey += 1
  return { key: `option-${nextOptionKey}`, name, values }
}

/** Turns form drafts (comma-separated values) into the API option shape. */
export function parseOptionDrafts(drafts: OptionDraft[]): ParsedOptions {
  const options: ProductOptionPayload[] = []

  for (const draft of drafts) {
    const name = draft.name.trim()
    const values = draft.values
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)

    if (!name && values.length === 0) continue
    if (!name) {
      return { error: 'Each option needs a name' }
    }
    if (values.length === 0) {
      return { error: `Option "${name}" needs at least one value` }
    }
    options.push({ name, values })
  }

  return { options }
}
