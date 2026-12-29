import { useId, type ReactNode } from 'react'

interface FieldProps {
  id: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

interface Props {
  label: string
  hint?: string
  /** What is wrong. Shown instead of the hint. */
  problem?: string
  wide?: boolean
  children: (field: FieldProps) => ReactNode
}

/** A label, the field, and under it a hint or what is wrong. */
export function Field({ label, hint, problem, wide, children }: Props) {
  const id = useId()
  const note = problem || hint
  return (
    <div className={wide ? 'field field--wide' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': problem ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={problem ? 'problem' : 'hint'} role={problem ? 'alert' : undefined}>{note}</p>}
    </div>
  )
}
