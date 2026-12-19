import type { Instrument } from '../db/types'

export const INSTRUMENT_NAMES: Record<Instrument, string> = {
  violin: 'Скрипка',
  piano: 'Пианино',
}

export function InstrumentLabel({ instrument }: { instrument: Instrument }) {
  return (
    <span className={`instrument instrument-${instrument}`}>{INSTRUMENT_NAMES[instrument]}</span>
  )
}
