import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react'
import type { Format, Photo } from '../ads/draw'
import { OFFLINE_LANGS, type AdCopy, type AdPack, type DesignId } from '../ads/types'
import { AdCanvas, ReelCanvas } from '../components/AdCanvas'
import { Link } from '../components/Link'
import { api, ApiError, useLoad } from '../lib/api'
import { openPhoto, PHOTO_TYPES, shrinkPhoto } from '../lib/photo'
import { navigate } from '../lib/router'
import { AdFields } from './AdFields'
import { ConfirmButton } from './ConfirmButton'
import { useStudio } from './context'
import { DesignPicker } from './DesignPicker'
import { changeDesign, lookOf, openPack, withAdWords, withWords } from './edit'
import { fileUrl } from './files'
import { makeSaver, type SaveState } from './saver'
import { SendSheet, type Prices } from './SendSheet'
import type { StudioCopy } from './studio.copy'
import { Trouble } from './Trouble'
import type { PackData } from './types'

export function PackPage({ id }: { id: number }) {
  const { copy } = useStudio()
  const { data, error, reload } = useLoad<PackData>(`/studio/packs/${id}`)
  if (!data) return error && <Trouble copy={copy} error={error} onRetry={() => void reload()} />
  return <Editor data={data} reload={reload} />
}

type AiProblem = keyof StudioCopy['ai']['problems']
const FORMATS = ['feed', 'story', 'square'] as const

function Editor({ data, reload }: { data: PackData; reload: () => Promise<void> }) {
  const { copy, ai } = useStudio()
  const t = copy.pack

  // ---------- the pack, saved by itself ----------
  const [start] = useState(() => openPack(data))
  const [{ pack, prices }, setWork] = useState(() => ({ pack: start.pack, prices: { onceCents: data.onceCents, weeklyCents: data.weeklyCents } }))
  const newest = useRef({ pack, prices })
  const [saved, setSaved] = useState<SaveState>('saved')
  const [saver] = useState(() => makeSaver((value: { design: AdPack } & Prices) => api('PUT', `/studio/packs/${data.id}`, value), setSaved))

  const change = useCallback((part: { pack?: AdPack; prices?: Prices }) => {
    newest.current = { ...newest.current, ...part }
    setWork(newest.current)
    saver.change({ design: newest.current.pack, ...newest.current.prices })
  }, [saver])
  const update = useCallback((edit: (pack: AdPack) => AdPack) => change({ pack: edit(newest.current.pack) }), [change])

  useEffect(() => {
    const save = () => void saver.flush()
    document.addEventListener('visibilitychange', save)
    return () => {
      document.removeEventListener('visibilitychange', save)
      save()
    }
  }, [saver])

  // ---------- the photo ----------
  const stored = data.files.find((file) => file.variant === 'source')
  const [photo, setPhoto] = useState<{ image: Photo; stamp: string } | null>(null)
  const [photoState, setPhotoState] = useState<'ok' | 'busy' | 'bad' | 'failed'>('ok')
  const storedSize = stored?.size
  useEffect(() => {
    if (!storedSize) return
    let here = true
    void (async () => {
      const response = await fetch(`${fileUrl(data.id, 'source', 'photo.jpg')}?${storedSize}`)
      if (!response.ok) return
      const image = await openPhoto(await response.blob())
      if (here) setPhoto({ image, stamp: String(storedSize) })
    })().catch(() => {})
    return () => {
      here = false
    }
  }, [data.id, storedSize])
  const hasPhoto = photo !== null || stored !== undefined

  const addPhoto = async (file: File | undefined) => {
    if (!file) return
    setPhotoState('busy')
    let blob: Blob
    let image: Photo
    try {
      blob = await shrinkPhoto(file)
      image = await openPhoto(blob)
    } catch {
      return setPhotoState('bad')
    }
    try {
      await api('PUT', `/studio/packs/${data.id}/files/source/photo.jpg`, blob)
    } catch {
      return setPhotoState('failed')
    }
    setPhoto({ image, stamp: String(blob.size) })
    setPhotoState('ok')
    // Somebody who adds a photo wants to see it.
    if (tab !== 'reel' && pack.ads[tab].design !== 'arch') update((now) => changeDesign(now, tab, 'photo'))
  }

  // ---------- what is on the screen ----------
  const [tab, setTab] = useState<number | 'reel'>(0)
  const [format, setFormat] = useState<Format>('feed')
  const [sending, setSending] = useState(false)
  const quiet = useDeferredValue(pack) // the small pictures may lag behind the typing
  const ad = tab === 'reel' ? null : pack.ads[tab]

  const look = lookOf(pack, pack.ads.some((a) => a.design === 'photo' || a.design === 'arch') ? (photo?.stamp ?? String(storedSize ?? '')) : '')
  const upToDate = pack.look === look

  // ---------- AI ----------
  const [writing, setWriting] = useState<AbortController | null>(null)
  const [problem, setProblem] = useState<AiProblem | null>(null)
  const [before, setBefore] = useState<AdPack | null>(null)

  const write = useCallback(async (ask: (pack: AdPack, signal: AbortSignal) => Promise<(pack: AdPack) => AdPack>, stop = new AbortController()) => {
    setWriting(stop)
    setProblem(null)
    setBefore(null)
    try {
      const edit = await ask(newest.current.pack, stop.signal)
      setBefore(newest.current.pack)
      update(edit)
    } catch (error) {
      if (!stop.signal.aborted) setProblem(problemOf(error, copy))
    } finally {
      setWriting((now) => (now === stop ? null : now))
    }
  }, [update, copy])

  const { earlier } = data
  const writeAll = useCallback(async (now: AdPack, signal: AbortSignal) => {
    const used = earlier.flat().map((old) => old.headline).filter(Boolean).slice(0, 20)
    const answer = await api<unknown>('POST', '/studio/ai/pack', { brief: now.brief, designs: now.ads.map((a) => a.design), used }, signal)
    return (pack: AdPack) => withWords(pack, answer)
  }, [earlier])

  const rewrite = (index: number, wish: string) => write(async (now, signal) => {
    const { design, ...words } = now.ads[index]
    const answer = await api<{ chat?: unknown }>('POST', '/studio/ai/rewrite', { brief: now.brief, ad: words, design, wish }, signal)
    return (pack) => ({ ...pack, source: 'ai', ads: pack.ads.map((a, i) => (i === index ? withAdWords(a, answer, answer.chat) : a)) })
  })

  // A new pack gets its own words straight away. The built-in ones are there while you wait.
  const first = useRef(write)
  useEffect(() => {
    if (!start.isNew || !ai) return
    const stop = new AbortController()
    void first.current(writeAll, stop)
    return () => stop.abort()
  }, [start, ai, writeAll])

  const pick = (design: DesignId) => tab !== 'reel' && update((now) => changeDesign(now, tab, design))
  const type = (part: Partial<AdCopy>) => update((now) => ({ ...now, ads: now.ads.map((a, i) => (i === tab ? { ...a, ...part } : a)) }))
  const { offer, price } = pack.brief
  const sentLink = data.sentAt && !data.expired ? `/p/${data.token}` : null

  return (
    <div className="editor">
      <header className="editor__head">
        <h1>{t.title(data.clientName)}</h1>
        <p>
          <span>{[offer, price].filter(Boolean).join(', ') || t.noOffer}</span>
          <Link to={`/studio/packs/${data.id}/details`}>{t.edit}</Link>
          <Link to={`/studio/clients/${data.clientId}`}>{copy.finish.toShop}</Link>
          {sentLink && <a href={sentLink} target="_blank" rel="noreferrer">{t.seeLink}</a>}
        </p>
      </header>

      <div className="editor__tabs">
        {quiet.ads.map((a, i) => (
          <button key={i} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>
            <AdCanvas thumbnail ad={a} brief={quiet.brief} photo={photo?.image} />
            <span>{t.ad(i + 1)}</span>
          </button>
        ))}
        <button type="button" aria-pressed={tab === 'reel'} onClick={() => setTab('reel')}>
          <AdCanvas thumbnail ad={quiet.ads[0]} brief={quiet.brief} photo={photo?.image} format="story" />
          <span>{t.reel}</span>
        </button>
      </div>

      <div className="editor__stage">
        {ad ? (
          <>
            <AdCanvas ad={ad} brief={pack.brief} photo={photo?.image} format={format} play={`${tab}-${ad.design}`} className={`editor__big editor__big--${format}`} />
            <div className="langs">
              {FORMATS.map((f) => <button key={f} type="button" aria-pressed={f === format} onClick={() => setFormat(f)}>{t.formats[f]}</button>)}
            </div>
          </>
        ) : (
          <ReelCanvas ads={quiet.ads} brief={quiet.brief} photo={photo?.image} playLabel={t.reelPlay} pauseLabel={t.reelPause} className="editor__big editor__big--story" />
        )}
      </div>

      <div className="editor__form">
        <Writer
          on={ai} writing={writing !== null} problem={problem} canUndo={before !== null}
          languageMissing={pack.source === 'builtin' && !OFFLINE_LANGS.some((l) => l === pack.brief.language)}
          onStop={() => writing?.abort()}
          onUndo={() => { if (before) update(() => before); setBefore(null) }}
          onAll={() => void write(writeAll)}
          onWish={tab === 'reel' ? null : (wish) => void rewrite(tab, wish)}
        />
        {ad && tab !== 'reel' ? (
          <>
            <DesignPicker pack={quiet} index={tab} photo={photo?.image ?? null} hasPhoto={hasPhoto} disabled={writing !== null} onPick={pick} />
            <div className="photo">
              <label className="button button--line" aria-disabled={photoState === 'busy'}>
                {photoState === 'busy' ? copy.loading : hasPhoto ? t.photoChange : t.photoAdd}
                <input type="file" className="unseen" accept={PHOTO_TYPES} disabled={photoState === 'busy'} onChange={(e) => { void addPhoto(e.target.files?.[0]); e.target.value = '' }} />
              </label>
              <p className={photoState === 'bad' || photoState === 'failed' ? 'problem' : 'hint'} role="status">
                {photoState === 'bad' ? t.photoBad : photoState === 'failed' ? copy.failed : t.photoHint}
              </p>
            </div>
            <fieldset disabled={writing !== null}>
              <AdFields key={`${tab}-${ad.design}`} ad={ad} index={tab} brief={pack.brief} currency={data.currency} onChange={type} />
            </fieldset>
          </>
        ) : <p>{t.reelText}</p>}
        <ConfirmButton label={t.remove} question={t.removeSure} onYes={async () => { await api('DELETE', `/studio/packs/${data.id}`); navigate(`/studio/clients/${data.clientId}`, { replace: true }) }} />
      </div>

      <div className="bar">
        <p role="status" className={saved === 'failed' ? 'problem' : 'hint'}>{t.autosave[saved]}</p>
        <button type="button" className="button" disabled={writing !== null || (stored !== undefined && !photo)} onClick={() => setSending(true)}>
          {data.sentAt ? (upToDate ? t.message : t.update) : upToDate ? t.send : t.finish}
        </button>
      </div>

      {sending && (
        <SendSheet
          data={data} pack={pack} photo={photo?.image ?? null} upToDate={upToDate} prices={prices} onPrices={(next) => change({ prices: next })}
          onMade={() => { update((now) => ({ ...now, look })); return saver.flush() }} reload={reload} onClose={() => setSending(false)}
        />
      )}
    </div>
  )
}

function problemOf(error: unknown, copy: StudioCopy): AiProblem {
  if (!(error instanceof ApiError)) return 'ai_failed'
  if (error.status === 0) return 'offline'
  return error.reason in copy.ai.problems ? (error.reason as AiProblem) : 'ai_failed'
}

interface WriterProps {
  on: boolean
  writing: boolean
  problem: AiProblem | null
  canUndo: boolean
  languageMissing: boolean
  onStop: () => void
  onUndo: () => void
  onAll: () => void
  onWish: ((wish: string) => void) | null
}

/** The AI writes, you decide: say what should change, or take the old words back. */
function Writer({ on, writing, problem, canUndo, languageMissing, onStop, onUndo, onAll, onWish }: WriterProps) {
  const { copy } = useStudio()
  const t = copy.ai
  const [wish, setWish] = useState('')
  if (!on) return languageMissing && <p className="warning">{t.languageMissing}</p>
  return (
    <section className="writer" aria-busy={writing}>
      <div role="status">
        {writing ? <p className="writer__line">{t.writing} <button type="button" className="plain" onClick={onStop}>{t.stop}</button></p>
          : problem ? <p className="warning">{t.problems[problem]} {languageMissing ? t.languageMissing : t.keep}</p>
          : canUndo && <p className="writer__line">{t.done} <button type="button" className="plain" onClick={onUndo}>{t.undo}</button></p>}
      </div>
      {onWish && (
        <form onSubmit={(event) => { event.preventDefault(); if (wish.trim().length > 1) onWish(wish.trim()) }}>
          <label className="field">
            <span>{t.wish}</span>
            <input value={wish} maxLength={300} placeholder={t.wishExample} disabled={writing} onChange={(e) => setWish(e.target.value)} />
          </label>
          <button className="button button--ink" disabled={writing || wish.trim().length < 2}>{t.go}</button>
          <div className="writer__wishes">
            {t.wishes.map((quick) => <button key={quick} type="button" disabled={writing} onClick={() => onWish(quick)}>{quick}</button>)}
          </div>
        </form>
      )}
      <button type="button" className="plain" disabled={writing} onClick={onAll}>{t.all}</button>
    </section>
  )
}
