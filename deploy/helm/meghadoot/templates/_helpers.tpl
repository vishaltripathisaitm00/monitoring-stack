{{- define "moh.name" -}}meghadoot-observability-hub{{- end -}}
{{- define "moh.labels" -}}
app.kubernetes.io/name: {{ include "moh.name" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/part-of: meghadoot
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}
{{- define "moh.selector" -}}
app.kubernetes.io/name: {{ include "moh.name" . }}
{{- end -}}
