import http.server
import socketserver
import urllib.error
import urllib.request

API = "http://api:80"
FAST_TRACK = "http://fast-track:80"
SKIP = {"content-length", "transfer-encoding", "connection"}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = urllib.request.build_opener(NoRedirect)


class Proxy(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _proxy(self):
        base = FAST_TRACK if self.path.startswith("/s/") else API
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else None

        req = urllib.request.Request(base + self.path, data=body, method=self.command)
        for key, value in self.headers.items():
            if key.lower() in SKIP:
                continue
            req.add_header(key, value)

        try:
            resp = opener.open(req)
            status = resp.status
            headers = list(resp.headers.items())
            data = resp.read()
        except urllib.error.HTTPError as exc:
            status = exc.code
            headers = list(exc.headers.items())
            data = exc.read()

        self.send_response(status)
        for key, value in headers:
            if key.lower() in SKIP:
                continue
            self.send_header(key, value)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    do_GET = _proxy
    do_POST = _proxy
    do_PUT = _proxy
    do_PATCH = _proxy
    do_DELETE = _proxy
    do_HEAD = _proxy
    do_OPTIONS = _proxy

    def log_message(self, *args):
        pass


def main():
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("0.0.0.0", 80), Proxy) as server:
        print("gateway listening on :80")
        server.serve_forever()


if __name__ == "__main__":
    main()
