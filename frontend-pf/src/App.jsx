import React, { useState, useEffect, useCallback } from 'react'
import {
  Page, Masthead, MastheadMain, MastheadBrand, MastheadContent, MastheadToggle,
  PageSidebar, PageSidebarBody, PageToggleButton,
  Nav, NavList, NavItem, NavExpandable,
  Toolbar, ToolbarContent, ToolbarItem, Button, Badge,
  Modal, ModalVariant, ModalHeader, ModalBody, ModalFooter,
} from '@patternfly/react-core'
import BarsIcon from '@patternfly/react-icons/dist/esm/icons/bars-icon'
import MoonIcon from '@patternfly/react-icons/dist/esm/icons/moon-icon'
import SunIcon from '@patternfly/react-icons/dist/esm/icons/sun-icon'
import BellIcon from '@patternfly/react-icons/dist/esm/icons/bell-icon'
import RobotIcon from '@patternfly/react-icons/dist/esm/icons/robot-icon'
import CameraIcon from '@patternfly/react-icons/dist/esm/icons/camera-icon'
import TachometerAltIcon from '@patternfly/react-icons/dist/esm/icons/tachometer-alt-icon'
import ChartBarIcon from '@patternfly/react-icons/dist/esm/icons/chart-bar-icon'
import CubesIcon from '@patternfly/react-icons/dist/esm/icons/cubes-icon'
import CubeIcon from '@patternfly/react-icons/dist/esm/icons/cube-icon'
import DatabaseIcon from '@patternfly/react-icons/dist/esm/icons/database-icon'
import KeyIcon from '@patternfly/react-icons/dist/esm/icons/key-icon'
import CloudIcon from '@patternfly/react-icons/dist/esm/icons/cloud-icon'
import DownloadIcon from '@patternfly/react-icons/dist/esm/icons/download-icon'
import ExclamationTriangleIcon from '@patternfly/react-icons/dist/esm/icons/exclamation-triangle-icon'
import EnvelopeIcon from '@patternfly/react-icons/dist/esm/icons/envelope-icon'
import FileAltIcon from '@patternfly/react-icons/dist/esm/icons/file-alt-icon'
import ChartLineIcon from '@patternfly/react-icons/dist/esm/icons/chart-line-icon'
import ShareAltIcon from '@patternfly/react-icons/dist/esm/icons/share-alt-icon'
import SearchIcon from '@patternfly/react-icons/dist/esm/icons/search-icon'
import ListIcon from '@patternfly/react-icons/dist/esm/icons/list-icon'
import ShieldAltIcon from '@patternfly/react-icons/dist/esm/icons/shield-alt-icon'
import CogIcon from '@patternfly/react-icons/dist/esm/icons/cog-icon'
import ServerIcon from '@patternfly/react-icons/dist/esm/icons/server-icon'
import InfrastructureIcon from '@patternfly/react-icons/dist/esm/icons/infrastructure-icon'

import './lib/html2canvas.js'

import Overview from './views/Overview.jsx'
import Telemetry from './views/Telemetry.jsx'
import Operators from './views/Operators.jsx'
import Workloads from './views/Workloads.jsx'
import Etcd from './views/Etcd.jsx'
import Certificates from './views/Certificates.jsx'
import Disconnected from './views/Disconnected.jsx'
import Binaries from './views/Binaries.jsx'
import Alerts from './views/Alerts.jsx'
import Notifications from './views/Notifications.jsx'
import Reports from './views/Reports.jsx'
import Settings from './views/Settings.jsx'
import { Grafana, ServiceMesh, Alertmanager, Prometheus, Loki, MultiClusterManager, ClusterSecurity } from './views/Consoles.jsx'
import ComponentHub from './views/ComponentHub.jsx'
import Chatbot from './Chatbot.jsx'
import NotificationPanel from './NotificationPanel.jsx'
import { api, post } from './api.js'

const ICON_MAP = {
  overview:      <TachometerAltIcon />,
  telemetry:     <ChartBarIcon />,
  operators:     <CubesIcon />,
  workloads:     <CubeIcon />,
  etcd:          <DatabaseIcon />,
  certs:         <KeyIcon />,
  disconnected:  <CloudIcon />,
  binaries:      <DownloadIcon />,
  alerts:        <ExclamationTriangleIcon />,
  notifications: <EnvelopeIcon />,
  reports:       <FileAltIcon />,
  grafana:       <ChartLineIcon />,
  mesh:          <ShareAltIcon />,
  prometheus:    <SearchIcon />,
  loki:          <ListIcon />,
  alertmanager:  <BellIcon />,
  acm:           <ServerIcon />,
  acs:           <ShieldAltIcon />,
  components:    <InfrastructureIcon />,
  settings:      <CogIcon />,
}

const GROUPS = [
  { title: 'Fleet', items: [
    ['overview',  'Command Centre',        Overview],
    ['telemetry', 'Resource Telemetry',    Telemetry],
  ]},
  { title: 'Operator Health', items: [
    ['operators',   'Cluster Operators',      Operators],
    ['workloads',   'Workload & Scheduling',  Workloads],
    ['components',  'Platform Components',    ComponentHub],
    ['etcd',        'etcd Deep Health',       Etcd],
    ['certs',       'Certificate Lifecycle',  Certificates],
  ]},
  { title: 'Disconnected', items: [
    ['disconnected', 'Disconnected Stack', Disconnected],
    ['binaries',     'Binary Store',       Binaries],
  ]},
  { title: 'Telemetry & Response', items: [
    ['alerts',        'Alerting & Diagnostics',  Alerts],
    ['notifications', 'Notification Gateway',    Notifications],
    ['reports',       'Diagnostic Records',      Reports],
  ]},
  { title: 'Enterprise Core Engines', items: [
    ['grafana',      'Metrics & Analytics Engine',      Grafana],
    ['mesh',         'Service Mesh Inspector',           ServiceMesh],
    ['prometheus',   'Telemetry Query Engine',           Prometheus],
    ['loki',         'Log Stream Analyzer',              Loki],
    ['alertmanager', 'Alarm Gateway & Router',           Alertmanager],
    ['acm',          'Multi-Cluster Manager (ACM)',       MultiClusterManager],
    ['acs',          'Advanced Cluster Security (ACS)',   ClusterSecurity],
  ]},
  { title: 'Management', items: [
    ['settings', 'Settings & Connections', Settings],
  ]},
]

const VIEW = Object.fromEntries(GROUPS.flatMap((g) => g.items.map(([k, , C]) => [k, C])))

export default function App() {
  const [view,              setView]              = useState('overview')
  const [navOpen,           setNavOpen]           = useState(true)
  const [theme,             setTheme]             = useState('dark')
  const [notifOpen,         setNotifOpen]         = useState(false)
  const [chatOpen,          setChatOpen]          = useState(false)
  const [events,            setEvents]            = useState([])
  const [evidenceCount,     setEvidenceCount]     = useState(0)
  const [captureModalOpen,  setCaptureModalOpen]  = useState(false)
  const [capturedImg,       setCapturedImg]       = useState('')
  const [caption,           setCaption]           = useState('')

  /* evidence queue badge */
  const updateEvidenceCount = useCallback(() => {
    try {
      const q = JSON.parse(localStorage.getItem('moh_evidence_queue') || '[]')
      setEvidenceCount(q.length)
    } catch { setEvidenceCount(0) }
  }, [])

  useEffect(() => {
    updateEvidenceCount()
    window.addEventListener('storage', updateEvidenceCount)
    return () => window.removeEventListener('storage', updateEvidenceCount)
  }, [updateEvidenceCount])

  /* apply PatternFly dark theme class to <html> */
  useEffect(() => {
    document.documentElement.classList.toggle('pf-v6-theme-dark', theme === 'dark')
  }, [theme])

  /* event polling for notification badge */
  const loadEvents = useCallback(() => api('/events').then(setEvents).catch(() => {}), [])
  useEffect(() => {
    loadEvents()
    const t = setInterval(loadEvents, 20000)
    return () => clearInterval(t)
  }, [loadEvents])

  const unread = events.filter((e) => !e.read).length
  const clearEvents = () => post('/events/clear', {}).then(loadEvents)

  /* screenshot capture */
  const takeScreenshot = () => {
    const target = document.querySelector('main') || document.body
    const fab    = document.querySelector('.moh-fab')
    const bot    = document.querySelector('.moh-chat')
    if (fab) fab.style.display = 'none'
    if (bot) bot.style.display = 'none'
    setTimeout(() => {
      window.html2canvas(target, {
        backgroundColor: theme === 'dark' ? '#030508' : '#f0f2f5',
        useCORS: true, logging: false,
      }).then((canvas) => {
        if (fab) fab.style.display = ''
        if (bot) bot.style.display = ''
        const dataUrl = canvas.toDataURL('image/png')
        setCapturedImg(dataUrl)
        const viewName = GROUPS.flatMap((g) => g.items).find(([k]) => k === view)?.[1] || 'Dashboard'
        setCaption(`${viewName} — captured ${new Date().toLocaleString()}`)
        setCaptureModalOpen(true)
      }).catch((err) => {
        if (fab) fab.style.display = ''
        if (bot) bot.style.display = ''
        alert('Screenshot failed: ' + err.message)
      })
    }, 100)
  }

  const saveEvidence = () => {
    try {
      const q = JSON.parse(localStorage.getItem('moh_evidence_queue') || '[]')
      q.push({ image: capturedImg, caption })
      localStorage.setItem('moh_evidence_queue', JSON.stringify(q))
      updateEvidenceCount()
      setCaptureModalOpen(false)
      window.dispatchEvent(new Event('storage'))
    } catch (e) { alert('Failed to save: ' + e.message) }
  }

  const Current = VIEW[view]

  /* ── masthead ──────────────────────────────────────────────────────────── */
  const masthead = (
    <Masthead className="moh-masthead">
      <MastheadMain>
        {/* hamburger toggle */}
        <MastheadToggle>
          <PageToggleButton
            variant="plain"
            aria-label="toggle navigation"
            isSidebarOpen={navOpen}
            onSidebarToggle={() => setNavOpen((o) => !o)}
            className="moh-nav-toggle-btn"
          >
            <BarsIcon />
          </PageToggleButton>
        </MastheadToggle>

        {/* brand logos */}
        <MastheadBrand>
          <div className="logos">
            <div className="logo-pill">
              <svg xmlns="http://www.w3.org/2000/svg" height="42" viewBox="0 0 280 120" style={{ display: 'block' }}>
                <g transform="translate(10,10) scale(0.2)">
                  <path fill="#00a5e3" d="m234,499a249,249 0 1,1 32,0V295a45,45 0 1,0-32,0"/>
                </g>
                <text x="135" y="84" fill="#005f5f" fontFamily="'Outfit',sans-serif" fontWeight="900" fontSize="72" letterSpacing="0.02em">SBI</text>
              </svg>
            </div>
            <div className="logo-divider" />
            <div className="logo-pill">
              <svg xmlns="http://www.w3.org/2000/svg" height="42" viewBox="-91.776 -36 795.392 216" style={{ display: 'block' }}>
                <defs>
                  <linearGradient id="rh-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%"   stopColor="#0f172a"/>
                    <stop offset="40%"  stopColor="#334155"/>
                    <stop offset="100%" stopColor="#475569"/>
                  </linearGradient>
                </defs>
                <g fill="none">
                  <path fill="#E00" d="M126.97 82.99c12.51 0 30.61-2.58 30.61-17.46a14 14 0 00-.31-3.42l-7.45-32.36c-1.72-7.12-3.23-10.35-15.73-16.6C124.39 8.19 103.26 0 97.01 0c-5.82 0-7.51 7.5-14.45 7.5-6.68 0-11.64-5.6-17.89-5.6-6 0-9.91 4.09-12.93 12.5 0 0-8.41 23.72-9.49 27.16a6.43 6.43 0 00-.22 1.94c0 9.22 36.3 39.45 84.94 39.45m32.53-11.38c1.73 8.19 1.73 9.05 1.73 10.13 0 14-15.74 21.77-36.43 21.77-46.76.03-87.72-27.37-87.72-45.48a18.45 18.45 0 011.51-7.33C21.77 51.5 0 54.5 0 73.72 0 105.2 74.59 144 133.65 144c45.28 0 56.7-20.48 56.7-36.65 0-12.72-11-27.16-30.83-35.78"/>
                  <path fill="url(#rh-grad)" d="M159.5 71.57c1.73 8.19 1.73 9.05 1.73 10.13 0 14-15.74 21.77-36.43 21.77-46.76.03-87.72-27.37-87.72-45.48a18.45 18.45 0 011.51-7.33l3.66-9.06a6.43 6.43 0 00-.22 1.9c0 9.2 36.3 39.45 84.94 39.45 12.51 0 30.61-2.58 30.61-17.46a14 14 0 00-.31-3.42zM579.24 92.3c0 11.89 7.15 17.67 20.19 17.67a52.11 52.11 0 0011.89-1.68V94.5a24.84 24.84 0 01-7.68 1.16c-5.37 0-7.36-1.68-7.36-6.73V67.8h15.56V53.6h-15.56v-18l-17 3.68V53.6h-11.29v14.2h11.25zm-53 .32c0-3.68 3.69-5.47 9.26-5.47a43.12 43.12 0 0110.1 1.26v7.15a21.51 21.51 0 01-10.63 2.63c-5.46 0-8.73-2.1-8.73-5.57zm5.2 17.56c6 0 10.84-1.26 15.36-4.31v3.37h16.82V73.58c0-13.56-9.14-21-24.39-21-8.52 0-16.94 2-26 6.1l6.1 12.52c6.52-2.74 12-4.42 16.83-4.42 7 0 10.62 2.73 10.62 8.31v2.73a49.53 49.53 0 00-12.62-1.58c-14.31 0-22.93 6-22.93 16.73 0 9.78 7.78 17.24 20.19 17.24zm-92.46-.91h18.09V80.42h30.29v28.82h18.14V35.62h-18.07v28.29h-30.29V35.62h-18.09zm-68.86-27.9c0-8 6.31-14.1 14.62-14.1a17.22 17.22 0 0111.76 4.32v19.45a16.36 16.36 0 01-11.76 4.46c-8.2 0-14.62-6.1-14.62-14.09zm26.61 27.91h16.83V31.94l-17 3.68v20.93a28.3 28.3 0 00-14.2-3.68c-16.19 0-28.92 12.51-28.92 28.5a28.25 28.25 0 0028.4 28.6 25.12 25.12 0 0014.93-4.83zM319.5 66.5c5.36 0 9.88 3.47 11.67 8.83h-23.2c1.68-5.53 5.89-8.83 11.53-8.83zm-28.67 15c0 16.2 13.25 28.82 30.28 28.82 9.36 0 16.2-2.53 23.25-8.42l-11.26-10c-2.63 2.74-6.52 4.21-11.14 4.21a14.39 14.39 0 01-13.68-8.83h39.65v-4.23c0-17.67-11.88-30.39-28.08-30.39a28.57 28.57 0 00-29 28.81zM261.5 51.08c6 0 9.36 3.78 9.36 8.31 0 4.53-3.36 8.31-9.36 8.31h-17.89V51.08zm-36 58.16h18.09V82.42h13.77l13.89 26.82h20.25l-16.2-29.45a22.27 22.27 0 0013.88-20.72c0-13.25-10.41-23.45-26-23.45H225.5z"/>
                </g>
              </svg>
            </div>
          </div>
        </MastheadBrand>
      </MastheadMain>

      <MastheadContent>
        <Toolbar isFullHeight isStatic style={{ background: 'transparent', width: '100%' }}>
          <ToolbarContent>
            <ToolbarItem align={{ default: 'alignEnd' }}>
              <Button variant="plain" aria-label="toggle theme" className="moh-icon-btn"
                onClick={() => setTheme((t) => t === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </Button>
            </ToolbarItem>
            <ToolbarItem>
              <Button variant="plain" aria-label="notifications" className="moh-icon-btn"
                onClick={() => setNotifOpen((o) => !o)}>
                <BellIcon />
                {unread > 0 && <Badge isRead={false} className="moh-bell-badge">{unread}</Badge>}
              </Button>
            </ToolbarItem>
            <ToolbarItem>
              <Button variant="plain" aria-label="capture evidence" className="moh-icon-btn"
                onClick={takeScreenshot}>
                <CameraIcon />
                {evidenceCount > 0 && <Badge isRead={false} className="moh-bell-badge moh-camera-badge">{evidenceCount}</Badge>}
              </Button>
            </ToolbarItem>
            <ToolbarItem>
              <Button variant="plain" aria-label="co-pilot" className="moh-icon-btn moh-chat-btn"
                onClick={() => setChatOpen((o) => !o)}>
                <RobotIcon />
              </Button>
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  )

  /* ── sidebar ───────────────────────────────────────────────────────────── */
  const sidebar = (
    <PageSidebar isSidebarOpen>
      <PageSidebarBody>
        <Nav>
          <NavList>
            {GROUPS.map((g) => (
              <NavExpandable key={g.title} title={g.title} isExpanded
                isActive={g.items.some(([k]) => k === view)}>
                {g.items.map(([k, label]) => (
                  <NavItem key={k} isActive={view === k}
                    onClick={() => setView(k)}>
                    <span className="moh-nav-icon-wrapper">{ICON_MAP[k]}</span>
                    <span className="moh-nav-text-wrapper">{label}</span>
                  </NavItem>
                ))}
              </NavExpandable>
            ))}
          </NavList>
        </Nav>
      </PageSidebarBody>
    </PageSidebar>
  )

  /* ── page ──────────────────────────────────────────────────────────────── */
  return (
    <>
      <Page
        masthead={masthead}
        sidebar={sidebar}
        /* moh-nav-open/closed drives sidebar visibility + main padding via CSS */
        className={navOpen ? 'moh-nav-open' : 'moh-nav-closed'}
        isNotificationDrawerExpanded={notifOpen}
        notificationDrawer={
          <NotificationPanel events={events} onClose={() => setNotifOpen(false)} onClear={clearEvents} />
        }
      >
        <Current />
      </Page>

      {/* floating Co-Pilot launcher */}
      {!chatOpen && (
        <button className="moh-fab" aria-label="open co-pilot" onClick={() => setChatOpen(true)}>
          <RobotIcon />
        </button>
      )}
      <Chatbot open={chatOpen} onClose={() => setChatOpen(false)} />

      {/* Evidence screenshot dialog */}
      <Modal
        variant={ModalVariant.medium}
        isOpen={captureModalOpen}
        onClose={() => setCaptureModalOpen(false)}
      >
        <ModalHeader title="Capture Real-Time Evidence" />
        <ModalBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--sbi-teal)', margin: 0 }}>
              Review the screenshot before saving it as auditable evidence.
            </p>
            {capturedImg && (
              <div style={{
                border: '1px solid var(--moh-border)', borderRadius: 10, overflow: 'hidden',
                maxHeight: 280, display: 'flex', justifyContent: 'center', background: '#0f172a',
              }}>
                <img src={capturedImg} alt="Preview" style={{ maxWidth: '100%', objectFit: 'contain' }} />
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="scap" style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--sbi-teal)' }}>
                Evidence Caption / Annotation
              </label>
              <input
                id="scap"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 6, width: '100%', boxSizing: 'border-box' }}
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={saveEvidence}>Save as Evidence</Button>
          <Button variant="link" onClick={() => setCaptureModalOpen(false)}>Discard</Button>
        </ModalFooter>
      </Modal>
    </>
  )
}
