import { useEffect, useState } from 'react'

export function CopyText({ text, label, done, className, onCopy }: { text: string; label: string; done: string; className: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2500)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    onCopy?.()
  }
  return (
    <button type="button" className={className} aria-live="polite" onClick={() => void copy()}>
      {copied ? done : label}
    </button>
  )
}
