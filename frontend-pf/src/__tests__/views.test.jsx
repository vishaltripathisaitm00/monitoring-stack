import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import App from '../App.jsx'
import Overview from '../views/Overview.jsx'
import Telemetry from '../views/Telemetry.jsx'
import Operators from '../views/Operators.jsx'
import Workloads from '../views/Workloads.jsx'
import Etcd from '../views/Etcd.jsx'
import Certificates from '../views/Certificates.jsx'
import Disconnected from '../views/Disconnected.jsx'
import Binaries from '../views/Binaries.jsx'
import Alerts from '../views/Alerts.jsx'
import Notifications from '../views/Notifications.jsx'
import Reports from '../views/Reports.jsx'
import Settings from '../views/Settings.jsx'
import { Grafana } from '../views/Consoles.jsx'

// Each view must MOUNT without throwing and resolve its async data (proves the
// PatternFly component APIs + data wiring actually work at runtime, not just compile).
const VIEWS = [
  ['Overview', Overview, 'Cluster Command Centre'],
  ['Telemetry', Telemetry, 'Resource Telemetry'],
  ['Operators', Operators, 'Cluster Operator Health Matrix'],
  ['Workloads', Workloads, 'Workload & Scheduling Health'],
  ['Etcd', Etcd, 'etcd Deep Health Inspector'],
  ['Certificates', Certificates, 'Certificate Lifecycle Manager'],
  ['Disconnected', Disconnected, 'Disconnected Stack Inspector'],
  ['Binaries', Binaries, 'Binary Store'],
  ['Alerts', Alerts, 'Prometheus Alerting'],
  ['Notifications', Notifications, 'Remediation Gateway'],
  ['Reports', Reports, 'Enterprise Diagnostic Records'],
  ['Settings', Settings, 'Settings & Connections'],
  ['Grafana console', Grafana, 'World-class metric dashboards'],
]

describe('PatternFly views render', () => {
  it('App shell mounts with nav', async () => {
    render(<App />)
    expect(await screen.findByText(/MEGHADOOT/)).toBeInTheDocument()
    expect(screen.getByText('Operator Health')).toBeInTheDocument()
  })

  it('masthead exposes theme toggle, notifications and co-pilot', () => {
    render(<App />)
    expect(screen.getByLabelText('toggle theme')).toBeInTheDocument()
    expect(screen.getByLabelText('notifications')).toBeInTheDocument()
    expect(screen.getByLabelText('open co-pilot')).toBeInTheDocument()
  })

  it('co-pilot panel opens on launch', async () => {
    const { findByPlaceholderText } = render(<App />)
    screen.getByLabelText('open co-pilot').click()
    expect(await findByPlaceholderText(/Ask:/)).toBeInTheDocument()
  })

  it.each(VIEWS)('%s renders its heading', async (_name, Comp, heading) => {
    render(<Comp />)
    await waitFor(() => expect(screen.getByText(new RegExp(heading, 'i'))).toBeInTheDocument())
  })
})
