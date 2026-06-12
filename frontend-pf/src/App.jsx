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

import Home from './views/Home.jsx'
import Executive from './views/Executive.jsx'
import Operations from './views/Operations.jsx'
import Kubernetes from './views/Kubernetes.jsx'
import Applications from './views/Applications.jsx'
import Observability from './views/Observability.jsx'
import Security from './views/Security.jsx'
import Virtualization from './views/Virtualization.jsx'
import AiPlatform from './views/AiPlatform.jsx'
import Registry from './views/Registry.jsx'
import Automation from './views/Automation.jsx'
import Capacity from './views/Capacity.jsx'
import Governance from './views/Governance.jsx'
import Reports from './views/Reports.jsx'
import Administration from './views/Administration.jsx'

import Chatbot from './Chatbot.jsx'
import NotificationPanel from './NotificationPanel.jsx'
import { api, post } from './api.js'

const ICON_MAP = {
  home:           '🏠',
  executive:      '🎯',
  operations:     '⚙️',
  kubernetes:     '☸️',
  applications:   '📦',
  observability:  '📊',
  security:       '🔒',
  virtualization: '🖥️',
  'ai-platform':  '🤖',
  registry:       '📥',
  automation:     '🔄',
  capacity:       '📈',
  reports:        '📑',
  administration: '⚙️',
}

const GROUPS = [
  { title: 'Overview', items: [
    ['home',          'Home',                   Home],
    ['executive',     'Executive Center',       Executive],
  ]},
  { title: 'Platform Ops', items: [
    ['operations',    'Operations Center',      Operations],
    ['kubernetes',    'Platform Center',        Kubernetes],
    ['applications',  'Applications',           Applications],
  ]},
  { title: 'Intelligence', items: [
    ['observability', 'Observability',         Observability],
    ['security',      'Security',              Security],
    ['virtualization','Virtualization',        Virtualization],
    ['ai-platform',   'AI Platform',           AiPlatform],
    ['registry',      'Registry',              Registry],
  ]},
  { title: 'Management', items: [
    ['automation',    'Automation',            Automation],
    ['capacity',      'Capacity',              Capacity],
    ['reports',       'Reports',               Reports],
    ['administration','Administration',        Administration],
  ]}
]

const VIEW = Object.fromEntries(GROUPS.flatMap((g) => g.items.map(([k, , C]) => [k, C])))

function AiContextPanel({ view, onCloseRightPanel }) {
  const getInsights = () => {
    switch (view) {
      case 'home':
        return {
          title: 'Mission Control Insights',
          score: '98%',
          items: [
            { type: 'info', text: 'All core sovereign clusters reporting normal quorum.' },
            { type: 'warning', text: 'TLS certificate expiration warning on 2 endpoints.' },
            { type: 'critical', text: 'Velero backup warning: last schedule run failed for dev.' }
          ],
          actions: ['Run backup verification', 'Trigger cert renewal']
        }
      case 'executive':
        return {
          title: 'Executive Financial Insights',
          score: 'A+',
          items: [
            { type: 'info', text: 'FinOps saving opportunities: consolidation of idle nodes can save $12,400.' },
            { type: 'info', text: 'SLA target compliant: 99.982% overall availability.' }
          ],
          actions: ['Export Executive PDF', 'Review FinOps Report']
        }
      case 'operations':
        return {
          title: 'Operational Copilot',
          score: '92%',
          items: [
            { type: 'critical', text: 'etcd latency increasing on SBI-PROD-01 (master-0).' },
            { type: 'warning', text: 'Volume storage class thin-encrypted projected full in 14 days.' },
            { type: 'info', text: 'Ingress cert expires in 21 days.' }
          ],
          actions: ['Defrag etcd', 'Renew ingress cert', 'Expand storage class']
        }
      case 'kubernetes':
        return {
          title: 'Cluster Topology Insights',
          score: '100%',
          items: [
            { type: 'info', text: 'Nodes: master-0/1/2 fully balanced and ready.' },
            { type: 'warning', text: 'MachineConfigPool master is updating.' }
          ],
          actions: ['Check update status', 'Inspect nodes']
        }
      case 'applications':
        return {
          title: 'Service Mesh Telemetry',
          score: '96%',
          items: [
            { type: 'info', text: 'Istio routing rules normal for sbi-retail.' },
            { type: 'warning', text: 'Traffic latency spike on routes matching /api/v1/checkout.' }
          ],
          actions: ['Trace transit-api routes', 'De-escalate circuit breakers']
        }
      case 'observability':
        return {
          title: 'Observability Telemetry',
          score: '98%',
          items: [
            { type: 'info', text: 'Metrics scraping target ratios at 99.9%.' },
            { type: 'warning', text: 'Logs ingress ingestion rate increased by 20%.' }
          ],
          actions: ['View active Alerts', 'Query logs console']
        }
      case 'security':
        return {
          title: 'Security Risk Summary',
          score: '94/100',
          items: [
            { type: 'critical', text: 'Critical vulnerability (CVE-2024-34064) detected on base images.' },
            { type: 'warning', text: 'Namespace sbi-dev violates privilege escalation policy.' }
          ],
          actions: ['Generate CVE Remediation', 'Fix compliance policies']
        }
      case 'virtualization':
        return {
          title: 'OpenShift Virtualization Insights',
          score: '97%',
          items: [
            { type: 'info', text: '138 VMs running, 1 migrating, 3 stopped.' },
            { type: 'warning', text: 'Migration throughput limited by storage IOPS.' }
          ],
          actions: ['Optimize VM migration', 'Verify storage snapshots']
        }
      case 'ai-platform':
        return {
          title: 'AI GPU Telemetry',
          score: '84%',
          items: [
            { type: 'info', text: 'Active GPU temperature: 62°C (A100).' },
            { type: 'info', text: 'vLLM replica auto-scaled successfully.' }
          ],
          actions: ['Inspect vLLM pods', 'Monitor GPU allocation']
        }
      case 'registry':
        return {
          title: 'Registry Sync Inspector',
          score: '99%',
          items: [
            { type: 'info', text: 'Air-gapped sync catalog matches catalog index.' },
            { type: 'warning', text: 'Registry replication latency is 14 mins.' }
          ],
          actions: ['Force registry sync', 'Verify Image pull secrets']
        }
      case 'automation':
        return {
          title: 'Remediation Engine',
          score: 'Active',
          items: [
            { type: 'info', text: 'Automation webhook listeners active.' },
            { type: 'info', text: 'Last remedy: defrag etcd finished successfully.' }
          ],
          actions: ['Verify automation credentials', 'Launch remediation playbooks']
        }
      case 'capacity':
        return {
          title: 'Capacity & FinOps Insights',
          score: '74%',
          items: [
            { type: 'critical', text: 'SBI-PROD-01 storage class thin-encrypted exhaust projections: 14 days.' },
            { type: 'info', text: 'Consolidation save opportunity: $12,450.' }
          ],
          actions: ['Consolidate node pools', 'Increase PVC allocations']
        }
      case 'governance':
        return {
          title: 'RBAC Policy Audit',
          score: '91%',
          items: [
            { type: 'warning', text: 'Multi-tenancy audit logs mismatch on stage accounts.' },
            { type: 'info', text: 'RBAC access roles verified for SBI auditors.' }
          ],
          actions: ['Verify tenant mappings', 'Run RBAC alignment audit']
        }
      case 'reports':
        return {
          title: 'Diagnostic Archive Insights',
          score: '5 records',
          items: [
            { type: 'info', text: 'Evidence reports ready for central SRE audit.' }
          ],
          actions: ['Generate fresh record', 'Clear screenshot queue']
        }
      case 'administration':
        return {
          title: 'SSO & AI Provider Admin',
          score: 'Configured',
          items: [
            { type: 'info', text: 'OIDC realms validated with Keycloak SSO.' },
            { type: 'info', text: 'HolmesGPT AI endpoint active.' }
          ],
          actions: ['Test SSO endpoints', 'Verify HolmesGPT connection']
        }
      default:
        return {
          title: 'AI Insights',
          score: 'N/A',
          items: [],
          actions: []
        }
    }
  }

  const { title, score, items, actions } = getInsights()

  return (
    <div className="moh-right-pane-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--moh-border)', paddingBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ fontSize: '0.9rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--sbi-teal)' }}>
            {title}
          </h2>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, background: 'rgba(124,58,237,0.15)', color: '#a78bfa', padding: '3px 8px', borderRadius: 12 }}>
            {score}
          </span>
        </div>
        <button onClick={onCloseRightPanel} style={{ background: 'transparent', border: 'none', color: 'var(--moh-text-muted)', cursor: 'pointer', fontSize: '1rem', fontWeight: 700 }}>✕</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, overflowY: 'auto', marginBottom: 20 }}>
        {items.map((it, idx) => (
          <div key={idx} style={{
            padding: 10, borderRadius: 8,
            background: 'var(--moh-surface-2)',
            borderLeft: `3px solid ${it.type === 'critical' ? 'var(--state-crit)' : it.type === 'warning' ? 'var(--state-warn)' : 'var(--sbi-teal)'}`,
            fontSize: '0.78rem', color: 'var(--moh-text-muted)', lineHeight: 1.4
          }}>
            {it.text}
          </div>
        ))}
        {items.length === 0 && (
          <div style={{ color: 'var(--moh-text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: 20 }}>
            No active alerts or recommendations for this view.
          </div>
        )}
      </div>

      {actions.length > 0 && (
        <div style={{ borderTop: '1px solid var(--moh-border)', paddingTop: 12 }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--moh-text-muted)', marginBottom: 8, fontWeight: 700 }}>
            Recommended Actions
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {actions.map((act, idx) => (
              <button key={idx} className="pf-v6-c-button pf-m-secondary" style={{
                textAlign: 'left', justifyContent: 'flex-start', padding: '6px 12px', fontSize: '0.78rem', width: '100%'
              }}>
                {idx + 1}. {act}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [view,              setView]              = useState('home')
  const [navOpen,           setNavOpen]           = useState(true)
  const [theme,             setTheme]             = useState('dark')
  const [notifOpen,         setNotifOpen]         = useState(false)
  const [chatOpen,          setChatOpen]          = useState(false)
  const [events,            setEvents]            = useState([])
  const [evidenceCount,     setEvidenceCount]     = useState(0)
  const [captureModalOpen,  setCaptureModalOpen]  = useState(false)
  const [capturedImg,       setCapturedImg]       = useState('')
  const [caption,           setCaption]           = useState('')
  const [loggedIn,          setLoggedIn]          = useState(() => localStorage.getItem('moh_logged_in') === 'true')
  const [loginUser,         setLoginUser]         = useState('')
  const [loginPass,         setLoginPass]         = useState('')
  const [loginError,        setLoginError]        = useState('')
  const [isLoggingIn,       setIsLoggingIn]       = useState(false)
  const [rightPanelOpen,    setRightPanelOpen]    = useState(true)

  // Search & Command Palette States
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [paletteSearch,      setPaletteSearch]      = useState('')
  const [globalSearchVal,    setGlobalSearchVal]    = useState('')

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

  // Keydown listener for Ctrl+K global command palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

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

  // Handle Global Search triggers
  const handleGlobalSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      const query = globalSearchVal.toLowerCase()
      if (query.includes('unhealthy') || query.includes('cluster') || query.includes('degraded')) {
        setView('operations')
      } else if (query.includes('cert') || query.includes('expiry') || query.includes('days')) {
        setView('operations')
      } else if (query.includes('cve') || query.includes('security') || query.includes('vulnerabilit')) {
        setView('security')
      } else if (query.includes('gpu') || query.includes('utilization') || query.includes('ai')) {
        setView('ai-platform')
      } else if (query.includes('vm') || query.includes('virtual')) {
        setView('virtualization')
      } else if (query.includes('repo') || query.includes('quay') || query.includes('registry')) {
        setView('registry')
      } else if (query.includes('automation') || query.includes('playbook')) {
        setView('automation')
      } else {
        setView('observability')
      }
      setGlobalSearchVal('')
    }
  }

  // Command palette configuration list
  const commands = [
    { title: 'Show Unhealthy Clusters', desc: 'Navigate to operations fleet matrix', icon: <ServerIcon />, action: () => setView('operations') },
    { title: 'Analyze Active Alerts', desc: 'Diagnose alerts with HolmesGPT CNCF SRE agent', icon: <BellIcon />, action: () => setView('observability') },
    { title: 'Verify Disconnected Registry Mirror Key', desc: 'Inspect local mirror repositories', icon: <DatabaseIcon />, action: () => setView('registry') },
    { title: 'Check SSL Certificate Lifecycles', desc: 'Audit OCP and ingress TLS status', icon: <KeyIcon />, action: () => setView('operations') },
    { title: 'Compile Auditable Diagnostic Report', desc: 'Gather screenshots and run diagnostics sandbox', icon: <FileAltIcon />, action: () => setView('reports') },
    { title: 'Generate Automated Day-2 Upgrade Plan', desc: 'Launch automated playbooks', icon: <ShareAltIcon />, action: () => setView('automation') },
    { title: 'Monitor AI GPU Utilization', desc: 'Trace GPU temperature and served models', icon: <RobotIcon />, action: () => setView('ai-platform') },
    { title: 'Deploy High-Availability Virtual Machine', desc: 'Manage VMIs via OpenShift Virtualization', icon: <CloudIcon />, action: () => setView('virtualization') },
    { title: 'Audit Governance & Tenant Mappings', desc: 'Check tenant namespace limits and RBAC bindings', icon: <ShieldAltIcon />, action: () => setView('governance') },
    { title: 'Configure System Integrations', desc: 'Manage OIDC SSO and AI Providers credential keys', icon: <CogIcon />, action: () => setView('administration') }
  ]

  const filteredCommands = commands.filter(c => 
    c.title.toLowerCase().includes(paletteSearch.toLowerCase()) || 
    c.desc.toLowerCase().includes(paletteSearch.toLowerCase())
  )

  const Current = VIEW[view]

  /* ── masthead ──────────────────────────────────────────────────────────── */
  const masthead = (
    <Masthead className="moh-masthead">
      <MastheadMain>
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
        {/* Global Search Center */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0 40px' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '460px' }}>
            <input 
              type="text" 
              placeholder="Search fleet, certs, CVEs, or ask SRE AI... (Ctrl+K palette)" 
              value={globalSearchVal}
              onChange={(e) => setGlobalSearchVal(e.target.value)}
              onKeyDown={handleGlobalSearchSubmit}
              onClick={() => setCommandPaletteOpen(true)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: '8px',
                border: '1px solid var(--moh-border)',
                background: 'var(--moh-surface-2)',
                color: 'var(--moh-text)',
                fontSize: '0.82rem',
                outline: 'none'
              }}
            />
            <span style={{ position: 'absolute', left: 12, top: 9, color: 'var(--moh-text-muted)', display: 'flex', alignItems: 'center' }}>
              <SearchIcon style={{ width: 14, height: 14 }} />
            </span>
          </div>
        </div>

        <Toolbar isFullHeight isStatic style={{ background: 'transparent' }}>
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
            <ToolbarItem>
              <Button variant="plain" aria-label="toggle insights panel" className="moh-icon-btn"
                onClick={() => setRightPanelOpen((o) => !o)}
                style={{ color: rightPanelOpen ? 'var(--sbi-teal)' : 'var(--moh-text-muted)' }}>
                ⚡
              </Button>
            </ToolbarItem>
            <ToolbarItem>
              <Button variant="plain" aria-label="sign out" className="moh-icon-btn"
                onClick={() => {
                  localStorage.removeItem('moh_logged_in')
                  setLoggedIn(false)
                }}>
                🚪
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
  if (!loggedIn) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#0B0F14',
        fontFamily: "RedHatText, 'Outfit', sans-serif",
        color: '#e2e8f0',
        padding: 20,
        boxSizing: 'border-box'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '420px',
          background: '#151A21',
          border: '1px solid var(--moh-border, #1f2937)',
          borderRadius: '8px',
          padding: '40px 30px',
          boxSizing: 'border-box'
        }}>
          {/* Logo Section */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, alignItems: 'center', marginBottom: 30 }}>
            {/* SBI Logo */}
            <svg xmlns="http://www.w3.org/2000/svg" height="28" viewBox="0 0 280 120" style={{ display: 'block' }}>
              <g transform="translate(10,10) scale(0.2)">
                <path fill="#00a5e3" d="m234,499a249,249 0 1,1 32,0V295a45,45 0 1,0-32,0"/>
              </g>
              <text x="135" y="84" fill="#00a5e3" fontFamily="'Outfit',sans-serif" fontWeight="900" fontSize="72" letterSpacing="0.02em">SBI</text>
            </svg>
            <div style={{ width: '1px', height: '28px', background: '#374151' }} />
            {/* Red Hat Logo */}
            <svg xmlns="http://www.w3.org/2000/svg" height="28" viewBox="-91.776 -36 795.392 216" style={{ display: 'block' }}>
              <path fill="#E00" d="M126.97 82.99c12.51 0 30.61-2.58 30.61-17.46a14 14 0 00-.31-3.42l-7.45-32.36c-1.72-7.12-3.23-10.35-15.73-16.6C124.39 8.19 103.26 0 97.01 0c-5.82 0-7.51 7.5-14.45 7.5-6.68 0-11.64-5.6-17.89-5.6-6 0-9.91 4.09-12.93 12.5 0 0-8.41 23.72-9.49 27.16a6.43 6.43 0 00-.22 1.94c0 9.22 36.3 39.45 84.94 39.45m32.53-11.38c1.73 8.19 1.73 9.05 1.73 10.13 0 14-15.74 21.77-36.43 21.77-46.76.03-87.72-27.37-87.72-45.48a18.45 18.45 0 011.51-7.33C21.77 51.5 0 54.5 0 73.72 0 105.2 74.59 144 133.65 144c45.28 0 56.7-20.48 56.7-36.65 0-12.72-11-27.16-30.83-35.78"/>
            </svg>
          </div>

          <div style={{ textAlign: 'center', marginBottom: 25 }}>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff', margin: 0 }}>Sovereign Operations Platform</h1>
            <p style={{ fontSize: '0.82rem', color: '#9ca3af', marginTop: 6 }}>Sign in to manage multi-cluster telemetry and AI guardrails.</p>
          </div>

          {loginError && (
            <Alert variant="danger" isInline title="Authentication Failed" style={{ marginBottom: 16 }}>
              {loginError}
            </Alert>
          )}

          <form onSubmit={(e) => {
            e.preventDefault()
            if (!loginUser || !loginPass) {
              setLoginError('Username and Password are required.')
              return
            }
            setIsLoggingIn(true)
            setLoginError('')
            setTimeout(() => {
              setIsLoggingIn(false)
              if (loginUser === 'admin@sbi.in' && loginPass === 'admin123') {
                localStorage.setItem('moh_logged_in', 'true')
                setLoggedIn(true)
              } else {
                setLoginError('Invalid credentials. Use admin@sbi.in / admin123.')
              }
            }, 800)
          }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#9ca3af' }}>Corporate Email / Username</label>
              <input
                type="text"
                value={loginUser}
                onChange={e => setLoginUser(e.target.value)}
                placeholder="admin@sbi.in"
                required
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: '#0B0F14',
                  border: '1px solid #374151',
                  color: '#fff',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#9ca3af' }}>Secret Password</label>
              <input
                type="password"
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: '#0B0F14',
                  border: '1px solid #374151',
                  color: '#fff',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="pf-v6-c-button pf-m-primary"
              style={{
                padding: '10px',
                fontSize: '0.875rem',
                fontWeight: 700,
                marginTop: 10,
                background: 'var(--sbi-teal, #009596)',
                border: 'none',
                borderRadius: '6px',
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              {isLoggingIn ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div style={{ margin: '20px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <div style={{ height: '1px', flex: 1, background: '#374151' }} />
            <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>OR CONNECT WITH</span>
            <div style={{ height: '1px', flex: 1, background: '#374151' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              onClick={() => {
                setIsLoggingIn(true)
                setTimeout(() => {
                  setIsLoggingIn(false)
                  localStorage.setItem('moh_logged_in', 'true')
                  setLoggedIn(true)
                }, 600)
              }}
              className="pf-v6-c-button pf-m-secondary"
              style={{ padding: '8px', fontSize: '0.8rem', width: '100%', background: 'transparent', border: '1px solid #374151', color: '#e2e8f0', borderRadius: '6px', cursor: 'pointer' }}
            >
              🔑 Enterprise SSO (Keycloak OIDC)
            </button>
          </div>

          <div style={{ marginTop: 24, textAlign: 'center', fontSize: '0.72rem', color: '#6b7280' }}>
            SBI Security Guidelines mandate multi-factor auth validation.
          </div>
        </div>
      </div>
    )
  }

  /* ── page ──────────────────────────────────────────────────────────────── */
  return (
    <>
      <Page
        masthead={masthead}
        sidebar={sidebar}
        className={navOpen ? 'moh-nav-open' : 'moh-nav-closed'}
        isNotificationDrawerExpanded={notifOpen}
        notificationDrawer={
          <NotificationPanel events={events} onClose={() => setNotifOpen(false)} onClear={clearEvents} />
        }
      >
        {/* Three-Pane Layout Container */}
        <div className="moh-workspace-layout">
          <div className="moh-workspace-center">
            <Current setView={setView} />
          </div>
          {rightPanelOpen && (
            <div className="moh-workspace-right">
              <AiContextPanel view={view} onCloseRightPanel={() => setRightPanelOpen(false)} />
            </div>
          )}
        </div>
      </Page>

      {/* Floating command palette overlay */}
      {commandPaletteOpen && (
        <div className="moh-command-palette-overlay" onClick={() => setCommandPaletteOpen(false)}>
          <div className="moh-command-palette-modal" onClick={(e) => e.stopPropagation()}>
            <div className="moh-command-palette-header">
              <input
                type="text"
                placeholder="Search commands... (Esc or Ctrl+K to close)"
                value={paletteSearch}
                onChange={(e) => setPaletteSearch(e.target.value)}
                autoFocus
                className="moh-command-palette-input"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setCommandPaletteOpen(false)
                }}
              />
            </div>
            <div className="moh-command-palette-body">
              {filteredCommands.map((cmd, idx) => (
                <div
                  key={idx}
                  className="moh-command-palette-item"
                  onClick={() => {
                    cmd.action()
                    setCommandPaletteOpen(false)
                    setPaletteSearch('')
                  }}
                >
                  <span className="moh-command-palette-icon">{cmd.icon}</span>
                  <div className="moh-command-palette-text">
                    <div className="moh-command-palette-title">{cmd.title}</div>
                    <div className="moh-command-palette-desc">{cmd.desc}</div>
                  </div>
                  <span className="moh-command-palette-shortcut">↵ Enter</span>
                </div>
              ))}
              {filteredCommands.length === 0 && (
                <div style={{ padding: '20px', color: 'var(--moh-text-muted)', textAlign: 'center' }}>
                  No commands match your search.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
                border: '1px solid var(--moh-border)', borderRadius: 8, overflow: 'hidden',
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
