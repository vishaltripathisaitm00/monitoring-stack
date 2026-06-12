import React, { useEffect, useState } from 'react'
import { PageSection, Title, Content, Grid, GridItem, Card, CardTitle, CardBody, Label, Button, Alert as PfAlert } from '@patternfly/react-core'
import { api, post } from '../api.js'

export default function Notifications() {
  const [status, setStatus] = useState(null)
  const [remed, setRemed] = useState(null)
  const [result, setResult] = useState(null)
  useEffect(() => {
    api('/notifications/status').then(setStatus).catch(() => {})
    api('/remediation/status').then(setRemed).catch(() => {})
  }, [])
  const test = () => post('/notifications/test', {}).then((d) => setResult(d.dispatch))

  return (
    <PageSection>
      <Title headingLevel="h1" size="2xl">Notification &amp; Remediation Gateway</Title>
      <Content component="p">Mail · SMS · WhatsApp · Chat + auto-remediation. Secrets via env only; safe dry-run until configured.</Content>
      <Grid hasGutter style={{ marginTop: 16 }}>
        {status && Object.entries(status.channels).map(([ch, on]) => (
          <GridItem md={3} key={ch}>
            <Card><CardTitle style={{ textTransform: 'capitalize' }}>{ch}</CardTitle>
              <CardBody><Label color={on ? 'green' : 'grey'}>{on ? 'Configured' : 'Dry-run'}</Label></CardBody></Card>
          </GridItem>
        ))}
        {remed && (
          <>
            <GridItem md={3}><Card><CardTitle>Remediation Engine</CardTitle><CardBody><Label color={remed.aap ? 'green' : 'grey'}>{remed.aap ? 'Configured' : 'Dry-run'}</Label></CardBody></Card></GridItem>
            <GridItem md={3}><Card><CardTitle>Event-Driven Ruleset</CardTitle><CardBody><Label color={remed.eda ? 'green' : 'grey'}>{remed.eda ? 'Configured' : 'Dry-run'}</Label></CardBody></Card></GridItem>
          </>
        )}
      </Grid>
      <Button variant="primary" style={{ marginTop: 16 }} onClick={test}>Send test notification</Button>
      {result && <PfAlert variant={result.type === 'Info' ? 'success' : 'warning'} isInline title={result.message} style={{ marginTop: 16 }} />}
    </PageSection>
  )
}
