import { lazy, Suspense } from 'react'
import { usePath } from './lib/router'

// Each page is its own download. The shop owner's page has to be quick on mobile data.
const Landing = lazy(() => import('./pages/Landing'))
const Owner = lazy(() => import('./pages/Owner'))

export default function App() {
  const path = usePath()
  const token = path.match(/^\/p\/([^/]+)\/?$/)?.[1]
  return <Suspense>{token ? <Owner key={token} token={token} /> : <Landing />}</Suspense>
}
