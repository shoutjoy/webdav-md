import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ShareViewer from './components/ShareViewer.jsx'
import { hasSnapshotShare } from './documentLinks.js'
import { hasPasswordSnapshot } from './passwordShare.js'
import './pwa.js'

function ApplicationRoute() {
  const [location, setLocation] = useState(window.location.href)
  useEffect(() => {
    const update = () => setLocation(window.location.href)
    window.addEventListener('hashchange', update)
    window.addEventListener('popstate', update)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  const current = new URL(location)
  const shareId = current.searchParams.get('pwShare') || current.searchParams.get('innerShare') || current.searchParams.get('openShare')
  return (shareId || hasSnapshotShare(current.hash) || hasPasswordSnapshot(current.hash)) ? <ShareViewer key={location} shareId={shareId} /> : <App />
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode><ApplicationRoute /></StrictMode>,
)
