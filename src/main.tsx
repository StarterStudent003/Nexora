import { createRoot } from 'react-dom/client'
import Dashboard from './pages/Dashboard'
import ErrorBoundary from './components/ErrorBoundary'
import './styles/index.css'
createRoot(document.getElementById('root')!).render(<ErrorBoundary><Dashboard /></ErrorBoundary>)
