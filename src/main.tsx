import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './app/app'
import '@fontsource-variable/instrument-sans/wght.css'
import './styles/main.css'

const root = document.getElementById('root')
if (!root) throw new Error('App root is unavailable.')

createRoot(root).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>)
