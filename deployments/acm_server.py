import http.server
import socketserver
import os
import sys
import json
import re

PORT = 8082
DIRECTORY = "deployments/lab/dashboard/dist"

CLUSTERS = [
    {
        "id": "mock-cluster-1",
        "name": "mock-cluster-1",
        "status": "Online",
        "version": "4.12.0",
        "hubAccepted": True,
        "creationTimestamp": "2025-05-20T08:52:35Z",
        "labels": {
            "vendor": "OpenShift",
            "region": "us-east-1",
            "env": "development",
            "tier": "gold",
            "feature.open-cluster-management.io/addon-managed-serviceaccount": "available"
        },
        "clusterClaims": [
            { "name": "usage", "value": "dev" },
            { "name": "platform.open-cluster-management.io", "value": "AWS" },
            { "name": "product.open-cluster-management.io", "value": "OpenShift" }
        ],
        "managedClusterClientConfigs": [
            { "url": "https://cluster1-control-plane:6443" }
        ],
        "capacity": { "cpu": "12", "memory": "32Gi" },
        "allocatable": { "cpu": "10", "memory": "28Gi" },
        "conditions": [
            {
                "type": "ManagedClusterConditionAvailable",
                "status": "True",
                "reason": "ClusterAvailable",
                "message": "Cluster is available",
                "lastTransitionTime": "2025-05-20T08:52:35Z"
            },
            {
                "type": "ManagedClusterJoined",
                "status": "True",
                "reason": "ClusterJoined",
                "message": "Cluster has joined the hub",
                "lastTransitionTime": "2025-05-20T08:52:35Z"
            }
        ]
    },
    {
        "id": "mock-cluster-2",
        "name": "mock-cluster-2",
        "status": "Offline",
        "version": "4.11.0",
        "hubAccepted": True,
        "creationTimestamp": "2025-05-10T08:52:35Z",
        "labels": {
            "vendor": "OpenShift",
            "region": "us-west-1",
            "env": "staging",
            "tier": "silver"
        },
        "clusterClaims": [
            { "name": "usage", "value": "staging" },
            { "name": "platform.open-cluster-management.io", "value": "GCP" },
            { "name": "product.open-cluster-management.io", "value": "OpenShift" }
        ],
        "capacity": { "cpu": "24", "memory": "64Gi" },
        "allocatable": { "cpu": "20", "memory": "56Gi" },
        "conditions": [
            {
                "type": "ManagedClusterConditionAvailable",
                "status": "False",
                "reason": "ClusterOffline",
                "message": "Cluster is not responding",
                "lastTransitionTime": "2025-05-10T08:52:35Z"
            }
        ]
    }
]

ADDONS = [
    {
        "id": "mock-cluster-1-managed-serviceaccount",
        "name": "managed-serviceaccount",
        "namespace": "mock-cluster-1",
        "installNamespace": "open-cluster-management-agent-addon",
        "creationTimestamp": "2025-05-20T08:52:35Z",
        "conditions": [
            {
                "type": "Available",
                "status": "True",
                "reason": "ManagedClusterAddOnLeaseUpdated",
                "message": "managed-serviceaccount add-on is available.",
                "lastTransitionTime": "2025-05-20T08:53:15Z"
            }
        ],
        "registrations": [
            {
                "signerName": "kubernetes.io/kube-apiserver-client",
                "subject": {
                    "groups": [
                        "system:open-cluster-management:cluster:mock-cluster-1:addon:managed-serviceaccount",
                        "system:open-cluster-management:addon:managed-serviceaccount",
                        "system:authenticated"
                    ],
                    "user": "system:open-cluster-management:cluster:mock-cluster-1:addon:managed-serviceaccount:agent:addon-agent"
                }
            }
        ],
        "supportedConfigs": [
            {
                "group": "addon.open-cluster-management.io",
                "resource": "addondeploymentconfigs"
            }
        ]
    },
    {
        "id": "mock-cluster-1-application-manager",
        "name": "application-manager",
        "namespace": "mock-cluster-1",
        "installNamespace": "open-cluster-management-agent-addon",
        "creationTimestamp": "2025-05-20T08:52:35Z",
        "conditions": [
            {
                "type": "Available",
                "status": "True",
                "reason": "ManagedClusterAddOnLeaseUpdated",
                "message": "application-manager add-on is available.",
                "lastTransitionTime": "2025-05-20T08:53:15Z"
            }
        ]
    },
    {
        "id": "mock-cluster-2-application-manager",
        "name": "application-manager",
        "namespace": "mock-cluster-2",
        "installNamespace": "open-cluster-management-agent-addon",
        "creationTimestamp": "2025-05-20T08:52:35Z",
        "conditions": [
            {
                "type": "Available",
                "status": "True",
                "reason": "ManagedClusterAddOnLeaseUpdated",
                "message": "application-manager add-on is available.",
                "lastTransitionTime": "2025-05-20T08:53:15Z"
            }
        ]
    }
]

CLUSTER_SETS = [
    {
        "id": "default",
        "name": "default",
        "creationTimestamp": "2025-05-14T09:35:54Z",
        "spec": {
            "clusterSelector": {
                "selectorType": "ExclusiveClusterSetLabel"
            }
        },
        "status": {
            "conditions": [
                {
                    "type": "ClusterSetEmpty",
                    "status": "False",
                    "reason": "ClustersSelected",
                    "message": "2 ManagedClusters selected",
                    "lastTransitionTime": "2025-05-14T09:37:25Z"
                }
            ]
        }
    },
    {
        "id": "global",
        "name": "global",
        "creationTimestamp": "2025-05-14T09:35:54Z",
        "spec": {
            "clusterSelector": {
                "selectorType": "LabelSelector",
                "labelSelector": {}
            }
        },
        "status": {
            "conditions": [
                {
                    "type": "ClusterSetEmpty",
                    "status": "False",
                    "reason": "ClustersSelected",
                    "message": "2 ManagedClusters selected",
                    "lastTransitionTime": "2025-05-14T09:36:18Z"
                }
            ]
        }
    }
]

PLACEMENTS = [
    {
        "id": "placement-label-claim",
        "name": "placement-label-claim",
        "namespace": "default",
        "creationTimestamp": "2025-05-20T13:42:49Z",
        "clusterSets": ["default"],
        "numberOfClusters": 1,
        "numberOfSelectedClusters": 1,
        "predicates": [
            {
                "requiredClusterSelector": {
                    "claimSelector": {
                        "matchExpressions": [
                            {
                                "key": "usage",
                                "operator": "In",
                                "values": ["dev"]
                            }
                        ]
                    },
                    "labelSelector": {
                        "matchLabels": {
                            "feature.open-cluster-management.io/addon-managed-serviceaccount": "available"
                        }
                    }
                }
            }
        ],
        "decisionGroups": [
            {
                "decisionGroupIndex": 0,
                "decisionGroupName": "",
                "decisions": ["placement-label-claim-decision-1"],
                "clusterCount": 1
            }
        ],
        "conditions": [
            {
                "type": "PlacementMisconfigured",
                "status": "False",
                "reason": "Succeedconfigured",
                "message": "Placement configurations check pass",
                "lastTransitionTime": "2025-05-20T13:42:49Z"
            },
            {
                "type": "PlacementSatisfied",
                "status": "True",
                "reason": "AllDecisionsScheduled",
                "message": "All cluster decisions scheduled",
                "lastTransitionTime": "2025-05-20T13:51:37Z"
            }
        ],
        "succeeded": True
    },
    {
        "id": "placement-priority",
        "name": "placement-priority",
        "namespace": "default",
        "creationTimestamp": "2025-05-20T13:42:49Z",
        "clusterSets": [],
        "numberOfClusters": 1,
        "numberOfSelectedClusters": 1,
        "prioritizerPolicy": {
            "mode": "Additive",
            "configurations": [
                {
                    "scoreCoordinate": {
                        "type": "BuiltIn",
                        "builtIn": "ResourceAllocatableMemory"
                    },
                    "weight": 1
                }
            ]
        },
        "decisionGroups": [
            {
                "decisionGroupIndex": 0,
                "decisionGroupName": "",
                "decisions": ["placement-priority-decision-1"],
                "clusterCount": 1
            }
        ],
        "conditions": [
            {
                "type": "PlacementMisconfigured",
                "status": "False",
                "reason": "Succeedconfigured",
                "message": "Placement configurations check pass",
                "lastTransitionTime": "2025-05-20T13:42:49Z"
            },
            {
                "type": "PlacementSatisfied",
                "status": "True",
                "reason": "AllDecisionsScheduled",
                "message": "All cluster decisions scheduled",
                "lastTransitionTime": "2025-05-20T13:51:37Z"
            }
        ],
        "succeeded": True
    }
]

PLACEMENT_DECISIONS = [
    {
        "name": "placement-label-claim-decision-1",
        "namespace": "default",
        "decisions": [
            {
                "clusterName": "mock-cluster-1",
                "reason": "Selected by placement"
            }
        ]
    },
    {
        "name": "placement-priority-decision-1",
        "namespace": "default",
        "decisions": [
            {
                "clusterName": "mock-cluster-2",
                "reason": "Selected by placement (highest ResourceAllocatableMemory)"
            }
        ]
    }
]

MANIFEST_WORKS = [
    {
        "id": "mw-1",
        "name": "deploy-nginx",
        "namespace": "ocm-spoke1",
        "labels": { "work.open-cluster-management.io/manifestworkreplicaset": "default.deploy-nginx" },
        "creationTimestamp": "2025-05-14T09:35:54Z",
        "conditions": [
            { "type": "Applied", "status": "True", "reason": "WorkApplied", "message": "All resources applied", "lastTransitionTime": "2025-05-14T09:37:25Z" },
            { "type": "Available", "status": "True", "reason": "ResourcesAvailable", "message": "All resources available", "lastTransitionTime": "2025-05-14T09:37:25Z" }
        ],
        "resourceStatus": {
            "manifests": [
                {
                    "resourceMeta": { "ordinal": 0, "group": "apps", "version": "v1", "kind": "Deployment", "resource": "deployments", "name": "nginx", "namespace": "default" },
                    "conditions": [{ "type": "Applied", "status": "True", "reason": "AppliedManifestComplete", "message": "Resource applied", "lastTransitionTime": "2025-05-14T09:37:25Z" }],
                    "statusFeedback": { "values": [{ "name": "readyReplicas", "fieldValue": { "type": "Integer", "integer": 2 } }, { "name": "replicas", "fieldValue": { "type": "Integer", "integer": 2 } }] }
                }
            ]
        }
    },
    {
        "id": "mw-2",
        "name": "deploy-nginx",
        "namespace": "ocm-spoke2",
        "labels": { "work.open-cluster-management.io/manifestworkreplicaset": "default.deploy-nginx" },
        "creationTimestamp": "2025-05-14T09:35:54Z",
        "conditions": [
            { "type": "Applied", "status": "True", "reason": "WorkApplied", "message": "All resources applied", "lastTransitionTime": "2025-05-14T09:37:25Z" },
            { "type": "Available", "status": "True", "reason": "ResourcesAvailable", "message": "All resources available", "lastTransitionTime": "2025-05-14T09:37:25Z" }
        ],
        "resourceStatus": {
            "manifests": [
                { "resourceMeta": { "ordinal": 0, "group": "apps", "version": "v1", "kind": "Deployment", "resource": "deployments", "name": "nginx", "namespace": "default" }, "conditions": [{ "type": "Applied", "status": "True", "reason": "AppliedManifestComplete", "message": "Resource applied", "lastTransitionTime": "2025-05-14T09:37:25Z" }] }
            ]
        }
    }
]

MANIFEST_WORK_REPLICA_SETS = [
    {
        "id": "mwrs-nginx-1",
        "name": "nginx-deployment",
        "namespace": "default",
        "placementRefs": [{ "name": "all-clusters", "rolloutStrategyType": "All" }],
        "conditions": [
            { "type": "PlacementVerified", "status": "True", "reason": "AsExpected", "message": "Placement verified", "lastTransitionTime": "2025-05-14T09:35:54Z" },
            { "type": "ManifestworkApplied", "status": "True", "reason": "AsExpected", "message": "All ManifestWorks applied", "lastTransitionTime": "2025-05-14T09:36:18Z" }
        ],
        "summary": { "total": 2, "available": 2, "progressing": 0, "degraded": 0, "applied": 2 },
        "placementsSummary": [
            { "name": "all-clusters", "availableDecisionGroups": "1/1", "summary": { "total": 2, "available": 2, "progressing": 0, "degraded": 0, "applied": 2 } }
        ],
        "creationTimestamp": "2025-05-14T09:35:54Z",
        "manifestCount": 2
    }
]

MANAGED_RESOURCES = [
    {
        "id": "cluster1/deploy-nginx/0",
        "kind": "Deployment",
        "apiVersion": "apps/v1",
        "name": "nginx",
        "namespace": "default",
        "cluster": "cluster1",
        "manifestWorkName": "deploy-nginx",
        "ordinal": 0,
        "status": "Applied",
        "conditions": [{ "type": "Applied", "status": "True", "reason": "AppliedManifestComplete", "message": "Resource applied", "lastTransitionTime": "2025-05-20T08:52:35Z" }],
        "statusFeedback": { "values": [{ "name": "readyReplicas", "fieldValue": { "type": "Integer", "integer": 2 } }, { "name": "replicas", "fieldValue": { "type": "Integer", "integer": 2 } }] },
        "rawResource": { "apiVersion": "apps/v1", "kind": "Deployment", "metadata": { "name": "nginx", "namespace": "default" }, "spec": { "replicas": 2 } }
    },
    {
        "id": "cluster1/deploy-nginx/1",
        "kind": "Service",
        "apiVersion": "v1",
        "name": "nginx-svc",
        "namespace": "default",
        "cluster": "cluster1",
        "manifestWorkName": "deploy-nginx",
        "ordinal": 1,
        "status": "Applied",
        "conditions": [{ "type": "Applied", "status": "True", "reason": "AppliedManifestComplete", "message": "Resource applied", "lastTransitionTime": "2025-05-20T08:52:35Z" }],
        "statusFeedback": { "values": [{ "name": "clusterIP", "fieldValue": { "type": "String", "string": "10.96.0.42" } }] },
        "rawResource": { "apiVersion": "v1", "kind": "Service", "metadata": { "name": "nginx-svc", "namespace": "default" } }
    }
]

class ACMSPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Authorization')
        # Embeddable inside the Meghadoot product; never cache the rebranded assets.
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_HEAD(self):
        # Reuse GET logic for SPA path resolution, but only send headers
        path_without_query = self.path.split('?')[0]
        _, ext = os.path.splitext(path_without_query)
        is_api = path_without_query.startswith('/api/')
        filepath = self.translate_path(self.path)
        if not os.path.exists(filepath) and not ext and not is_api:
            self.path = '/index.html'
        return super().do_HEAD()

    def do_GET(self):
        path_without_query = self.path.split('?')[0]
        
        # 1. API: Clusters
        if path_without_query == '/api/clusters':
            self.send_json(CLUSTERS)
            return

        # 2. API: Addons per cluster
        match = re.match(r'^/api/clusters/([^/]+)/addons$', path_without_query)
        if match:
            cluster_name = match.group(1)
            cluster_addons = [a for a in ADDONS if a["namespace"] == cluster_name]
            self.send_json(cluster_addons)
            return

        # 3. API: Cluster Sets
        if path_without_query == '/api/clustersets':
            self.send_json(CLUSTER_SETS)
            return

        # 4. API: Placements
        if path_without_query == '/api/placements':
            self.send_json(PLACEMENTS)
            return

        # 5. API: Placement Decisions
        if path_without_query == '/api/placementdecisions':
            self.send_json(PLACEMENT_DECISIONS)
            return

        # 6. API: Decisions for a specific placement
        match = re.match(r'^/api/namespaces/([^/]+)/placements/([^/]+)/placementdecisions$', path_without_query)
        if match:
            namespace = match.group(1)
            placement_name = match.group(2)
            # Find decision corresponding to placement
            dec_name = f"{placement_name}-decision-1"
            if placement_name == "global":
                dec_name = "global-decision-1"
            
            p_decisions = [d for d in PLACEMENT_DECISIONS if d["name"] == dec_name and d["namespace"] == namespace]
            self.send_json(p_decisions)
            return

        # 7. API: Manifest Works
        if path_without_query == '/api/manifestworks':
            self.send_json(MANIFEST_WORKS)
            return

        # 8. API: Manifest Work Replica Sets
        if path_without_query == '/api/manifestworkreplicasets':
            self.send_json(MANIFEST_WORK_REPLICA_SETS)
            return

        # 9. API: Resources
        if path_without_query == '/api/resources':
            available_kinds = sorted(list(set(r["kind"] for r in MANAGED_RESOURCES)))
            clusters = sorted(list(set(r["cluster"] for r in MANAGED_RESOURCES)))
            namespaces = sorted(list(set(r["namespace"] for r in MANAGED_RESOURCES if r.get("namespace"))))
            
            res_list = {
                "resources": MANAGED_RESOURCES,
                "availableKinds": available_kinds,
                "clusters": clusters,
                "namespaces": namespaces
            }
            self.send_json(res_list)
            return

        # Serve static files or fallback to index.html for SPA routing
        _, ext = os.path.splitext(path_without_query)
        is_api = path_without_query.startswith('/api/')

        filepath = self.translate_path(self.path)
        if not os.path.exists(filepath) and not ext and not is_api:
            self.path = '/index.html'

        return super().do_GET()

    def do_POST(self):
        # Absorb any POST (auth, telemetry, etc.) with an empty 200
        content_length = int(self.headers.get('Content-Length', 0))
        if content_length:
            self.rfile.read(content_length)
        self.send_json({})

    def send_json(self, data):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), ACMSPAHandler) as httpd:
            print(f"Serving ACM Dashboard at http://localhost:{PORT}...")
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f"Error starting server: {e}", file=sys.stderr)
        sys.stderr.flush()
