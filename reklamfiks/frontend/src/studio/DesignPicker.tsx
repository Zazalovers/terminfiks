import { useMemo } from 'react'
import type { Photo } from '../ads/draw'
import { DESIGNS, type AdPack, type DesignId } from '../ads/types'
import { AdCanvas } from '../components/AdCanvas'
import { useStudio } from './context'
import { changeDesign, missingFor } from './edit'

interface Props {
  pack: AdPack
  index: number
  photo: Photo | null
  hasPhoto: boolean
  disabled: boolean
  onPick: (design: DesignId) => void
}

/** This ad in all eight designs, with its own words. */
export function DesignPicker({ pack, index, photo, hasPhoto, disabled, onPick }: Props) {
  const { copy } = useStudio()
  const t = copy.pack
  const options = useMemo(() => DESIGNS.map((design) => changeDesign(pack, index, design).ads[index]), [pack, index])
  return (
    <fieldset className="designs" disabled={disabled}>
      <legend>{t.design}</legend>
      <div className="designs__row">
        {options.map((ad) => {
          const missing = missingFor(ad.design, pack.brief, hasPhoto)
          return (
            <label key={ad.design}>
              <input type="radio" name="design" checked={ad.design === pack.ads[index].design} disabled={missing !== null} onChange={() => onPick(ad.design)} />
              <AdCanvas thumbnail ad={ad} brief={pack.brief} photo={photo} />
              <span>{t.designs[ad.design]}</span>
              {missing && <small>{t.missing[missing]}</small>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
