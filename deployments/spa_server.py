import http.server
import socketserver
import os
import sys
import json

PORT = 8081
DIRECTORY = "deployments/stackrox/ui/build"

FULL_PERMISSIONS = {
    "Administration": "READ_WRITE_ACCESS",
    "Alert": "READ_WRITE_ACCESS",
    "Cluster": "READ_WRITE_ACCESS",
    "Compliance": "READ_WRITE_ACCESS",
    "Deployment": "READ_WRITE_ACCESS",
    "Image": "READ_WRITE_ACCESS",
    "Namespace": "READ_WRITE_ACCESS",
    "NetworkPolicy": "READ_WRITE_ACCESS",
    "NetworkGraph": "READ_WRITE_ACCESS",
    "Node": "READ_WRITE_ACCESS",
    "WorkflowAdministration": "READ_WRITE_ACCESS",
    "Secret": "READ_WRITE_ACCESS"
}

MOCK_RESPONSES = {
    '/v1/metadata': {
        "version": "4.11.0",
        "releaseBuild": True,
        "licenseStatus": "VALID",
        "productName": "Meghadoot Security Engine",
        "customProductName": "Meghadoot Security Engine"
    },
    '/v1/login/authproviders': {
        "authProviders": [
            {
                "id": "basic",
                "name": "Local Credentials",
                "type": "basic",
                "enabled": True
            }
        ]
    },
    '/v1/availableAuthProviders': {
        "authProviders": [
            {
                "id": "basic",
                "name": "Local Credentials",
                "type": "basic",
                "enabled": True
            }
        ]
    },
    '/v1/central-capabilities': {
        "capabilities": []
    },
    '/v1/mypermissions': {
        "resourceToAccess": FULL_PERMISSIONS
    },
    '/v1/config/public': {
        "publicConfig": {
            "loginNotice": "Welcome to Meghadoot Observability Hub — Security Engine",
            "header": {
                "enabled": True,
                "text": "Meghadoot Observability Hub",
                "color": "#7c3aed",
                "backgroundColor": "#0e062a"
            },
            "footer": {
                "enabled": True,
                "text": "SBI × Red Hat · Powered by MOH",
                "color": "#a78bfa",
                "backgroundColor": "#0e062a"
            }
        }
    },
    '/v1/featureflags': {
        "featureFlags": []
    },
    '/v1/telemetry/config': {
        "enabled": False
    },
    '/v1/database/status': {
        "databaseAvailable": True
    },
    '/v1/alerts/summary/counts': {
        "groups": [
            {
                "group": "Security Best Practices",
                "counts": [
                    { "severity": "CRITICAL_SEVERITY", "count": "1" },
                    { "severity": "HIGH_SEVERITY", "count": "3" },
                    { "severity": "MEDIUM_SEVERITY", "count": "4" }
                ]
            },
            {
                "group": "Privileges",
                "counts": [
                    { "severity": "CRITICAL_SEVERITY", "count": "0" },
                    { "severity": "HIGH_SEVERITY", "count": "2" },
                    { "severity": "MEDIUM_SEVERITY", "count": "2" }
                ]
            }
        ]
    },
    '/v1/deploymentswithprocessinfo': {
        "deployments": [
            {
                "deployment": {
                    "id": "dep-1",
                    "name": "payment-service",
                    "cluster": "Production Cluster",
                    "namespace": "stackrox",
                    "priority": 1
                },
                "baselineStatuses": []
            },
            {
                "deployment": {
                    "id": "dep-2",
                    "name": "auth-service",
                    "cluster": "Production Cluster",
                    "namespace": "stackrox",
                    "priority": 2
                },
                "baselineStatuses": []
            }
        ]
    },
    '/v1/auth/status': {
        "userId": "admin",
        "expires": "2030-01-01T00:00:00Z",
        "refreshUrl": "",
        "authProvider": {
            "id": "basic",
            "name": "Local Credentials",
            "type": "basic"
        },
        "userInfo": {
            "username": "admin",
            "friendlyName": "Administrator",
            "permissions": {
                "resourceToAccess": FULL_PERMISSIONS
            },
            "roles": []
        },
        "userAttributes": []
    }
}

class SPABuildHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Authorization')
        # Allow embedding inside the Meghadoot product (no X-Frame-Options).
        # Disable caching so re-branded assets (logo, bundle) always load fresh.
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        path_without_query = self.path.split('?')[0]
        
        if path_without_query in MOCK_RESPONSES:
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(MOCK_RESPONSES[path_without_query]).encode('utf-8'))
            return

        is_api = path_without_query.startswith(('/v1/', '/sso/', '/api/'))
        _, ext = os.path.splitext(path_without_query)

        filepath = self.translate_path(self.path)
        if not os.path.exists(filepath) and not ext and not is_api:
            self.path = '/index.html'

        return super().do_GET()

    def do_POST(self):
        path_without_query = self.path.split('?')[0]
        if path_without_query == '/v1/authProviders/exchangeToken':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            response_data = {
                "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VybmFtZSI6ImFkbWluIiwiZnJpZW5kbHlfbmFtZSI6IkFkbWluaXN0cmF0b3IiLCJuYW1lIjoiQWRtaW4iLCJleHRlcm5hbF91c2VyIjp7ImZ1bGxfbmFtZSI6IkFkbWluIn19.signature",
                "clientState": "",
                "test": False,
                "user": MOCK_RESPONSES['/v1/auth/status']
            }
            self.wfile.write(json.dumps(response_data).encode('utf-8'))
            return

        elif path_without_query == '/api/graphql':
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else ''
            
            operation_name = None
            try:
                payload = json.loads(body)
                operation_name = payload.get('operationName')
            except Exception:
                pass
                
            if not operation_name:
                from urllib.parse import urlparse, parse_qs
                parsed_url = urlparse(self.path)
                queries = parse_qs(parsed_url.query)
                operation_name = queries.get('opname', [None])[0]

            gql_data = {}
            if operation_name == 'healths':
                gql_data = {
                    "results": {
                        "total": 1,
                        "uninitialized": 0,
                        "healthy": 1,
                        "degraded": 0,
                        "unhealthy": 0
                    }
                }
            elif operation_name == 'summary_counts':
                gql_data = {
                    "clusterCount": 2,
                    "nodeCount": 12,
                    "violationCount": 18,
                    "deploymentCount": 8,
                    "imageCount": 42,
                    "secretCount": 15
                }
            elif operation_name == 'getAllNamespacesByCluster':
                gql_data = {
                    "clusters": [
                        {
                            "id": "cluster-1",
                            "name": "Production Cluster",
                            "namespaces": [
                                {
                                    "metadata": {
                                        "id": "ns-1",
                                        "name": "stackrox"
                                    }
                                },
                                {
                                    "metadata": {
                                        "id": "ns-2",
                                        "name": "kube-system"
                                    }
                                }
                            ]
                        }
                    ]
                }
            elif operation_name == 'alertCountsBySeverity':
                gql_data = {
                    "LOW_SEVERITY": 5,
                    "MEDIUM_SEVERITY": 6,
                    "HIGH_SEVERITY": 4,
                    "CRITICAL_SEVERITY": 3
                }
            elif operation_name == 'mostRecentAlerts':
                gql_data = {
                    "alerts": [
                        {
                            "id": "alert-1",
                            "time": "2026-06-12T12:00:00Z",
                            "deployment": {
                                "name": "nginx-ingress"
                            },
                            "resource": None,
                            "policy": {
                                "name": "Log4Shell Vulnerability Detected",
                                "severity": "CRITICAL_SEVERITY"
                            }
                        },
                        {
                            "id": "alert-2",
                            "time": "2026-06-12T11:30:00Z",
                            "deployment": {
                                "name": "auth-service"
                            },
                            "resource": None,
                            "policy": {
                                "name": "Privileged Container Execution",
                                "severity": "HIGH_SEVERITY"
                            }
                        }
                    ]
                }
            elif operation_name == 'getImagesAtMostRisk':
                gql_data = {
                    "images": [
                        {
                            "id": "img-1",
                            "name": {
                                "remote": "library/nginx",
                                "fullName": "docker.io/library/nginx:latest"
                            },
                            "priority": 1,
                            "imageVulnerabilityCounter": {
                                "important": {
                                    "total": 4,
                                    "fixable": 2
                                },
                                "critical": {
                                    "total": 2,
                                    "fixable": 1
                                }
                            }
                        }
                    ]
                }
            elif operation_name == 'agingImagesQuery':
                gql_data = {
                    "timeRange0": 10,
                    "timeRange1": 15,
                    "timeRange2": 8,
                    "timeRange3": 9
                }
            elif operation_name == 'getAggregatedResults':
                gql_data = {
                    "complianceStandards": [
                        {
                            "id": "CIS_Docker_v1_2_0",
                            "name": "CIS Docker v1.2.0"
                        },
                        {
                            "id": "CIS_Kubernetes_v1_5_0",
                            "name": "CIS Kubernetes v1.5.0"
                        },
                        {
                            "id": "PCI_DSS_3_2",
                            "name": "PCI DSS 3.2"
                        }
                    ],
                    "controls": {
                        "results": [
                            {
                                "aggregationKeys": [
                                    {
                                        "id": "CIS_Docker_v1_2_0",
                                        "scope": "STANDARD"
                                    }
                                ],
                                "numFailing": 5,
                                "numPassing": 15,
                                "numSkipped": 0,
                                "unit": "CONTROL"
                            },
                            {
                                "aggregationKeys": [
                                    {
                                        "id": "CIS_Kubernetes_v1_5_0",
                                        "scope": "STANDARD"
                                    }
                                ],
                                "numFailing": 10,
                                "numPassing": 40,
                                "numSkipped": 2,
                                "unit": "CONTROL"
                            },
                            {
                                "aggregationKeys": [
                                    {
                                        "id": "PCI_DSS_3_2",
                                        "scope": "STANDARD"
                                    }
                                ],
                                "numFailing": 3,
                                "numPassing": 27,
                                "numSkipped": 1,
                                "unit": "CONTROL"
                            }
                        ]
                    }
                }

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"data": gql_data}).encode('utf-8'))
            return

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(b'{}')

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), SPABuildHandler) as httpd:
            print(f"Serving SPA at http://localhost:{PORT}...")
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f"Error starting server: {e}", file=sys.stderr)
        sys.stderr.flush()
