import { useCallback, useState } from 'react'
import Layout from './components/Layout'
import { OSProvider, useOS } from './os/OSContext'
import AccessScreen, { BootScreen } from './os/AccessScreen'
import './config'

function Session() {
  const { locked } = useOS()
  const [booting, setBooting] = useState(true)
  const finishBoot = useCallback(() => setBooting(false), [])
  if (booting) return <BootScreen onDone={finishBoot} />
  return locked ? <AccessScreen /> : <Layout />
}

export default function App() {
  return <OSProvider><Session /></OSProvider>
}
