import React from 'react'
import { PageSection } from '@patternfly/react-core'
import { ClusterSecurity } from './Consoles.jsx'

export default function Security() {
  return (
    <PageSection isFilled hasBodyWrapper={false} padding={{ default: 'noPadding' }}>
      <ClusterSecurity />
    </PageSection>
  )
}
