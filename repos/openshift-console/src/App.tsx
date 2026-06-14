import { useState, useEffect, useRef } from 'react'

interface NodeResource {
  name: string
  role: 'master' | 'worker'
  status: 'Ready' | 'NotReady' | 'SchedulingDisabled'
  cpu: string
  memory: string
  version: string
  pods: number
  ip: string
}

interface PodResource {
  name: string
  namespace: string
  status: 'Running' | 'Pending' | 'Failed'
  restarts: number
  age: string
  cpu: string
  memory: string
  ip: string
}

interface ServiceResource {
  name: string
  namespace: string
  type: string
  clusterIP: string
  ports: string
  age: string
}

interface RouteResource {
  name: string
  namespace: string
  host: string
  to: string
  port: string
  termination: string
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')
  const [perspective, setPerspective] = useState<'Admin' | 'Dev'>('Admin')
  const [activeTab, setActiveTab] = useState<string>('Overview')
  const [selectedNamespace, setSelectedNamespace] = useState<string>('all-namespaces')
  const [searchQuery, setSearchQuery] = useState<string>('')
  
  // Resources States
  const [nodes, setNodes] = useState<NodeResource[]>([
    { name: 'master-01.sbi-ocp.bank.in', role: 'master', status: 'Ready', cpu: '22%', memory: '58%', version: 'v1.29.4', pods: 14, ip: '10.120.4.11' },
    { name: 'master-02.sbi-ocp.bank.in', role: 'master', status: 'Ready', cpu: '18%', memory: '61%', version: 'v1.29.4', pods: 12, ip: '10.120.4.12' },
    { name: 'master-03.sbi-ocp.bank.in', role: 'master', status: 'Ready', cpu: '25%', memory: '59%', version: 'v1.29.4', pods: 15, ip: '10.120.4.13' },
    { name: 'worker-01.sbi-ocp.bank.in', role: 'worker', status: 'Ready', cpu: '64%', memory: '78%', version: 'v1.29.4', pods: 42, ip: '10.120.4.21' },
    { name: 'worker-02.sbi-ocp.bank.in', role: 'worker', status: 'Ready', cpu: '51%', memory: '82%', version: 'v1.29.4', pods: 38, ip: '10.120.4.22' },
    { name: 'worker-03.sbi-ocp.bank.in', role: 'worker', status: 'Ready', cpu: '48%', memory: '71%', version: 'v1.29.4', pods: 35, ip: '10.120.4.23' }
  ])

  const [pods, setPods] = useState<PodResource[]>([
    { name: 'retail-web-6d9b4bfd-2x4j1', namespace: 'sbi-banking-prod', status: 'Running', restarts: 0, age: '14d', cpu: '120m', memory: '180Mi', ip: '10.128.2.14' },
    { name: 'checkout-service-8f2a714d-9k82s', namespace: 'sbi-banking-prod', status: 'Running', restarts: 2, age: '6d', cpu: '45m', memory: '98Mi', ip: '10.128.2.15' },
    { name: 'payment-gateway-4b3d09a1-l01m3', namespace: 'sbi-banking-prod', status: 'Running', restarts: 0, age: '28d', cpu: '85m', memory: '210Mi', ip: '10.128.4.8' },
    { name: 'card-gateway-92b0c11d-6a541', namespace: 'sbi-card-prod', status: 'Running', restarts: 1, age: '4d', cpu: '110m', memory: '160Mi', ip: '10.129.1.22' },
    { name: 'kyc-service-74f0a21d-5b321', namespace: 'sbi-card-prod', status: 'Running', restarts: 0, age: '12d', cpu: '35m', memory: '85Mi', ip: '10.129.2.11' },
    { name: 'prometheus-operator-5b8d4f6d-3k891', namespace: 'openshift-operators', status: 'Running', restarts: 0, age: '45d', cpu: '15m', memory: '75Mi', ip: '10.128.0.4' }
  ])

  const [services] = useState<ServiceResource[]>([
    { name: 'retail-web', namespace: 'sbi-banking-prod', type: 'ClusterIP', clusterIP: '172.30.12.45', ports: '8080/TCP', age: '14d' },
    { name: 'checkout-service', namespace: 'sbi-banking-prod', type: 'ClusterIP', clusterIP: '172.30.12.82', ports: '9090/TCP', age: '6d' },
    { name: 'payment-gateway', namespace: 'sbi-banking-prod', type: 'ClusterIP', clusterIP: '172.30.14.11', ports: '8443/TCP', age: '28d' },
    { name: 'card-gateway', namespace: 'sbi-card-prod', type: 'ClusterIP', clusterIP: '172.30.85.19', ports: '8080/TCP', age: '4d' },
    { name: 'kyc-service', namespace: 'sbi-card-prod', type: 'ClusterIP', clusterIP: '172.30.85.34', ports: '8080/TCP', age: '12d' }
  ])

  const [routes] = useState<RouteResource[]>([
    { name: 'retail-web', namespace: 'sbi-banking-prod', host: 'retail.sbi.in', to: 'retail-web', port: '8080', termination: 'edge' },
    { name: 'card-gateway', namespace: 'sbi-card-prod', host: 'cards.sbi.in', to: 'card-gateway', port: '8080', termination: 'passthrough' }
  ])

  // YAML Editor State
  const [yamlContent, setYamlContent] = useState<string>('')
  const [editingResource, setEditingResource] = useState<{ type: string; name: string } | null>(null)
  
  // CLI Terminal State
  const [terminalInput, setTerminalInput] = useState<string>('')
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    'Red Hat OpenShift CLI (oc) Client v4.16.8',
    'Type "help" for a list of commands, or "oc get nodes".',
    ''
  ])
  const terminalEndRef = useRef<HTMLDivElement>(null)

  // Sync theme with parent/LocalStorage
  useEffect(() => {
    const checkTheme = () => {
      const savedTheme = localStorage.getItem('moh_theme') || 'dark'
      setTheme(savedTheme as 'light' | 'dark')
      document.body.setAttribute('data-theme', savedTheme)
    };
    checkTheme()
    const timer = setInterval(checkTheme, 1000)
    return () => clearInterval(timer)
  }, [])

  // Auto-scroll terminal
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [terminalHistory])

  // Fluctuate CPU/Memory usage slightly to make it look alive
  const [cpuUsage, setCpuUsage] = useState<number>(38)
  const [memUsage, setMemUsage] = useState<number>(68)
  useEffect(() => {
    const int = setInterval(() => {
      setCpuUsage(c => Math.max(25, Math.min(75, c + (Math.random() > 0.5 ? 2 : -2))))
      setMemUsage(m => Math.max(50, Math.min(85, m + (Math.random() > 0.5 ? 1 : -1))))
    }, 4000)
    return () => clearInterval(int)
  }, [])

  // YAML editor loader helper
  const openYamlEditor = (type: string, name: string, content: string) => {
    setEditingResource({ type, name })
    setYamlContent(content)
    setActiveTab('YAML')
  }

  // Handle YAML Save
  const handleSaveYaml = () => {
    if (!editingResource) return
    alert(`Resource ${editingResource.type}/${editingResource.name} updated successfully.`)
    setActiveTab(editingResource.type === 'Node' ? 'Compute' : 'Workloads')
  }

  // Exec CLI Commands
  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cmd = terminalInput.trim()
    if (!cmd) return

    let response: string[] = []
    const cleanCmd = cmd.toLowerCase()

    if (cleanCmd === 'clear') {
      setTerminalHistory([])
      setTerminalInput('')
      return
    }

    response.push(`$ ${cmd}`)

    if (cleanCmd === 'help') {
      response.push(
        'Available commands:',
        '  oc get nodes          - List all nodes in the cluster',
        '  oc get pods           - List pods (all or active namespace)',
        '  oc get services       - List active services',
        '  oc get routes         - List exposed routes',
        '  oc get clusterversion - Show active OpenShift cluster version',
        '  oc adm cordon <node>  - Disable scheduling on a node',
        '  oc adm uncordon <node>- Enable scheduling on a node',
        '  clear                 - Clear terminal screen'
      )
    } else if (cleanCmd === 'oc get nodes') {
      response.push(
        'NAME                              STATUS   ROLES    AGE   VERSION',
        ...nodes.map(n => 
          `${n.name.padEnd(34)}${n.status.padEnd(9)}${n.role.padEnd(9)}145d  ${n.version}`
        )
      )
    } else if (cleanCmd === 'oc get pods') {
      const activePods = selectedNamespace === 'all-namespaces' 
        ? pods 
        : pods.filter(p => p.namespace === selectedNamespace)
      response.push(
        'NAME                                       READY   STATUS    RESTARTS   AGE',
        ...activePods.map(p => 
          `${p.name.padEnd(42)}1/1     ${p.status.padEnd(10)}${p.restarts.toString().padEnd(11)}${p.age}`
        )
      )
    } else if (cleanCmd === 'oc get services') {
      const activeSvc = selectedNamespace === 'all-namespaces'
        ? services
        : services.filter(s => s.namespace === selectedNamespace)
      response.push(
        'NAME               TYPE        CLUSTER-IP      PORT(S)     AGE',
        ...activeSvc.map(s => 
          `${s.name.padEnd(18)}${s.type.padEnd(12)}${s.clusterIP.padEnd(16)}${s.ports.padEnd(12)}${s.age}`
        )
      )
    } else if (cleanCmd === 'oc get routes') {
      const activeRoutes = selectedNamespace === 'all-namespaces'
        ? routes
        : routes.filter(r => r.namespace === selectedNamespace)
      response.push(
        'NAME         HOST/PORT       PATH   SERVICES       PORT    TERMINATION',
        ...activeRoutes.map(r => 
          `${r.name.padEnd(12)}${r.host.padEnd(16)}       ${r.to.padEnd(14)}${r.port.padEnd(8)}${r.termination}`
        )
      )
    } else if (cleanCmd === 'oc get clusterversion') {
      response.push(
        'NAME      VERSION   AVAILABLE   PROGRESSING   SINCE   STATUS',
        'version   4.16.8    True        False         142d    Cluster version is 4.16.8'
      )
    } else if (cleanCmd.startsWith('oc adm cordon ')) {
      const nodeName = cmd.split(' ').pop() || ''
      let nodeFound = false
      setNodes(prev => prev.map(n => {
        if (n.name === nodeName || n.name.startsWith(nodeName)) {
          nodeFound = true
          return { ...n, status: 'SchedulingDisabled' }
        }
        return n
      }))
      if (nodeFound) {
        response.push(`node/${nodeName} cordoned`)
      } else {
        response.push(`Error: node "${nodeName}" not found`)
      }
    } else if (cleanCmd.startsWith('oc adm uncordon ')) {
      const nodeName = cmd.split(' ').pop() || ''
      let nodeFound = false
      setNodes(prev => prev.map(n => {
        if (n.name === nodeName || n.name.startsWith(nodeName)) {
          nodeFound = true
          return { ...n, status: 'Ready' }
        }
        return n
      }))
      if (nodeFound) {
        response.push(`node/${nodeName} uncordoned`)
      } else {
        response.push(`Error: node "${nodeName}" not found`)
      }
    } else {
      response.push(`command not found: "${cmd}". Type "help" for options.`)
    }

    setTerminalHistory(prev => [...prev, ...response, ''])
    setTerminalInput('')
  }

  // Namespace selector helper
  const namespaces = ['all-namespaces', 'sbi-banking-prod', 'sbi-card-prod', 'openshift-operators']

  // Filter lists based on Search & Namespace
  const filteredNodes = nodes.filter(n => n.name.includes(searchQuery))
  const filteredPods = pods.filter(p => {
    const nsMatch = selectedNamespace === 'all-namespaces' || p.namespace === selectedNamespace
    const queryMatch = p.name.includes(searchQuery) || p.namespace.includes(searchQuery)
    return nsMatch && queryMatch
  })
  const filteredServices = services.filter(s => {
    const nsMatch = selectedNamespace === 'all-namespaces' || s.namespace === selectedNamespace
    const queryMatch = s.name.includes(searchQuery)
    return nsMatch && queryMatch
  })
  const filteredRoutes = routes.filter(r => {
    const nsMatch = selectedNamespace === 'all-namespaces' || r.namespace === selectedNamespace
    const queryMatch = r.name.includes(searchQuery)
    return nsMatch && queryMatch
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', background: 'var(--bg-main)', color: 'var(--text-main)', overflow: 'hidden' }}>
      
      {/* ── TOP NAV BAR ── */}
      <header className="top-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* OpenShift Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#EE0000" />
              <path d="M2 17L12 22L22 17L12 14.5L2 17Z" fill="#EE0000" opacity="0.85" />
              <path d="M2 12L12 17L22 12L12 9.5L2 12Z" fill="#EE0000" opacity="0.7" />
            </svg>
            <span style={{ fontFamily: 'Red Hat Display', fontWeight: 900, fontSize: 15, letterSpacing: '-0.02em', color: '#fff' }}>
              redhat <span style={{ fontWeight: 400 }}>OpenShift</span>
            </span>
          </div>
          <span style={{ height: 16, width: 1, background: '#444', margin: '0 8px' }} />
          {/* Perspective Selector */}
          <select 
            value={perspective} 
            onChange={e => setPerspective(e.target.value as 'Admin' | 'Dev')}
            style={{ background: '#25272a', border: '1px solid #444', color: '#fff', fontSize: 12, padding: '4px 8px', borderRadius: 4, fontWeight: 700, outline: 'none' }}
          >
            <option value="Admin">Administrator</option>
            <option value="Dev">Developer</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Namespace Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, color: '#aaa', fontWeight: 700, textTransform: 'uppercase' }}>Project:</span>
            <select
              value={selectedNamespace}
              onChange={e => setSelectedNamespace(e.target.value)}
              style={{ background: '#25272a', border: '1px solid #444', color: '#fff', fontSize: 12, padding: '4px 12px', borderRadius: 4, outline: 'none', fontWeight: 500 }}
            >
              {namespaces.map(ns => (
                <option key={ns} value={ns}>{ns}</option>
              ))}
            </select>
          </div>
          
          <span style={{ fontSize: 12, color: '#999', fontWeight: 600 }}>SBI-OCP-PROD-01</span>
        </div>
      </header>

      {/* ── LAYOUT ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* ── SIDEBAR NAV ── */}
        <nav className="sidebar-nav">
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '10px 20px 6px' }}>
            Console Navigation
          </div>
          
          <button 
            onClick={() => setActiveTab('Overview')}
            className={`side-item ${activeTab === 'Overview' ? 'active' : ''}`}
          >
            📊 Overview
          </button>
          
          {perspective === 'Admin' && (
            <>
              <button 
                onClick={() => setActiveTab('Compute')}
                className={`side-item ${activeTab === 'Compute' ? 'active' : ''}`}
              >
                🧱 Compute (Nodes)
              </button>
            </>
          )}

          <button 
            onClick={() => setActiveTab('Workloads')}
            className={`side-item ${activeTab === 'Workloads' ? 'active' : ''}`}
          >
            📦 Workloads (Pods)
          </button>
          
          <button 
            onClick={() => setActiveTab('Networking')}
            className={`side-item ${activeTab === 'Networking' ? 'active' : ''}`}
          >
            🌐 Networking (Routes)
          </button>
          
          <button 
            onClick={() => setActiveTab('Storage')}
            className={`side-item ${activeTab === 'Storage' ? 'active' : ''}`}
          >
            💾 Storage Classes
          </button>
          
          <button 
            onClick={() => setActiveTab('Terminal')}
            className={`side-item ${activeTab === 'Terminal' ? 'active' : ''}`}
          >
            💻 Terminal (oc CLI)
          </button>

          {editingResource && (
            <button 
              onClick={() => setActiveTab('YAML')}
              className={`side-item ${activeTab === 'YAML' ? 'active' : ''}`}
            >
              📝 YAML Editor ({editingResource.name.slice(0, 12)}...)
            </button>
          )}
        </nav>

        {/* ── MAIN CONTENT AREA ── */}
        <main className="main-content">
          
          {/* OVERVIEW PANEL */}
          {activeTab === 'Overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div>
                <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Cluster Overview</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Enterprise OpenShift Container Platform health and resource status</p>
              </div>

              {/* Status and Details Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                {/* Status Card */}
                <div className="card-panel">
                  <h3 className="card-title">Cluster Status</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13.5 }}>Cluster Health</span>
                      <span className="status-badge ok">Healthy</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13.5 }}>Control Plane</span>
                      <span style={{ color: 'var(--pf-global--success-color--100)', fontWeight: 600 }}>Active (3/3 Ready)</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13.5 }}>Cluster Operators</span>
                      <span style={{ color: 'var(--pf-global--success-color--100)', fontWeight: 600 }}>34 / 34 Available</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13.5 }}>API Server</span>
                      <span style={{ color: 'var(--primary-color)', fontFamily: 'monospace', fontSize: 12 }}>https://api.sbi-ocp.bank.in:6443</span>
                    </div>
                  </div>
                </div>

                {/* Details Card */}
                <div className="card-panel">
                  <h3 className="card-title">Details</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Provider</span>
                      <span>Bare Metal (Sovereign Bank Platform)</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Version</span>
                      <strong>4.16.8</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Channel</span>
                      <span>stable-4.16</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Cluster ID</span>
                      <span style={{ fontFamily: 'monospace', fontSize: 12 }}>f381b20c-08dc-4f38-8978-c433a248bac9</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Resource Utilization Graphs */}
              <div className="card-panel">
                <h3 className="card-title">Cluster Capacity Utilization</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, marginTop: 10 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span>CPU Utilization</span>
                      <strong>{cpuUsage}%</strong>
                    </div>
                    <div style={{ height: 8, background: '#88888822', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${cpuUsage}%`, height: '100%', background: 'var(--primary-color)', transition: 'width 0.4s ease' }} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>32 of 96 Cores used</span>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span>Memory Utilization</span>
                      <strong>{memUsage}%</strong>
                    </div>
                    <div style={{ height: 8, background: '#88888822', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${memUsage}%`, height: '100%', background: 'var(--pf-global--warning-color--100)', transition: 'width 0.4s ease' }} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>262 GiB of 384 GiB used</span>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span>Storage Used</span>
                      <strong>42%</strong>
                    </div>
                    <div style={{ height: 8, background: '#88888822', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: '42%', height: '100%', background: 'var(--pf-global--success-color--100)' }} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>2.6 TiB of 6.2 TiB CephFS used</span>
                  </div>
                </div>
              </div>

              {/* Cluster Inventory Grid */}
              <div className="card-panel">
                <h3 className="card-title">Inventory</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginTop: 10 }}>
                  <div className="inv-item" onClick={() => setActiveTab('Compute')}>
                    <span className="inv-num">{nodes.length}</span>
                    <span className="inv-label">Nodes</span>
                  </div>
                  <div className="inv-item" onClick={() => setActiveTab('Workloads')}>
                    <span className="inv-num">{pods.length}</span>
                    <span className="inv-label">Pods</span>
                  </div>
                  <div className="inv-item" onClick={() => setActiveTab('Networking')}>
                    <span className="inv-num">{services.length}</span>
                    <span className="inv-label">Services</span>
                  </div>
                  <div className="inv-item" onClick={() => setActiveTab('Networking')}>
                    <span className="inv-num">{routes.length}</span>
                    <span className="inv-label">Routes</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* COMPUTE (NODES) TAB */}
          {activeTab === 'Compute' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 22, fontWeight: 700 }}>Nodes</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Cluster machine infrastructure management and scheduling control</p>
                </div>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter nodes..."
                  className="search-input"
                  style={{ width: 260, padding: '8px 14px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 6, color: 'var(--text-main)', outline: 'none' }}
                />
              </div>

              <div className="card-panel" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="console-table">
                  <thead>
                    <tr>
                      <th>Node Name</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>CPU</th>
                      <th>Memory</th>
                      <th>Pods</th>
                      <th>IP Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredNodes.map(n => (
                      <tr key={n.name}>
                        <td><strong>{n.name}</strong></td>
                        <td><span style={{ background: '#4442', border: '1px solid #7774', padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{n.role}</span></td>
                        <td>
                          <span className={`status-badge ${n.status === 'Ready' ? 'ok' : n.status === 'NotReady' ? 'crit' : 'warn'}`}>
                            {n.status}
                          </span>
                        </td>
                        <td>{n.cpu}</td>
                        <td>{n.memory}</td>
                        <td>{n.pods}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{n.ip}</td>
                        <td>
                          <button 
                            onClick={() => openYamlEditor('Node', n.name, `apiVersion: v1\nkind: Node\nmetadata:\n  name: ${n.name}\n  labels:\n    kubernetes.io/hostname: ${n.name}\n    node-role.kubernetes.io/${n.role}: ""\nspec:\n  unschedulable: ${n.status === 'SchedulingDisabled'}\nstatus:\n  addresses:\n  - address: ${n.ip}\n    type: InternalIP\n  nodeInfo:\n    kubeletVersion: ${n.version}\n`)}
                            className="action-btn"
                          >
                            Edit YAML
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WORKLOADS (PODS) TAB */}
          {activeTab === 'Workloads' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 22, fontWeight: 700 }}>Pods</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Runtime application pods operating across projects</p>
                </div>
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter pods..."
                  className="search-input"
                  style={{ width: 260, padding: '8px 14px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 6, color: 'var(--text-main)', outline: 'none' }}
                />
              </div>

              <div className="card-panel" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="console-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Project</th>
                      <th>Status</th>
                      <th>Restarts</th>
                      <th>CPU</th>
                      <th>Memory</th>
                      <th>IP Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPods.map(p => (
                      <tr key={p.name}>
                        <td><strong>{p.name}</strong></td>
                        <td><span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{p.namespace}</span></td>
                        <td><span className="status-badge ok">{p.status}</span></td>
                        <td>{p.restarts}</td>
                        <td>{p.cpu}</td>
                        <td>{p.memory}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.ip}</td>
                        <td>
                          <button 
                            onClick={() => openYamlEditor('Pod', p.name, `apiVersion: v1\nkind: Pod\nmetadata:\n  name: ${p.name}\n  namespace: ${p.namespace}\nspec:\n  containers:\n  - name: app\n    image: quay.io/sbi-banking/retail-web:latest\n    resources:\n      requests:\n        cpu: ${p.cpu}\n        memory: ${p.memory}\nstatus:\n  podIP: ${p.ip}\n  phase: ${p.status}\n`)}
                            className="action-btn"
                          >
                            Edit YAML
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* NETWORKING (SERVICES & ROUTES) TAB */}
          {activeTab === 'Networking' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 22, fontWeight: 700 }}>Networking</h2>
                
                {/* Services Section */}
                <div className="card-panel">
                  <h3 className="card-title">Services</h3>
                  <table className="console-table" style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Service Name</th>
                        <th>Project</th>
                        <th>Type</th>
                        <th>Cluster IP</th>
                        <th>Ports</th>
                        <th>Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredServices.map(s => (
                        <tr key={s.name}>
                          <td><strong>{s.name}</strong></td>
                          <td><span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{s.namespace}</span></td>
                          <td>{s.type}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.clusterIP}</td>
                          <td>{s.ports}</td>
                          <td>{s.age}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Routes Section */}
                <div className="card-panel">
                  <h3 className="card-title">Routes</h3>
                  <table className="console-table" style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Route Name</th>
                        <th>Project</th>
                        <th>Exposed Hostname</th>
                        <th>Target Service</th>
                        <th>Port</th>
                        <th>Security</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRoutes.map(r => (
                        <tr key={r.name}>
                          <td><strong>{r.name}</strong></td>
                          <td><span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{r.namespace}</span></td>
                          <td><a href={`https://${r.host}`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'none' }}>{r.host}</a></td>
                          <td>{r.to}</td>
                          <td>{r.port}</td>
                          <td>
                            <span style={{ background: '#0066cc22', color: 'var(--primary-color)', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                              {r.termination} TLS
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STORAGE TAB */}
          {activeTab === 'Storage' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 22, fontWeight: 700 }}>Storage Classes</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Configured storage classes and replication backends</p>
              </div>

              <div className="card-panel" style={{ padding: 0, overflow: 'hidden' }}>
                <table className="console-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Provisioner</th>
                      <th>Reclaim Policy</th>
                      <th>Volume Binding Mode</th>
                      <th>Default</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>ocs-storagecluster-ceph-rbd</strong></td>
                      <td>openshift-storage.rbd.csi.ceph.com</td>
                      <td>Delete</td>
                      <td>Immediate</td>
                      <td><span style={{ color: 'var(--pf-global--success-color--100)', fontWeight: 700 }}>Yes (default)</span></td>
                      <td><span className="status-badge ok">Active</span></td>
                    </tr>
                    <tr>
                      <td><strong>ocs-storagecluster-cephfs</strong></td>
                      <td>openshift-storage.cephfs.csi.ceph.com</td>
                      <td>Delete</td>
                      <td>Immediate</td>
                      <td>No</td>
                      <td><span className="status-badge ok">Active</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* YAML EDITOR TAB */}
          {activeTab === 'YAML' && editingResource && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 20, fontWeight: 700 }}>Edit {editingResource.type}: {editingResource.name}</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Modify resource definition specifications directly</p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button 
                    onClick={() => {
                      setEditingResource(null)
                      setActiveTab(editingResource.type === 'Node' ? 'Compute' : 'Workloads')
                    }}
                    className="action-btn"
                    style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-main)' }}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveYaml}
                    className="action-btn"
                    style={{ background: 'var(--primary-color)', color: '#fff', border: 'none' }}
                  >
                    Save &amp; Apply
                  </button>
                </div>
              </div>

              <div style={{ flex: 1, minHeight: '400px', background: '#0b0c0e', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
                <textarea
                  value={yamlContent}
                  onChange={e => setYamlContent(e.target.value)}
                  style={{
                    width: '100%',
                    height: '100%',
                    background: 'transparent',
                    border: 'none',
                    color: '#a9b2c3',
                    fontFamily: 'monospace',
                    fontSize: 13,
                    padding: 20,
                    resize: 'none',
                    outline: 'none',
                    lineHeight: '1.6'
                  }}
                />
              </div>
            </div>
          )}

          {/* CLI TERMINAL TAB */}
          {activeTab === 'Terminal' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
              <div>
                <h2 style={{ fontFamily: 'Red Hat Display', fontSize: 20, fontWeight: 700 }}>Interactive oc CLI Terminal</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Execute commands against the sovereign cluster APIs directly</p>
              </div>

              <div 
                style={{ 
                  flex: 1, 
                  background: '#040608', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: 8, 
                  padding: 20, 
                  overflowY: 'auto', 
                  minHeight: '380px',
                  fontFamily: 'monospace', 
                  fontSize: 13.5, 
                  color: '#10b981', // green terminal output
                  lineHeight: '1.5'
                }}
              >
                {terminalHistory.map((line, idx) => (
                  <div key={idx} style={{ whiteSpace: 'pre-wrap', minHeight: '1.2em' }}>{line}</div>
                ))}
                <div ref={terminalEndRef} />
              </div>

              <form onSubmit={handleTerminalSubmit} style={{ display: 'flex', gap: 10 }}>
                <span style={{ fontFamily: 'monospace', fontSize: 15, alignSelf: 'center', color: '#10b981', fontWeight: 'bold' }}>$</span>
                <input
                  type="text"
                  value={terminalInput}
                  onChange={e => setTerminalInput(e.target.value)}
                  placeholder="oc get nodes..."
                  style={{
                    flex: 1,
                    background: '#040608',
                    border: '1px solid var(--border-color)',
                    borderRadius: 6,
                    color: '#fff',
                    fontFamily: 'monospace',
                    fontSize: 14,
                    padding: '12px 16px',
                    outline: 'none'
                  }}
                />
                <button 
                  type="submit"
                  className="action-btn"
                  style={{ background: '#10b981', color: '#040608', border: 'none', fontWeight: 'bold' }}
                >
                  Execute
                </button>
              </form>
            </div>
          )}

        </main>
      </div>

      {/* Styled Embed CSS */}
      <style>{`
        .side-item {
          width: 100%;
          text-align: left;
          background: transparent;
          border: none;
          color: var(--text-muted);
          padding: 10px 20px;
          font-size: 13.5px;
          cursor: pointer;
          font-weight: 500;
          transition: all 0.15s ease;
          border-left: 3px solid transparent;
        }
        .side-item:hover {
          background-color: var(--hover-sidebar);
          color: var(--text-main);
        }
        .side-item.active {
          background-color: var(--active-sidebar);
          color: var(--primary-color);
          border-left-color: var(--primary-color);
          font-weight: 700;
        }
        .card-panel {
          background-color: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 20px;
          box-shadow: var(--shadow);
        }
        .card-title {
          font-family: 'Red Hat Display', sans-serif;
          font-size: 14px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin-bottom: 16px;
        }
        .status-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .status-badge.ok {
          background: rgba(63, 156, 53, 0.15);
          color: var(--pf-global--success-color--100);
        }
        .status-badge.warn {
          background: rgba(240, 171, 0, 0.15);
          color: var(--pf-global--warning-color--100);
        }
        .status-badge.crit {
          background: rgba(201, 25, 11, 0.15);
          color: var(--pf-global--danger-color--100);
        }
        .inv-item {
          background-color: var(--bg-main);
          border: 1px solid var(--border-color);
          border-radius: 6px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          transition: border-color 0.2s ease;
        }
        .inv-item:hover {
          border-color: var(--primary-color);
        }
        .inv-num {
          font-family: 'Red Hat Display', sans-serif;
          font-size: 24px;
          font-weight: 800;
          color: var(--primary-color);
        }
        .inv-label {
          font-size: 11px;
          color: var(--text-muted);
          text-transform: uppercase;
          font-weight: 700;
          margin-top: 4px;
        }
        .console-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
          text-align: left;
        }
        .console-table th {
          background-color: var(--bg-sidebar);
          padding: 12px 16px;
          font-weight: 700;
          color: var(--text-muted);
          border-bottom: 1px solid var(--border-color);
          font-family: 'Red Hat Display', sans-serif;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .console-table td {
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
        }
        .console-table tr:hover td {
          background-color: var(--hover-sidebar);
        }
        .action-btn {
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          background: transparent;
          border: 1px solid var(--border-color);
          color: var(--text-main);
          transition: all 0.15s ease;
        }
        .action-btn:hover {
          background: var(--primary-color);
          border-color: var(--primary-color);
          color: #fff;
        }
      `}</style>
    </div>
  )
}
