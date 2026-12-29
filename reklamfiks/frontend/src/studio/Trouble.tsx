import { Link } from '../components/Link'
import type { ApiError } from '../lib/api'
import type { StudioCopy } from './studio.copy'

/** Something could not be loaded. */
export function Trouble({ copy, error, onRetry }: { copy: StudioCopy; error: ApiError; onRetry: () => void }) {
  const gone = error.status === 404
  return (
    <section className="studio__page studio__trouble">
      <h1>{gone ? copy.gone : copy.offline}</h1>
      {gone ? <Link to="/studio" className="button">{copy.home}</Link> : <button type="button" className="button" onClick={onRetry}>{copy.retry}</button>}
    </section>
  )
}
