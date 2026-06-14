import http.server
import socketserver
import os
import sys

PORT = 3005
DIRECTORY = "repos/openshift-console/dist"

class OpenShiftSPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Authorization')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        path_without_query = self.path.split('?')[0]
        _, ext = os.path.splitext(path_without_query)

        filepath = self.translate_path(self.path)
        if not os.path.exists(filepath) and not ext:
            self.path = '/index.html'

        return super().do_GET()

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), OpenShiftSPAHandler) as httpd:
            print(f"Serving OpenShift Console Simulator at http://localhost:{PORT}...")
            sys.stdout.flush()
            httpd.serve_forever()
    except Exception as e:
        print(f"Error starting server: {e}", file=sys.stderr)
        sys.stderr.flush()
