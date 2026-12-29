import { useState } from 'react'
import type { AdCopy, Brief, ChatLine } from '../ads/types'
import type { Currency } from '../lib/money'
import { useStudio } from './context'
import { fieldsOf, issuesOf, tagsIn } from './edit'
import { Field } from './Field'
import { PriceInput, Services } from './ShopForm'

interface Props {
  ad: AdCopy
  index: number
  brief: Brief
  currency: Currency
  onChange: (part: Partial<AdCopy>) => void
}

/** Only the texts this design shows, plus the text under the post. */
export function AdFields({ ad, index, brief, currency, onChange }: Props) {
  const { copy } = useStudio()
  const t = copy.pack
  const fields = fieldsOf(ad, index)
  const issues = issuesOf(ad, index, brief)

  const warnings = (field: string) =>
    [...new Set(issues.filter((issue) => issue.field === field).map((issue) => t[issue.kind](issue.text)))].map((text) => <p key={text} className="warning">{text}</p>)

  const line = (field: 'headline' | 'sub' | 'cta', max: number, hint?: string) => fields.includes(field) && (
    <div>
      <Field label={t.fields[field]} hint={hint}>
        {/* Wraps like a text area, but Enter doesn't make a new line: the design breaks the lines itself. */}
        {(input) => <textarea {...input} className="field__line" rows={1} value={ad[field]} maxLength={max} onChange={(e) => onChange({ [field]: e.target.value.replace(/\n/g, ' ') })} />}
      </Field>
      {warnings(field)}
    </div>
  )

  return (
    <div className="ad-fields">
      {line('headline', 160)}
      {line('sub', 200)}
      {fields.includes('price') && (
        <div>
          <Field label={t.fields.price}>{(input) => <PriceInput {...input} value={ad.price} currency={currency} onPrice={(price) => onChange({ price })} />}</Field>
          {warnings('price')}
        </div>
      )}
      {fields.includes('items') && (
        <div>
          <Services title={t.fields.items} lines={ad.items} currency={currency} onChange={(items) => onChange({ items })} />
          {warnings('items')}
        </div>
      )}
      {fields.includes('chat') && (
        <div>
          <Bubbles lines={ad.chat} onChange={(chat) => onChange({ chat })} />
          {warnings('chat')}
        </div>
      )}
      {line('cta', 60, index === 0 ? t.ctaHint : undefined)}
      <div>
        <Field label={t.fields.caption}>{(input) => <textarea {...input} className="field__text" value={ad.caption} maxLength={2200} onChange={(e) => onChange({ caption: e.target.value })} />}</Field>
        {warnings('caption')}
      </div>
      <Field label={t.fields.hashtags}>{(input) => <Hashtags {...input} tags={ad.hashtags} onTags={(hashtags) => onChange({ hashtags })} />}</Field>
    </div>
  )
}

/** While you type, the text stays exactly as typed. Otherwise the space before the next tag would vanish. */
function Hashtags({ tags, onTags, ...input }: { tags: string[]; onTags: (tags: string[]) => void; id: string }) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <textarea
      {...input} className="field__line" rows={1} value={typed ?? tags.join(' ')} maxLength={400} autoCapitalize="none" spellCheck={false}
      onChange={(e) => { setTyped(e.target.value); onTags(tagsIn(e.target.value)) }} onBlur={() => setTyped(null)}
    />
  )
}

function Bubbles({ lines, onChange }: { lines: ChatLine[]; onChange: (lines: ChatLine[]) => void }) {
  const { copy } = useStudio()
  const t = copy.pack
  const edit = (i: number, part: Partial<ChatLine>) => onChange(lines.map((line, j) => (j === i ? { ...line, ...part } : line)))
  return (
    <div className="lines">
      <p>{t.fields.chat}</p>
      {lines.map((line, i) => (
        <div key={i} className="lines__row lines__row--chat field">
          <select value={line.from} aria-label={t.from} onChange={(e) => edit(i, { from: e.target.value as ChatLine['from'] })}>
            <option value="customer">{t.customer}</option>
            <option value="shop">{t.shop}</option>
          </select>
          <textarea className="field__line" rows={1} value={line.text} aria-label={t.fields.chat} maxLength={160} onChange={(e) => edit(i, { text: e.target.value.replace(/\n/g, ' ') })} />
          <button type="button" className="cross" aria-label={`${copy.form.removeRow}: ${line.text}`} onClick={() => onChange(lines.filter((_, j) => j !== i))} />
        </div>
      ))}
      {lines.length < 5 && <button type="button" className="plain" onClick={() => onChange([...lines, { from: lines.at(-1)?.from === 'customer' ? 'shop' : 'customer', text: '' }])}>{t.addBubble}</button>}
    </div>
  )
}
