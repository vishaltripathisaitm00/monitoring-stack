import React from 'react'
import ReactDOM from 'react-dom/client'
// PatternFly base styles (Red Hat enterprise design tokens)
import '@patternfly/react-core/dist/styles/base.css'
import './brand.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
