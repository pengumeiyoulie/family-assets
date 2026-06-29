import { useEffect } from 'react'
import { useAppStore } from './store/useAppStore'
import './app.less'

function App(props: { children: React.ReactNode }) {
  const loadInitialData = useAppStore((s) => s.loadInitialData)

  useEffect(() => {
    loadInitialData()
  }, [])

  return props.children
}

export default App
