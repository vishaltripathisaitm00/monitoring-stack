import React, { useEffect, useState } from 'react'
import { FormSelect, FormSelectOption } from '@patternfly/react-core'
import { api } from '../api.js'

// Shared cluster picker — fetches /targets and lets a view scope its query.
export default function ClusterSelect({ value, onChange }) {
  const [clusters, setClusters] = useState([])
  useEffect(() => {
    api('/targets').then((t) => {
      const names = (t.clusters || []).map((c) => c.name)
      setClusters(names)
      if (!value && names[0]) onChange(names[0])
    }).catch(() => {})
  }, []) // eslint-disable-line
  return (
    <FormSelect value={value || ''} onChange={(_e, v) => onChange(v)}
      aria-label="cluster" style={{ maxWidth: 320, marginBottom: 16 }}>
      {clusters.map((c) => <FormSelectOption key={c} value={c} label={c} />)}
    </FormSelect>
  )
}
