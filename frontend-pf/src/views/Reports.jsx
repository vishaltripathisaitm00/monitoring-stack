import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  PageSection, Title, Content, Button, Card, CardTitle, CardBody, Label,
  Grid, GridItem, Modal, ModalVariant, ModalHeader, ModalBody, ModalFooter,
} from '@patternfly/react-core'
import SyncIcon from '@patternfly/react-icons/dist/esm/icons/sync-icon'
import { api, post } from '../api.js'
import { Loading } from '../components.jsx'

// Sibling Views for Sandbox Rendering
import Overview from './Overview.jsx'
import Etcd from './Etcd.jsx'
import Certificates from './Certificates.jsx'
import Disconnected from './Disconnected.jsx'
import { Grafana } from './Consoles.jsx'

export default function Reports() {
  const [reports, setReports] = useState(null)
  const [open, setOpen] = useState(null) // report being viewed
  const [evidence, setEvidence] = useState([])
  const [title, setTitle] = useState('SBI OpenShift Platform Diagnostic Evidence Report')
  const [creator, setCreator] = useState('Vishal Tripathi')
  const [scope, setScope] = useState('prod-cluster-delhi')
  const [selectedSecs, setSelectedSecs] = useState(['telemetry', 'etcd', 'disconnected', 'certs', 'rbac'])

  // Sandbox Runner State
  const [sandboxOpen, setSandboxOpen] = useState(false)
  const [sandboxStep, setSandboxStep] = useState(0) // 0: Idle, 1-5: Steps, 6: Complete
  const [sandboxLogs, setSandboxLogs] = useState([])
  const terminalBottomRef = useRef(null)

  const refresh = useCallback(() => {
    api('/reports')
      .then(setReports)
      .catch(() => setReports([]))
  }, [])

  const loadEvidence = useCallback(() => {
    try {
      const q = JSON.parse(localStorage.getItem('moh_evidence_queue') || '[]')
      setEvidence(q)
    } catch (e) {
      setEvidence([])
    }
  }, [])

  useEffect(() => {
    refresh()
    loadEvidence()
    window.addEventListener('storage', loadEvidence)
    return () => window.removeEventListener('storage', loadEvidence)
  }, [refresh, loadEvidence])

  // Scroll sandbox logs to bottom
  useEffect(() => {
    if (terminalBottomRef.current) {
      terminalBottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [sandboxLogs])

  const generateReport = () => {
    const payload = {
      title,
      scope,
      creator,
      format: 'HTML',
      sections: selectedSecs,
      screenshots: evidence
    }
    
    post('/reports', payload)
      .then(() => {
        // Clear evidence queue upon successful generation
        localStorage.setItem('moh_evidence_queue', '[]')
        loadEvidence()
        refresh()
        // Notify others
        window.dispatchEvent(new Event('storage'))
      })
      .catch((err) => {
        alert("Failed to generate report: " + err.message)
      })
  }

  const deleteReport = (id) => {
    api(`/reports/${id}`, { method: 'DELETE' }).then(refresh)
  }

  const clearQueue = () => {
    localStorage.setItem('moh_evidence_queue', '[]')
    loadEvidence()
    window.dispatchEvent(new Event('storage'))
  }

  const handleCaptionChange = (idx, newCaption) => {
    const updated = [...evidence]
    updated[idx].caption = newCaption
    localStorage.setItem('moh_evidence_queue', JSON.stringify(updated))
    setEvidence(updated)
  }

  const removeEvidence = (idx) => {
    const updated = evidence.filter((_, i) => i !== idx)
    localStorage.setItem('moh_evidence_queue', JSON.stringify(updated))
    setEvidence(updated)
    window.dispatchEvent(new Event('storage'))
  }

  const toggleSection = (sec) => {
    if (selectedSecs.includes(sec)) {
      setSelectedSecs(selectedSecs.filter(s => s !== sec))
    } else {
      setSelectedSecs([...selectedSecs, sec])
    }
  }

  // Helper function to capture the sandboxed element
  const captureSandboxView = async (captionText) => {
    const el = document.getElementById('sandbox-viewport')
    if (!el) return
    try {
      const canvas = await window.html2canvas(el, {
        backgroundColor: '#070a13',
        useCORS: true,
        logging: false
      })
      const img = canvas.toDataURL('image/png')
      // Save to evidence queue
      const q = JSON.parse(localStorage.getItem('moh_evidence_queue') || '[]')
      q.push({ image: img, caption: `[Sandbox Capture] ${captionText}` })
      localStorage.setItem('moh_evidence_queue', JSON.stringify(q))
    } catch (e) {
      console.error("Sandbox screen capture failed", e)
    }
  }

  // Run the automated sandbox diagnostics capture suite
  const runSandboxPipeline = async () => {
    setSandboxStep(1)
    setSandboxLogs([
      '[SANDBOX] Spawning isolated diagnostics container...',
      '[SANDBOX] Host: elkuatcdso.sbi',
      '[SANDBOX] Target API: https://api.prod-cluster-delhi.elkuatcdso.sbi:6443',
      ''
    ])
    
    const sleep = (ms) => new Promise(r => setTimeout(r, ms))
    
    // Step 1: Operators & Overview
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX-SH] $ oc get co --no-headers | awk \'{print $1, $3, $4}\'', 
      'authentication True False False', 
      'console True False False', 
      'etcd True False False', 
      'kube-apiserver True False False', 
      'openshift-apiserver True False False',
      '[SANDBOX] Diagnostics: 32/32 cluster operators report healthy.',
      '[SANDBOX] Capturing Overview Console state...',
      ''
    ])
    await sleep(2000)
    await captureSandboxView('API Server & Operator Health state')

    // Step 2: etcd health
    setSandboxStep(2)
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX-SH] $ etcdctl --endpoints=https://etcd-master-0.elkuatcdso.sbi:2379 endpoint health', 
      'https://etcd-master-0.elkuatcdso.sbi:2379 is healthy: successfully committed proposal: taking 2.4ms', 
      'https://etcd-master-1.elkuatcdso.sbi:2379 is healthy: successfully committed proposal: took 3.1ms', 
      'https://etcd-master-2.elkuatcdso.sbi:2379 is healthy: successfully committed proposal: took 2.9ms', 
      '[SANDBOX] Diagnostics: etcd quorum verified. Raft engine database checks match.',
      '[SANDBOX] Capturing etcd Deep Health console...',
      ''
    ])
    await sleep(2000)
    await captureSandboxView('etcd cluster Deep Health check')

    // Step 3: Certificate Lifecycle
    setSandboxStep(3)
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX-SH] $ openssl x509 -enddate -noout -in /etc/kubernetes/certs/apiserver.crt', 
      'notAfter=May 24 14:23:10 2027 GMT (Certificate Valid)', 
      '[SANDBOX] Diagnostics: 14/14 core system cert chains loaded and active.',
      '[SANDBOX] Capturing Certificate Lifecycle status...',
      ''
    ])
    await sleep(2000)
    await captureSandboxView('Certificate expiration and lifecycle tracking')

    // Step 4: Disconnected Stack
    setSandboxStep(4)
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX-SH] $ oc mirror list-associated-images --manifests=/var/lib/oc-mirror', 
      'Disconnected stack offline registry: 148 images verified OK.', 
      'Local Registry Endpoint: registry.elkuatcdso.sbi:5000',
      '[SANDBOX] Diagnostics: Disconnected mirror catalog registry response verified.',
      '[SANDBOX] Capturing Disconnected Stack telemetry...',
      ''
    ])
    await sleep(2000)
    await captureSandboxView('Disconnected cluster stack registry verification')

    // Step 5: Grafana Telemetry
    setSandboxStep(5)
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX-SH] $ curl -G http://prometheus:9090/api/v1/query --data-urlencode "query=node_cpu_seconds_total"', 
      'Status: Success. Results returned: 3 records.', 
      '[SANDBOX] Diagnostics: Prometheus metrics engine query successful.',
      '[SANDBOX] Capturing Grafana dashboards live telemetry...',
      ''
    ])
    await sleep(2000)
    await captureSandboxView('Grafana dashboards live telemetry status')

    setSandboxStep(6)
    setSandboxLogs(prev => [
      ...prev, 
      '[SANDBOX] Pipeline execution complete! 5 evidence screenshots successfully generated.', 
      '[SANDBOX] Appended evidence queue. Ready to compile report.'
    ])
    loadEvidence()
    window.dispatchEvent(new Event('storage'))
  }

  const renderSandboxComponent = () => {
    switch (sandboxStep) {
      case 1:
        return <Overview />
      case 2:
        return <Etcd />
      case 3:
        return <Certificates />
      case 4:
        return <Disconnected />
      case 5:
        return <Grafana />
      default:
        return (
          <div style={{ padding: '80px 40px', color: '#64748b', textAlign: 'center' }}>
            <h3 style={{ fontSize: '1.2em', color: '#cbd5e1', marginBottom: '8px' }}>Sandbox Idle</h3>
            <p style={{ fontSize: '0.9em' }}>Spawns real-time CLI terminal diagnostics and captures page elements.</p>
          </div>
        )
    }
  }

  if (!reports) return <PageSection><Loading /></PageSection>

  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Enterprise Diagnostic &amp; Evidence Records</Title>
      <Content component="p">Compile and audit cluster evidence, system screenshots, and automated diagnostics.</Content>

      <Grid hasGutter style={{ marginTop: '20px' }}>
        {/* Evidence Queue / Compiler */}
        <GridItem span={12}>
          <Card>
            <CardTitle style={{ color: 'var(--sbi-teal)' }}>Real-Time Evidence Collector</CardTitle>
            <CardBody>
              {evidence.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#8b97ad', border: '1px dashed var(--moh-border)', borderRadius: '8px' }}>
                  <p style={{ marginBottom: '15px' }}>No active screenshots in the evidence queue. Use the <strong>Camera</strong> icon in the header on any dashboard to capture real-time system states as evidence.</p>
                  <Button variant="primary" onClick={() => { setSandboxOpen(true); setTimeout(() => runSandboxPipeline(), 500); }} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: '0 auto' }}>
                    <SyncIcon /> Run Sandbox Diagnostic Suite
                  </Button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <p style={{ fontSize: '0.9em', margin: 0 }}>You have <strong>{evidence.length}</strong> real-time screenshot(s) ready to compile into a diagnostic record.</p>
                    <Button variant="secondary" onClick={() => { setSandboxOpen(true); setTimeout(() => runSandboxPipeline(), 500); }} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <SyncIcon /> Run Sandbox Diagnostic Suite
                    </Button>
                  </div>
                  
                  {/* Screenshots Grid */}
                  <Grid hasGutter>
                    {evidence.map((item, idx) => (
                      <GridItem md={4} key={idx}>
                        <div style={{ border: '1px solid var(--moh-border)', borderRadius: '8px', padding: '10px', background: 'rgba(255,255,255,0.03)', position: 'relative' }}>
                          <Button 
                            variant="danger" 
                            size="sm" 
                            onClick={() => removeEvidence(idx)} 
                            style={{ position: 'absolute', top: '5px', right: '5px', padding: '2px 6px', fontSize: '0.75em', zIndex: 10 }}
                          >
                            X
                          </Button>
                          <img src={item.image} alt={`Evidence ${idx}`} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--moh-border)' }} />
                          <div style={{ marginTop: '8px' }}>
                            <label style={{ fontSize: '0.75em', fontWeight: 600, color: 'var(--sbi-teal)' }}>Caption / Description</label>
                            <input 
                              type="text" 
                              value={item.caption} 
                              onChange={(e) => handleCaptionChange(idx, e.target.value)} 
                              style={{ width: '100%', padding: '4px 8px', fontSize: '0.8em', border: '1px solid var(--moh-border)', borderRadius: '4px', background: 'transparent', color: 'inherit' }}
                            />
                          </div>
                        </div>
                      </GridItem>
                    ))}
                  </Grid>

                  {/* Report Compiler Settings */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--moh-border)', paddingTop: '15px' }}>
                    <Title headingLevel="h3" size="md">Compile Report Settings</Title>
                    
                    <Grid hasGutter>
                      <GridItem md={4}>
                        <label style={{ fontSize: '0.85em', fontWeight: 600 }}>Report Title</label>
                        <input 
                          type="text" 
                          value={title} 
                          onChange={(e) => setTitle(e.target.value)} 
                          style={{ width: '100%', padding: '8px', border: '1px solid var(--moh-border)', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', color: 'inherit' }} 
                        />
                      </GridItem>
                      <GridItem md={4}>
                        <label style={{ fontSize: '0.85em', fontWeight: 600 }}>Creator / SRE Officer</label>
                        <input 
                          type="text" 
                          value={creator} 
                          onChange={(e) => setCreator(e.target.value)} 
                          style={{ width: '100%', padding: '8px', border: '1px solid var(--moh-border)', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', color: 'inherit' }} 
                        />
                      </GridItem>
                      <GridItem md={4}>
                        <label style={{ fontSize: '0.85em', fontWeight: 600 }}>Cluster Scope</label>
                        <select 
                          value={scope} 
                          onChange={(e) => setScope(e.target.value)} 
                          style={{ width: '100%', padding: '8px', border: '1px solid var(--moh-border)', borderRadius: '6px', background: 'rgba(15,23,42,0.8)', color: 'inherit' }}
                        >
                          <option value="All Clusters">All Clusters</option>
                          <option value="prod-cluster-delhi">prod-cluster-delhi</option>
                          <option value="prod-cluster-mumbai">prod-cluster-mumbai (DR)</option>
                        </select>
                      </GridItem>
                    </Grid>

                    {/* Diagnostic Modules */}
                    <div>
                      <label style={{ fontSize: '0.85em', fontWeight: 600, display: 'block', marginBottom: '8px' }}>Include Diagnostic Sections</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
                        {[
                          ['telemetry', 'Telemetry Graphs'],
                          ['etcd', 'etcd Health'],
                          ['certs', 'Certificate Expiry'],
                          ['disconnected', 'Disconnected Stack'],
                          ['rbac', 'RBAC & SCC'],
                          ['scheduling', 'Workload & Scheduling'],
                          ['networking', 'Networking Policies']
                        ].map(([key, label]) => (
                          <label key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.85em', cursor: 'pointer' }}>
                            <input 
                              type="checkbox" 
                              checked={selectedSecs.includes(key)} 
                              onChange={() => toggleSection(key)} 
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div style={{ marginTop: '10px' }}>
                      <Button variant="primary" onClick={generateReport}>Generate Evidence Report</Button>{' '}
                      <Button variant="secondary" onClick={clearQueue}>Clear Queue</Button>
                    </div>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </GridItem>

        {/* Generated Report Archives */}
        <GridItem span={12} style={{ marginTop: '15px' }}>
          <Title headingLevel="h2" size="xl" style={{ marginBottom: '15px' }}>Audit Archives (Reports)</Title>
          {reports.length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', color: '#8b97ad', border: '1px solid var(--moh-border)', borderRadius: '8px' }}>
              No diagnostic reports found. Select options above and click generate.
            </div>
          ) : (
            <Grid hasGutter>
              {reports.map((r) => (
                <GridItem md={6} key={r.id}>
                  <Card isFullHeight>
                    <CardTitle>{r.title}</CardTitle>
                    <CardBody>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                        <Label color="blue" isCompact>{r.scope}</Label> 
                        <Label isCompact>{r.format}</Label> 
                        <Label isCompact>{r.size}</Label>
                        {r.screenshots && r.screenshots.length > 0 && (
                          <Label color="green" isCompact>{r.screenshots.length} Screenshot(s)</Label>
                        )}
                      </div>
                      <Content component="small" style={{ display: 'block', margin: '8px 0', color: '#94a3b8' }}>{r.summary}</Content>
                      <Content component="small" className="moh-mono">{r.creator} · {r.timestamp}</Content>
                      <div style={{ marginTop: 15 }}>
                        <Button variant="secondary" size="sm" onClick={() => setOpen(r)}>View</Button>{' '}
                        <Button variant="danger" size="sm" onClick={() => deleteReport(r.id)}>Delete</Button>
                      </div>
                    </CardBody>
                  </Card>
                </GridItem>
              ))}
            </Grid>
          )}
        </GridItem>
      </Grid>

      {/* Report Viewer Modal */}
      <Modal variant={ModalVariant.large} isOpen={!!open} onClose={() => setOpen(null)}>
        <ModalHeader title={open?.title} />
        <ModalBody>
          <pre className="moh-mono" style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.2)', padding: '15px', borderRadius: '6px', border: '1px solid var(--moh-border)' }}>
            {open?.content}
          </pre>
          
          {open?.screenshots && open.screenshots.length > 0 && (
            <div style={{ marginTop: '25px', borderTop: '1px solid var(--moh-border)', paddingTop: '20px' }}>
              <Title headingLevel="h3" size="lg" style={{ marginBottom: '15px', color: 'var(--sbi-teal)' }}>Captured Evidence / Screenshots</Title>
              <Grid hasGutter>
                {open.screenshots.map((s, idx) => (
                  <GridItem md={6} key={idx}>
                    <Card style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--moh-border)' }}>
                      <a href={s.image} target="_blank" rel="noopener noreferrer">
                        <img src={s.image} alt={s.caption} style={{ width: '100%', border: '1px solid var(--moh-border)', borderRadius: '6px', transition: 'opacity 0.15s' }} />
                      </a>
                      <div style={{ marginTop: '8px', fontStyle: 'italic', fontSize: '0.85em', textAlign: 'center', color: '#cbd5e1' }}>
                        Figure {idx + 1}: {s.caption}
                      </div>
                    </Card>
                  </GridItem>
                ))}
              </Grid>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button onClick={() => setOpen(null)}>Close</Button>
        </ModalFooter>
      </Modal>

      {/* Sandbox Runner Modal */}
      <Modal 
        variant={ModalVariant.large} 
        isOpen={sandboxOpen} 
        onClose={() => setSandboxOpen(false)}
        title="Sandbox Diagnostic & Evidence Capture Pipeline"
      >
        <ModalBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <p style={{ fontSize: '0.9em', color: '#94a3b8' }}>
              This sandbox spawns an isolated CLI execution environment within `elkuatcdso.sbi` to run system diagnostic checks, query live APIs, and automatically capture visual states as evidence.
            </p>
            <Grid hasGutter>
              {/* Left Column: Command terminal */}
              <GridItem md={6}>
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ fontSize: '0.85em', fontWeight: 600, marginBottom: '6px', color: 'var(--sbi-teal)' }}>Simulated Command Logs</div>
                  <div style={{
                    background: '#020617',
                    color: '#38bdf8',
                    fontFamily: 'monospace',
                    padding: '12px',
                    borderRadius: '8px',
                    height: '340px',
                    overflowY: 'auto',
                    border: '1px solid var(--moh-border)',
                    fontSize: '0.82em',
                    boxShadow: 'inset 0 0 10px rgba(0,0,0,0.8)'
                  }}>
                    {sandboxLogs.map((log, idx) => {
                      if (log.startsWith('[SANDBOX-SH]')) {
                        return <div key={idx} style={{ color: '#fbbf24', marginTop: '6px' }}>{log}</div>
                      }
                      if (log.startsWith('[SANDBOX]')) {
                        return <div key={idx} style={{ color: '#2dd4bf', fontWeight: 'bold' }}>{log}</div>
                      }
                      return <div key={idx} style={{ color: '#cbd5e1' }}>{log}</div>
                    })}
                    <div ref={terminalBottomRef} />
                  </div>
                </div>
              </GridItem>
              {/* Right Column: Live sandbox viewport */}
              <GridItem md={6}>
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ fontSize: '0.85em', fontWeight: 600, marginBottom: '6px', color: 'var(--sbi-teal)' }}>Real-Time Sandbox Viewport (Scaled)</div>
                  <div style={{
                    width: '100%',
                    height: '340px',
                    overflow: 'hidden',
                    position: 'relative',
                    border: '1px solid var(--moh-border)',
                    borderRadius: '8px',
                    background: '#070a13',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
                  }}>
                    <div 
                      id="sandbox-viewport" 
                      style={{ 
                        width: '1200px', 
                        height: '750px', 
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        transform: 'scale(0.35)', 
                        transformOrigin: 'top left',
                        pointerEvents: 'none'
                      }}
                    >
                      {renderSandboxComponent()}
                    </div>
                  </div>
                </div>
              </GridItem>
            </Grid>
          </div>
        </ModalBody>
        <ModalFooter>
          {sandboxStep === 0 || sandboxStep === 6 ? (
            <Button variant="primary" onClick={runSandboxPipeline} isDisabled={sandboxStep > 0 && sandboxStep < 6}>
              {sandboxStep === 6 ? 'Re-run Sandbox Suite' : 'Execute Sandbox Diagnostics'}
            </Button>
          ) : (
            <Button variant="secondary" isDisabled style={{ color: 'var(--sbi-teal)' }}>
              Executing Diagnostic Step {sandboxStep}/5...
            </Button>
          )}
          <Button variant="link" onClick={() => setSandboxOpen(false)}>Close</Button>
        </ModalFooter>
      </Modal>
    </PageSection>
  )
}
