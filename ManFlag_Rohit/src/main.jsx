import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { liftLoader } from './lib/loader'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Two frames later the first screen is in the page
requestAnimationFrame(() => requestAnimationFrame(liftLoader))
