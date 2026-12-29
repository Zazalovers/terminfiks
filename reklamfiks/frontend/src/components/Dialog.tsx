import { useEffect, useId, useRef, type ReactNode } from 'react'

/** Opens as soon as it is on the page. Escape and the back gesture call `onClose`. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    // Otherwise the first button has the focus, and that one can be "Delete".
    heading.current?.focus()
    return () => dialog?.close()
  }, [])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose() }}>
      <h2 id={id} ref={heading} tabIndex={-1}>{title}</h2>
      {children}
    </dialog>
  )
}
