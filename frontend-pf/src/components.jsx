import React from 'react'
import { Bullseye, Spinner, Card, CardTitle, CardBody, Content } from '@patternfly/react-core'
import { verdictClass } from './api.js'

export function StatusDot({ verdict, label }) {
  return (
    <span className={`moh-status ${verdictClass(verdict)}`}>
      <span className="dot" /> {label || verdict}
    </span>
  )
}

export function Loading() {
  return <Bullseye style={{ padding: 48 }}><Spinner size="lg" /></Bullseye>
}

export function Kpi({ value, label, sub, accent }) {
  return (
    <Card isFullHeight className="moh-kpi-card" style={accent ? { '--kpi-accent': accent } : {}}>
      <CardBody style={{ paddingTop: 20 }}>
        <div className="moh-kpi">{value}</div>
        <div className="moh-kpi-label">{label}</div>
        {sub && <Content component="small" className="moh-mono" style={{ marginTop: 6, display: 'block' }}>{sub}</Content>}
      </CardBody>
    </Card>
  )
}

export function Panel({ title, children, badge }) {
  return (
    <Card isFullHeight>
      <CardTitle>
        <span>{title}</span>
        {badge && <span style={{ marginLeft: 'auto' }}>{badge}</span>}
      </CardTitle>
      <CardBody>{children}</CardBody>
    </Card>
  )
}
