import React, { useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Label, Card, CardTitle, CardBody, Alert } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { Kpi, Loading } from '../components.jsx'

export default function AiPlatform() {
  const [tab, setTab] = useState('overview')

  // In-memory state for AI Providers CRUD
  const [providers, setProviders] = useState([
    { id: 1, name: 'Sovereign vLLM', type: 'vLLM', endpoint: 'http://vllm-service.sbi-retail-llm.svc:8000/v1', model: 'llama-3-8b-instruct', status: 'Active' },
    { id: 2, name: 'OpenAI Enterprise Gateway', type: 'OpenAI', endpoint: 'https://gateway.sbi.in/v1', model: 'gpt-4o-azure', status: 'Active' },
    { id: 3, name: 'Local Ollama Sandbox', type: 'Ollama', endpoint: 'http://localhost:11434', model: 'codegemma', status: 'Inactive' },
  ])

  // In-memory state for Prompt Library CRUD
  const [prompts, setPrompts] = useState([
    { id: 1, name: 'SRE Log Analyzer', systemPrompt: 'Analyze the following Kubernetes events logs for anomalies. Highlight critical root causes.', author: 'sre-lead@sbi.in', category: 'Diagnostics' },
    { id: 2, name: 'YAML Security Auditor', systemPrompt: 'Audit the manifest for container privilege escalation, hostPath mounts, and missing limits.', author: 'security-ops@sbi.in', category: 'Security' },
  ])

  // In-memory state for Models Registry
  const [models, setModels] = useState([
    { name: 'llama-3-8b-instruct', version: 'v2.1', size: '15.6 GB', format: 'GGUF', status: 'Serving' },
    { name: 'granite-code-20b', version: 'v1.0', size: '38.4 GB', format: 'ONNX', status: 'Serving' },
    { name: 'bert-base-uncased', version: 'v1.4', size: '420 MB', format: 'PyTorch', status: 'Cached' },
  ])

  // In-memory state for AI Audit Logs
  const [aiAudits, setAiAudits] = useState([
    { timestamp: '2026-06-13 02:41:02', user: 'sre-admin@sbi.in', promptName: 'SRE Log Analyzer', tokens: 1420, cost: '$0.0042', status: 'Clean' },
    { timestamp: '2026-06-13 02:35:14', user: 'ops-user@sbi.in', promptName: 'YAML Security Auditor', tokens: 850, cost: '$0.0025', status: 'Clean' },
    { timestamp: '2026-06-13 01:10:45', user: 'dev-user@sbi.in', promptName: 'Custom Chat Query', tokens: 210, cost: '$0.0006', status: 'Policy Redacted' },
  ])

  // Form states
  const [newProvName, setNewProvName] = useState('')
  const [newProvType, setNewProvType] = useState('vLLM')
  const [newProvEndpoint, setNewProvEndpoint] = useState('')
  const [newProvModel, setNewProvModel] = useState('')
  const [showAddProv, setShowAddProv] = useState(false)

  const [newPromptName, setNewPromptName] = useState('')
  const [newPromptText, setNewPromptText] = useState('')
  const [newPromptCat, setNewPromptCat] = useState('Diagnostics')
  const [showAddPrompt, setShowAddPrompt] = useState(false)

  // Connection testing state
  const [testingId, setTestingId] = useState(null)
  const [testResults, setTestResults] = useState({})

  // Guardrail settings
  const [piiFilter, setPiiFilter] = useState(true)
  const [costCap, setCostCap] = useState(500)
  const [maxTokens, setMaxTokens] = useState(4096)

  // Actions
  const handleTestConnection = (id, name) => {
    setTestingId(id)
    setTimeout(() => {
      setTestingId(null)
      setTestResults(prev => ({ ...prev, [id]: 'success' }))
      setAiAudits(prev => [
        { timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19), user: 'sre-admin@sbi.in', promptName: `Connection Check: ${name}`, tokens: 0, cost: '$0.0000', status: 'Clean' },
        ...prev
      ])
    }, 1000)
  }

  const handleAddProvider = (e) => {
    e.preventDefault()
    if (!newProvName || !newProvEndpoint) return
    const newProv = {
      id: Date.now(),
      name: newProvName,
      type: newProvType,
      endpoint: newProvEndpoint,
      model: newProvModel || 'default',
      status: 'Active'
    }
    setProviders(prev => [...prev, newProv])
    setNewProvName('')
    setNewProvEndpoint('')
    setNewProvModel('')
    setShowAddProv(false)
  }

  const handleAddPrompt = (e) => {
    e.preventDefault()
    if (!newPromptName || !newPromptText) return
    const newPrompt = {
      id: Date.now(),
      name: newPromptName,
      systemPrompt: newPromptText,
      author: 'sre-admin@sbi.in',
      category: newPromptCat
    }
    setPrompts(prev => [...prev, newPrompt])
    setNewPromptName('')
    setNewPromptText('')
    setShowAddPrompt(false)
  }

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">AI Platform Center</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)', fontSize: '0.88rem' }}>
          Production-grade AI operations hub. Manage local LLM runtimes, API provider integration keys, prompt libraries, model registry caches, cost controls, and guardrail policies.
        </Content>

        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Overview</button>
          <button className={`moh-tab-btn ${tab === 'providers' ? 'active' : ''}`} onClick={() => setTab('providers')}>AI Providers</button>
          <button className={`moh-tab-btn ${tab === 'library' ? 'active' : ''}`} onClick={() => setTab('library')}>Prompt Library</button>
          <button className={`moh-tab-btn ${tab === 'models' ? 'active' : ''}`} onClick={() => setTab('models')}>Model Registry</button>
          <button className={`moh-tab-btn ${tab === 'guardrails' ? 'active' : ''}`} onClick={() => setTab('guardrails')}>Guardrails &amp; Costs</button>
          <button className={`moh-tab-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>Audit Logs</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)', padding: '20px 24px' }}>

        {/* 1. OVERVIEW SCREEN */}
        {tab === 'overview' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}>
                <Kpi value="8 NVIDIA A100s" label="Total Active GPUs" sub="Fleet Memory Util: 84%" accent="var(--sbi-teal)" />
              </GridItem>
              <GridItem md={4}>
                <Kpi value="1,890 tok/s" label="Token Generation Rate" sub="Serving latency p99: 42ms" accent="var(--state-ok)" />
              </GridItem>
              <GridItem md={4}>
                <Kpi value="99.98%" label="Inference Gateway Uptime" sub="Zero system outages" accent="var(--state-ok)" />
              </GridItem>
            </Grid>

            <Grid hasGutter>
              <GridItem md={8}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>AI Inference Gateway &amp; Run Status</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Active serving models:</span>
                        <b>llama-3-8b-instruct (2 replicas), granite-code-20b (1 replica)</b>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Local Vector Database target:</span>
                        <code style={{ fontSize: '0.86em' }}>milvus-cluster.sbi-retail-llm.svc:19530</code>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Security Audit Check:</span>
                        <Label color="green" isCompact>Guardrails Normal · No PII Leak Warnings</Label>
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                        <button className="pf-v6-c-button pf-m-primary" onClick={() => setTab('providers')} style={{ fontSize: '0.8rem' }}>
                          Manage Providers
                        </button>
                        <button className="pf-v6-c-button pf-m-secondary" onClick={() => setTab('guardrails')} style={{ fontSize: '0.8rem' }}>
                          Edit Safety Guardrails
                        </button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </GridItem>

              <GridItem md={4}>
                <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)', height: '100%' }}>
                  <CardTitle>GPU Fleet Status</CardTitle>
                  <CardBody style={{ fontSize: '0.82rem', color: 'var(--moh-text-muted)' }}>
                    <p style={{ marginBottom: 10 }}><b>GPU-01/02:</b> Active under vLLM runtime serving Llama-3.</p>
                    <p style={{ marginBottom: 10 }}><b>GPU-03:</b> Active under IBM Granite Triton engine.</p>
                    <p style={{ marginBottom: 10 }}><b>Avg Temp:</b> 61.4°C (Safe limit: 85°C).</p>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>
          </div>
        )}

        {/* 2. AI PROVIDERS SCREEN */}
        {tab === 'providers' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Title headingLevel="h3" size="lg">Connected AI Providers</Title>
              <button className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }} onClick={() => setShowAddProv(!showAddProv)}>
                {showAddProv ? 'Cancel' : '+ Onboard Provider'}
              </button>
            </div>

            {showAddProv && (
              <Card style={{ marginBottom: 20, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <CardBody>
                  <form onSubmit={handleAddProvider} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <Grid hasGutter>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Provider Name</label>
                          <input type="text" value={newProvName} onChange={e => setNewProvName(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="e.g. Anthropic Gateway" />
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>API Type</label>
                          <select value={newProvType} onChange={e => setNewProvType(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }}>
                            <option value="vLLM">vLLM</option>
                            <option value="OpenAI">OpenAI</option>
                            <option value="Anthropic">Anthropic</option>
                            <option value="Ollama">Ollama</option>
                          </select>
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Endpoint Base URL</label>
                          <input type="text" value={newProvEndpoint} onChange={e => setNewProvEndpoint(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="http://vllm.sbi.in:8000/v1" />
                        </div>
                      </GridItem>
                      <GridItem md={6}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Target Model Name</label>
                          <input type="text" value={newProvModel} onChange={e => setNewProvModel(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="llama-3-8b" />
                        </div>
                      </GridItem>
                    </Grid>
                    <div>
                      <button type="submit" className="pf-v6-c-button pf-m-primary" style={{ marginRight: 8, fontSize: '0.8rem' }}>Save Provider</button>
                      <button type="button" className="pf-v6-c-button pf-m-link" onClick={() => setShowAddProv(false)} style={{ fontSize: '0.8rem' }}>Cancel</button>
                    </div>
                  </form>
                </CardBody>
              </Card>
            )}

            <Table aria-label="providers" variant="compact">
              <Thead>
                <Tr>
                  <Th>Provider Name</Th>
                  <Th>Type</Th>
                  <Th>Endpoint URL</Th>
                  <Th>Default Model</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {providers.map(p => (
                  <Tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <Td><Label color="blue" isCompact>{p.type}</Label></Td>
                    <Td className="moh-mono" style={{ fontSize: '0.82rem' }}>{p.endpoint}</Td>
                    <Td className="moh-mono">{p.model}</Td>
                    <Td><Label color={p.status === 'Active' ? 'green' : 'grey'} isCompact>{p.status}</Label></Td>
                    <Td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem' }} onClick={() => handleTestConnection(p.id, p.name)} disabled={testingId === p.id}>
                          {testingId === p.id ? 'Testing...' : 'Test Connection'}
                        </button>
                        {testResults[p.id] === 'success' && <span style={{ color: 'var(--state-ok)', fontSize: '0.8rem', fontWeight: 800 }}>✓ Ready</span>}
                        <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem', color: 'var(--state-crit)' }} onClick={() => {
                          if (confirm(`Delete provider ${p.name}?`)) {
                            setProviders(prev => prev.filter(x => x.id !== p.id))
                          }
                        }}>Delete</button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 3. PROMPT LIBRARY SCREEN */}
        {tab === 'library' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Title headingLevel="h3" size="lg">Prompt &amp; Template Library</Title>
              <button className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }} onClick={() => setShowAddPrompt(!showAddPrompt)}>
                {showAddPrompt ? 'Cancel' : '+ Create Prompt'}
              </button>
            </div>

            {showAddPrompt && (
              <Card style={{ marginBottom: 20, background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                <CardBody>
                  <form onSubmit={handleAddPrompt} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Prompt Name</label>
                      <input type="text" value={newPromptName} onChange={e => setNewPromptName(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="e.g. GPU Temp Alert Resolver" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>System Instructions</label>
                      <textarea rows={4} value={newPromptText} onChange={e => setNewPromptText(e.target.value)} required style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} placeholder="Enter system instructions..." />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Category</label>
                      <select value={newPromptCat} onChange={e => setNewPromptCat(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }}>
                        <option value="Diagnostics">Diagnostics</option>
                        <option value="Security">Security</option>
                        <option value="Automation">Automation</option>
                      </select>
                    </div>
                    <div>
                      <button type="submit" className="pf-v6-c-button pf-m-primary" style={{ marginRight: 8, fontSize: '0.8rem' }}>Save Prompt</button>
                    </div>
                  </form>
                </CardBody>
              </Card>
            )}

            <Table aria-label="prompts" variant="compact">
              <Thead>
                <Tr>
                  <Th>Prompt Name</Th>
                  <Th>System Instructions</Th>
                  <Th>Author</Th>
                  <Th>Category</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {prompts.map(pr => (
                  <Tr key={pr.id}>
                    <td style={{ fontWeight: 600 }}>{pr.name}</td>
                    <Td style={{ fontSize: '0.8rem', color: 'var(--moh-text-muted)' }}><code>{pr.systemPrompt.substring(0, 75)}...</code></Td>
                    <Td>{pr.author}</Td>
                    <Td><Label color="purple" isCompact>{pr.category}</Label></Td>
                    <Td>
                      <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem', color: 'var(--state-crit)' }} onClick={() => {
                        setPrompts(prev => prev.filter(x => x.id !== pr.id))
                      }}>Delete</button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 4. MODEL REGISTRY SCREEN */}
        {tab === 'models' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Title headingLevel="h3" size="lg">Cached LLM Models</Title>
              <button className="pf-v6-c-button pf-m-secondary" style={{ fontSize: '0.8rem' }} onClick={() => {
                const name = prompt("Enter model registry path (HuggingFace / Local URL):")
                if (name) {
                  setModels(prev => [...prev, { name: name.split('/').pop(), version: 'v1.0', size: '12.4 GB', format: 'ONNX', status: 'Cached' }])
                }
              }}>+ Register Model</button>
            </div>

            <Table aria-label="models" variant="compact">
              <Thead>
                <Tr>
                  <Th>Model Name</Th>
                  <Th>Version</Th>
                  <Th>Disk Space</Th>
                  <Th>Format</Th>
                  <Th>Serving Status</Th>
                  <Th>Actions</Th>
                </Tr>
              </Thead>
              <Tbody>
                {models.map(m => (
                  <Tr key={m.name}>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <Td className="moh-mono">{m.version}</Td>
                    <Td>{m.size}</Td>
                    <Td><Label color="blue" isCompact>{m.format}</Label></Td>
                    <Td><Label color={m.status === 'Serving' ? 'green' : 'grey'} isCompact>{m.status}</Label></Td>
                    <Td>
                      <button className="pf-v6-c-button pf-m-link" style={{ padding: 0, fontSize: '0.78rem', color: 'var(--state-crit)' }} onClick={() => {
                        if (confirm(`Erase cache files for ${m.name}?`)) {
                          setModels(prev => prev.filter(x => x.name !== m.name))
                        }
                      }}>Prune Cache</button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 5. GUARDRAILS & COST SCREEN */}
        {tab === 'guardrails' && (
          <div>
            <Card style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
              <CardTitle>Safety &amp; Cost Control Policy Editor</CardTitle>
              <CardBody>
                <form onSubmit={(e) => { e.preventDefault(); alert("Policy rules updated successfully.") }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" id="pii" checked={piiFilter} onChange={e => setPiiFilter(e.target.checked)} />
                    <label htmlFor="pii" style={{ fontWeight: 600, fontSize: '0.88rem' }}>Enforce real-time PII &amp; Sensitive Token redaction filter</label>
                  </div>
                  <Grid hasGutter>
                    <GridItem md={6}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Cost Cap Budget Alert Limit ($ / month)</label>
                        <input type="number" value={costCap} onChange={e => setCostCap(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} />
                      </div>
                    </GridItem>
                    <GridItem md={6}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Max Tokens limit per session request</label>
                        <input type="number" value={maxTokens} onChange={e => setMaxTokens(e.target.value)} style={{ padding: 8, background: 'var(--moh-surface)', color: 'var(--moh-text)', border: '1px solid var(--moh-border)', borderRadius: 6 }} />
                      </div>
                    </GridItem>
                  </Grid>
                  <div>
                    <button type="submit" className="pf-v6-c-button pf-m-primary" style={{ fontSize: '0.8rem' }}>Update Policies</button>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>
        )}

        {/* 6. AUDIT LOGS SCREEN */}
        {tab === 'audit' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>AI Prompt &amp; Inference Audit Logs</Title>
            <Table aria-label="ai-audits" variant="compact">
              <Thead>
                <Tr>
                  <Th>Timestamp</Th>
                  <Th>User Principal</Th>
                  <Th>Prompt / Action</Th>
                  <Th>Tokens Consumed</Th>
                  <Th>Estimated Cost</Th>
                  <Th>Policy Inspection</Th>
                </Tr>
              </Thead>
              <Tbody>
                {aiAudits.map((log, i) => (
                  <Tr key={i}>
                    <Td className="moh-mono" style={{ fontSize: '0.82rem' }}>{log.timestamp}</Td>
                    <Td>{log.user}</Td>
                    <Td>{log.promptName}</Td>
                    <Td>{log.tokens}</Td>
                    <Td className="moh-mono">{log.cost}</Td>
                    <Td><Label color={log.status.includes('Redacted') ? 'red' : 'green'} isCompact>{log.status}</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

      </div>
    </PageSection>
  )
}
