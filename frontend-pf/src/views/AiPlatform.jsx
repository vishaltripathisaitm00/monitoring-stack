import React, { useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label } from '@patternfly/react-core'
import { Table, Thead, Tr, Th, Tbody, Td } from '@patternfly/react-table'
import { Kpi } from '../components.jsx'

export default function AiPlatform() {
  const [tab, setTab] = useState('serving')

  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--moh-border)' }}>
        <Title headingLevel="h1" size="2xl">Enterprise AI Platform</Title>
        <Content component="p" style={{ marginTop: 4, color: 'var(--moh-text-muted)' }}>
          Manage local data science environments, model serving runtimes, training pipelines, and distributed GPU accelerators.
        </Content>
        <div className="moh-tab-bar" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className={`moh-tab-btn ${tab === 'projects' ? 'active' : ''}`} onClick={() => setTab('projects')}>Projects</button>
          <button className={`moh-tab-btn ${tab === 'models' ? 'active' : ''}`} onClick={() => setTab('models')}>Models</button>
          <button className={`moh-tab-btn ${tab === 'serving' ? 'active' : ''}`} onClick={() => setTab('serving')}>Serving</button>
          <button className={`moh-tab-btn ${tab === 'pipelines' ? 'active' : ''}`} onClick={() => setTab('pipelines')}>Pipelines</button>
          <button className={`moh-tab-btn ${tab === 'gpus' ? 'active' : ''}`} onClick={() => setTab('gpus')}>GPUs</button>
          <button className={`moh-tab-btn ${tab === 'inference' ? 'active' : ''}`} onClick={() => setTab('inference')}>Inference</button>
        </div>
      </div>

      <div style={{ overflowY: 'auto', height: 'calc(100vh - 180px)', padding: '20px 24px' }}>
        {/* 1. PROJECTS */}
        {tab === 'projects' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Data Science Projects</Title>
            <Table aria-label="projects" variant="compact">
              <Thead>
                <Tr>
                  <Th>Project Name</Th>
                  <Th>Namespace</Th>
                  <Th>Owner</Th>
                  <Th>Storage (PV)</Th>
                  <Th>Notebook Servers</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { name: 'Credit Risk Analysis', ns: 'sbi-risk-ds', owner: 'Amrita Sen', storage: '120 GB', notebooks: '2 Active', status: 'green' },
                  { name: 'Customer Churn Predictor', ns: 'sbi-marketing-ai', owner: 'Rajesh Kumar', storage: '80 GB', notebooks: '1 Active', status: 'green' },
                  { name: 'Assistant Chatbot Fine-Tuning', ns: 'sbi-retail-llm', owner: 'Vikram Mehta', storage: '450 GB', notebooks: '3 Active', status: 'green' },
                ].map(p => (
                  <Tr key={p.name}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <Td className="moh-mono">{p.ns}</Td>
                    <Td>{p.owner}</Td>
                    <Td>{p.storage}</Td>
                    <Td>{p.notebooks}</Td>
                    <Td><Label isCompact color={p.status}>Active</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 2. MODELS */}
        {tab === 'models' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Model Registry</Title>
            <Table aria-label="models" variant="compact">
              <Thead>
                <Tr>
                  <Th>Model Name</Th>
                  <Th>Version</Th>
                  <Th>Format</Th>
                  <Th>Size</Th>
                  <Th>Source Repository</Th>
                  <Th>Registered At</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { name: 'llama-3-8b-instruct', ver: 'v2.1', format: 'GGUF (FP16)', size: '15.6 GB', src: 'huggingface/meta-llama', date: '2 days ago' },
                  { name: 'granite-code-20b', ver: 'v1.0', format: 'ONNX', size: '38.4 GB', src: 'huggingface/ibm-granite', date: '5 days ago' },
                  { name: 'bert-base-uncased', ver: 'v1.4', format: 'PyTorch', size: '420 MB', src: 'local-mirror/bert', date: '3 weeks ago' },
                ].map(m => (
                  <Tr key={m.name}>
                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                    <Td className="moh-mono">{m.ver}</Td>
                    <Td><Label color="blue" isCompact>{m.format}</Label></Td>
                    <Td>{m.size}</Td>
                    <Td className="moh-mono">{m.src}</Td>
                    <Td>{m.date}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 3. SERVING */}
        {tab === 'serving' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={3} sm={6}><Kpi value="6" label="Models Serving" accent="#a78bfa" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="vLLM / Triton" label="Active Runtimes" accent="#00c4c4" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="99.94%" label="Serving Uptime" accent="#22c55e" /></GridItem>
              <GridItem md={3} sm={6}><Kpi value="12ms - 68ms" label="Target Latency" accent="#f59e0b" /></GridItem>
            </Grid>

            <Grid hasGutter>
              <GridItem md={8}>
                <Card isFullHeight style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Served Model Instances</CardTitle>
                  <CardBody style={{ padding: '0 0 6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85em' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--moh-border)' }}>
                          <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Model Name</th>
                          <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Runtime</th>
                          <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Replicas</th>
                          <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Latency</th>
                          <th style={{ padding: 10, color: 'var(--moh-text-muted)', textAlign: 'left' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { name: 'llama-3-8b-instruct', runtime: 'vLLM', replicas: '2 / 2', latency: '42ms', status: 'green' },
                          { name: 'granite-code-20b', runtime: 'TGIS', replicas: '1 / 1', latency: '68ms', status: 'green' },
                          { name: 'bert-base-uncased', runtime: 'Triton', replicas: '4 / 4', latency: '12ms', status: 'green' },
                        ].map(m => (
                          <tr key={m.name} style={{ borderBottom: '1px solid var(--moh-border)' }}>
                            <td style={{ padding: 10, fontWeight: 600, color: 'var(--moh-text-heading)' }}>{m.name}</td>
                            <td style={{ padding: 10 }}>{m.runtime}</td>
                            <td style={{ padding: 10 }}>{m.replicas}</td>
                            <td style={{ padding: 10 }} className="moh-mono">{m.latency}</td>
                            <td style={{ padding: 10 }}>
                              <Label isCompact color={m.status}>Ready</Label>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardBody>
                </Card>
              </GridItem>

              <GridItem md={4}>
                <Card isFullHeight style={{ background: 'var(--moh-surface-2)', border: '1px solid var(--moh-border)' }}>
                  <CardTitle>Serving Gateway Status</CardTitle>
                  <CardBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>Gateway Ingress</span>
                        <Label color="green" isCompact>Active · Healthy</Label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>KServe Router</span>
                        <Label color="green" isCompact>Active · Healthy</Label>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85em', color: 'var(--moh-text)' }}>Auth Gateway</span>
                        <Label color="blue" isCompact>OIDC Protected</Label>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </GridItem>
            </Grid>
          </div>
        )}

        {/* 4. PIPELINES */}
        {tab === 'pipelines' && (
          <div>
            <Title headingLevel="h3" size="lg" style={{ marginBottom: 12 }}>Training &amp; Ingest Pipelines</Title>
            <Table aria-label="pipelines" variant="compact">
              <Thead>
                <Tr>
                  <Th>Pipeline Name</Th>
                  <Th>Project</Th>
                  <Th>Trigger</Th>
                  <Th>Duration</Th>
                  <Th>Last Executed</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { name: 'nightly-fine-tune-llama', project: 'sbi-retail-llm', trigger: 'Scheduled (Daily)', duration: '2h 14m', last: '12 hours ago', status: 'green' },
                  { name: 'data-ingest-vector-db', project: 'sbi-risk-ds', trigger: 'Webhook Ingest', duration: '18m 42s', last: '1 hour ago', status: 'green' },
                  { name: 'eval-granite-code-bench', project: 'sbi-marketing-ai', trigger: 'Manual Run', duration: '45m 10s', last: '3 days ago', status: 'green' },
                ].map(p => (
                  <Tr key={p.name}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <Td>{p.project}</Td>
                    <Td>{p.trigger}</Td>
                    <Td className="moh-mono">{p.duration}</Td>
                    <Td>{p.last}</Td>
                    <Td><Label isCompact color={p.status}>Success</Label></Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 5. GPUS */}
        {tab === 'gpus' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}><Kpi value="8" label="Total Nvidia A100 GPUs" accent="var(--moh-info)" /></GridItem>
              <GridItem md={4}><Kpi value="84.2%" label="Aggregate Memory Util" accent="var(--moh-warning)" /></GridItem>
              <GridItem md={4}><Kpi value="63.5°C" label="Average GPU Temperature" accent="var(--moh-healthy)" /></GridItem>
            </Grid>

            <Title headingLevel="h3" size="lg" style={{ margin: '20px 0 12px' }}>GPU Fleet Partition &amp; MIG Slices</Title>
            <Table aria-label="gpus" variant="compact">
              <Thead>
                <Tr>
                  <Th>GPU Instance</Th>
                  <Th>Model Type</Th>
                  <Th>VRAM Allocated</Th>
                  <Th>MIG Partition Profile</Th>
                  <Th>Temperature</Th>
                  <Th>Duty Cycle</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { name: 'GPU-01', model: 'NVIDIA A100 80GB', vram: '72 GB / 80 GB', mig: '2g.20gb · 2 slices active', temp: '62°C', duty: '92%' },
                  { name: 'GPU-02', model: 'NVIDIA A100 80GB', vram: '64 GB / 80 GB', mig: '1g.10gb · 4 slices active', temp: '64°C', duty: '78%' },
                  { name: 'GPU-03', model: 'NVIDIA A100 80GB', vram: '40 GB / 80 GB', mig: 'None (Full Instance Mode)', temp: '58°C', duty: '45%' },
                  { name: 'GPU-04', model: 'NVIDIA A100 80GB', vram: '0 GB / 80 GB', mig: 'None (Shared/Idle)', temp: '48°C', duty: '0%' },
                ].map(g => (
                  <Tr key={g.name}>
                    <td style={{ fontWeight: 600 }}>{g.name}</td>
                    <Td>{g.model}</Td>
                    <Td className="moh-mono">{g.vram}</Td>
                    <Td><Label color="blue" isCompact>{g.mig}</Label></Td>
                    <Td><Label color={parseInt(g.temp) > 75 ? 'red' : 'green'} isCompact>{g.temp}</Label></Td>
                    <Td className="moh-mono">{g.duty}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}

        {/* 6. INFERENCE */}
        {tab === 'inference' && (
          <div>
            <Grid hasGutter style={{ marginBottom: 20 }}>
              <GridItem md={4}><Kpi value="142 req/s" label="Aggregate Request Throughput" accent="var(--moh-info)" /></GridItem>
              <GridItem md={4}><Kpi value="1,890 tok/s" label="Total Token Generation Rate" accent="var(--moh-healthy)" /></GridItem>
              <GridItem md={4}><Kpi value="24.2ms" label="Time-to-First-Token (TTFT)" accent="var(--moh-healthy)" /></GridItem>
            </Grid>

            <Title headingLevel="h3" size="lg" style={{ margin: '20px 0 12px' }}>Real-time Inference Performance</Title>
            <Table aria-label="inference-metrics" variant="compact">
              <Thead>
                <Tr>
                  <Th>Target Endpoint</Th>
                  <Th>Active Concurrency</Th>
                  <Th>p99 Token Latency</Th>
                  <Th>Context Utilization</Th>
                  <Th>Queue Delay</Th>
                  <Th>Request Success Rate</Th>
                </Tr>
              </Thead>
              <Tbody>
                {[
                  { endpoint: '/v1/models/llama-3-8b-instruct:predict', concurrency: 18, latency: '42ms', context: '82%', queue: '0.4ms', success: '100%' },
                  { endpoint: '/v1/models/granite-code-20b:predict', concurrency: 8, latency: '68ms', context: '54%', queue: '1.2ms', success: '100%' },
                  { endpoint: '/v1/models/bert-base-uncased:predict', concurrency: 42, latency: '12ms', context: '12%', queue: '0.1ms', success: '99.98%' },
                ].map(inf => (
                  <Tr key={inf.endpoint}>
                    <td style={{ fontWeight: 600 }} className="moh-mono">{inf.endpoint}</td>
                    <Td>{inf.concurrency}</Td>
                    <Td className="moh-mono" style={{ color: 'var(--moh-info)' }}>{inf.latency}</Td>
                    <Td>{inf.context}</Td>
                    <Td className="moh-mono">{inf.queue}</Td>
                    <Td style={{ color: 'var(--moh-healthy)', fontWeight: 700 }}>{inf.success}</Td>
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
