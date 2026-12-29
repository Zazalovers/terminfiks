import { DIAL_CODES, dialCodeIn } from '../lib/phone'
import { Field } from './Field'

interface Props {
  label: string
  value: string
  dialCode: string
  onChange: (value: string, dialCode: string) => void
  problem?: string
  hint?: string
}

export function PhoneField({ label, value, dialCode, onChange, problem, hint }: Props) {
  return (
    <Field label={label} problem={problem} hint={hint}>
      {(field) => (
        <div className="phone">
          <select aria-label="+" value={dialCode} onChange={(e) => onChange(value, e.target.value)}>
            {DIAL_CODES.map((d) => <option key={d.code} value={d.code}>+{d.code}</option>)}
          </select>
          <input {...field} type="tel" value={value} maxLength={30} autoComplete="off" onChange={(e) => onChange(e.target.value, dialCodeIn(e.target.value) ?? dialCode)} />
        </div>
      )}
    </Field>
  )
}
