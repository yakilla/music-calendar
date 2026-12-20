import { useId, type ReactNode } from 'react'
import type { Instrument } from '../db/types'
import { FieldError } from './FieldError'
import { InstrumentLabel } from './InstrumentLabel'

interface ChoicesProps<T> {
  legend: string
  options: readonly { value: T; label: ReactNode }[]
  value: T | null
  onChange: (value: T) => void
  error?: string
}

/** Выбор одного варианта крупными кнопками */
export function Choices<T extends string | number>(props: ChoicesProps<T>) {
  const { legend, options, value, onChange, error } = props
  const name = useId()
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="choices">
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError text={error} />
    </fieldset>
  )
}

const INSTRUMENT_OPTIONS = (['violin', 'piano'] as const).map((value) => ({
  value,
  label: <InstrumentLabel instrument={value} />,
}))

export function InstrumentChoices(
  props: Pick<ChoicesProps<Instrument>, 'value' | 'onChange' | 'error'>,
) {
  return <Choices legend="Инструмент" options={INSTRUMENT_OPTIONS} {...props} />
}
