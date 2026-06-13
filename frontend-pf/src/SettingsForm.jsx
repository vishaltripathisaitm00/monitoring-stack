import { useState, useEffect } from 'react'
import { api, post } from './api.js'

export default function SettingsForm() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')
  const [values, setValues] = useState({
    api_url: '',
    namespaces: '',
    prometheus_url: '',
    loki_url: '',
    alertmanager_url: '',
    grafana_url: '',
    kiali_url: '',
    quay_url: ''
  })

  useEffect(() => {
    api('/settings')
      .then(s => {
        const b = s.backends || {}
        setValues({
          api_url: s.api_url || '',
          namespaces: s.namespaces || '',
          prometheus_url: b.prometheus_url || '',
          loki_url: b.loki_url || '',
          alertmanager_url: b.alertmanager_url || '',
          grafana_url: b.grafana_url || '',
          kiali_url: b.kiali_url || '',
          quay_url: b.quay_url || ''
        })
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const handleChange = (field, val) => {
    setValues(v => ({ ...v, [field]: val }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSuccess('')
    try {
      const payload = {
        api_url: values.api_url,
        namespaces: values.namespaces,
        backends: {
          prometheus_url: values.prometheus_url,
          loki_url: values.loki_url,
          alertmanager_url: values.alertmanager_url,
          grafana_url: values.grafana_url,
          kiali_url: values.kiali_url,
          quay_url: values.quay_url
        }
      }
      await post('/settings', payload)
      setSuccess('Settings successfully saved to data_store/settings.json!')
      window.dispatchEvent(new CustomEvent('moh-settings-updated'))
      setTimeout(() => setSuccess(''), 4000)
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div style={{ color: 'var(--moh-text-muted)', fontSize: 13, padding: 20 }}>Loading configuration…</div>
  }

  const fields = [
    { name: 'api_url', label: 'Cluster API URL', placeholder: 'https://api.cluster:6443', section: 'Core' },
    { name: 'namespaces', label: 'Monitored Namespaces (comma-separated)', placeholder: 'openshift-monitoring, openshift-logging', type: 'textarea', section: 'Core' },
    { name: 'prometheus_url', label: 'Prometheus URL', placeholder: 'http://localhost:9090', section: 'Observability' },
    { name: 'loki_url', label: 'Loki URL', placeholder: 'http://localhost:3100', section: 'Observability' },
    { name: 'alertmanager_url', label: 'Alertmanager URL', placeholder: 'http://localhost:9093', section: 'Observability' },
    { name: 'grafana_url', label: 'Grafana URL', placeholder: 'http://localhost:3000', section: 'Observability' },
    { name: 'kiali_url', label: 'Kiali URL', placeholder: 'http://localhost:20001', section: 'Service Mesh' },
    { name: 'quay_url', label: 'Quay Registry URL', placeholder: 'http://localhost:8080', section: 'Registry' }
  ]

  const renderSection = (title, items) => (
    <div key={title} style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--moh-text-heading)', borderBottom: '1px solid var(--moh-border)', paddingBottom: 6, marginBottom: 16 }}>
        {title} Configuration
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {items.map(f => (
          <div key={f.name} style={{ display: 'flex', flexDirection: 'column', gap: 6, gridColumn: f.type === 'textarea' ? 'span 2' : 'span 1' }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--moh-text-muted)' }}>{f.label}</label>
            {f.type === 'textarea' ? (
              <textarea
                value={values[f.name]}
                onChange={e => handleChange(f.name, e.target.value)}
                placeholder={f.placeholder}
                rows={3}
                style={{
                  background: 'var(--moh-input-bg)',
                  border: '1px solid var(--moh-input-border)',
                  borderRadius: 6,
                  color: 'var(--moh-text)',
                  padding: 10,
                  fontSize: 13,
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
              />
            ) : (
              <input
                type="text"
                value={values[f.name]}
                onChange={e => handleChange(f.name, e.target.value)}
                placeholder={f.placeholder}
                style={{
                  background: 'var(--moh-input-bg)',
                  border: '1px solid var(--moh-input-border)',
                  borderRadius: 6,
                  color: 'var(--moh-text)',
                  padding: '8px 12px',
                  fontSize: 13
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )

  const sections = ['Core', 'Observability', 'Service Mesh', 'Registry']

  return (
    <form onSubmit={handleSave} style={{ background: 'var(--moh-surface)', border: '1px solid var(--moh-border)', borderRadius: 8, padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {sections.map(sec => renderSection(sec, fields.filter(f => f.section === sec)))}
      
      {success && (
        <div style={{ fontSize: 13, color: '#00C853', fontWeight: 600, background: 'rgba(0, 200, 83, 0.1)', border: '1px solid rgba(0, 200, 83, 0.3)', padding: 12, borderRadius: 6 }}>
          {success}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--moh-border)', paddingTop: 16, marginTop: 12 }}>
        <button
          type="submit"
          disabled={saving}
          style={{
            fontSize: 13,
            fontWeight: 700,
            padding: '8px 20px',
            borderRadius: 6,
            background: 'var(--state-info)',
            border: '1px solid var(--state-info)',
            color: '#fff',
            cursor: 'pointer',
            opacity: saving ? 0.7 : 1
          }}
        >
          {saving ? 'Saving Changes…' : 'Save Platform Settings'}
        </button>
      </div>
    </form>
  )
}
