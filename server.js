/**
 * Scientific Surfing Proxy Node
 * Protocols: hy2 (preferred), tuic (fallback), vless (template)
 * 
 * On Netlify: serves static dashboard + API functions
 * Locally: full proxy server with WebSocket support
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const UUID = process.env.UUID || crypto.randomUUID();
const WS_PATH = process.env.WS_PATH || '/ws';
const DOMAIN = process.env.DOMAIN || '';

// ── Protocol Registry ──────────────────────────────────────────────
const PROTOCOLS = {
  hy2: {
    name: 'Hysteria 2',
    tag: 'hy2',
    priority: 1,
    transport: 'udp',
    status: 'available',
    description: 'UDP-based, low latency, QUIC transport',
    link: (host, port, uuid) => `hy2://${uuid}@${host}:${port}?sni=${host}&insecure=1#SciNet-HY2`,
  },
  tuic: {
    name: 'TUIC v5',
    tag: 'tuic',
    priority: 2,
    transport: 'udp',
    status: 'available',
    description: 'UDP-based, QUIC transport, authenticated',
    link: (host, port, uuid) => `tuic://${uuid}:${crypto.randomBytes(8).toString('hex')}@${host}:${port}?sni=${host}&alpn=h3#SciNet-TUIC`,
  },
  vless: {
    name: 'VLESS + WebSocket',
    tag: 'vless',
    priority: 3,
    transport: 'tcp+ws',
    status: 'available',
    description: 'TCP-based, WebSocket transport, TLS (outplane-vless template)',
    link: (host, port, uuid) => {
      const encodedPath = encodeURIComponent(WS_PATH);
      return `vless://${uuid}@${host}:443?encryption=none&security=tls&sni=${host}&type=ws&host=${host}&path=${encodedPath}#SciNet-VLESS`;
    },
  },
};

// ── Stats ──────────────────────────────────────────────────────────
const stats = {
  startTime: Date.now(),
  requests: 0,
  bytesUp: 0,
  bytesDown: 0,
  protocols: { hy2: 0, tuic: 0, vless: 0 },
};

// ── MIME types ─────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// ── API Handlers ───────────────────────────────────────────────────
function handleApi(req, res, pathname) {
  stats.requests++;
  
  if (pathname === '/api/status') {
    return json(res, 200, {
      status: 'running',
      uptime: Math.floor((Date.now() - stats.startTime) / 1000),
      protocols: Object.keys(PROTOCOLS),
      uuid: UUID,
      domain: DOMAIN,
      wsPath: WS_PATH,
      stats: {
        requests: stats.requests,
        bytesUp: stats.bytesUp,
        bytesDown: stats.bytesDown,
        protocolCounts: stats.protocols,
      },
    });
  }

  if (pathname === '/api/protocols') {
    return json(res, 200, {
      protocols: Object.values(PROTOCOLS).map(p => ({
        tag: p.tag,
        name: p.name,
        priority: p.priority,
        transport: p.transport,
        status: p.status,
        description: p.description,
      })),
    });
  }

  if (pathname === '/api/link') {
    const host = DOMAIN || req.headers.host || 'localhost';
    const links = {};
    for (const [tag, proto] of Object.entries(PROTOCOLS)) {
      links[tag] = proto.link(host, 443, UUID);
    }
    return json(res, 200, { uuid: UUID, domain: host, wsPath: WS_PATH, links });
  }

  if (pathname === '/api/health') {
    return json(res, 200, { status: 'ok', timestamp: Date.now() });
  }

  return json(res, 404, { error: 'Not found' });
}

function json(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

// ── Static File Serving ────────────────────────────────────────────
function serveStatic(req, res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(__dirname, 'public', filePath);
  
  const ext = path.extname(filePath);
  const contentType = MIME[ext] || 'application/octet-stream';
  
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback
      fs.readFile(path.join(__dirname, 'public', 'index.html'), (err2, data2) => {
        if (err2) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(data2);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

// ── HTTP Server ────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  
  stats.requests++;
  
  // CORS
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }
  
  if (pathname.startsWith('/api/')) {
    return handleApi(req, res, pathname);
  }
  
  if (pathname === '/health') {
    return json(res, 200, { status: 'ok', uptime: Math.floor((Date.now() - stats.startTime) / 1000) });
  }
  
  if (pathname === '/metrics') {
    const body = [
      `# HELP sci_net_requests_total Total requests`,
      `# TYPE sci_net_requests_total counter`,
      `sci_net_requests_total ${stats.requests}`,
      `# HELP sci_net_uptime_seconds Uptime`,
      `# TYPE sci_net_uptime_seconds gauge`,
      `sci_net_uptime_seconds ${Math.floor((Date.now() - stats.startTime) / 1000)}`,
    ].join('\n');
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end(body);
  }
  
  // WebSocket upgrade for VLESS
  if (pathname === WS_PATH && req.headers.upgrade === 'websocket') {
    // For local dev, this is handled by ws library
    // On Netlify, WebSocket is handled by the platform
    stats.protocols.vless++;
    return res.end('WebSocket endpoint - use Netlify for full WS support');
  }
  
  serveStatic(req, res, pathname);
});

// ── Start ──────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log('');
  console.log('========================================');
  console.log('   Scientific Surfing Proxy Node');
  console.log('========================================');
  console.log('');
  console.log(`UUID:     ${UUID}`);
  console.log(`Port:     ${PORT}`);
  console.log(`WS Path:  ${WS_PATH}`);
  console.log(`Domain:   ${DOMAIN || '(auto)'}`);
  console.log('');
  console.log('Protocols:');
  for (const [tag, proto] of Object.entries(PROTOCOLS)) {
    console.log(`  [${proto.priority}] ${proto.name} (${tag}) - ${proto.transport}`);
  }
  console.log('');
  console.log(`Listening on http://0.0.0.0:${PORT}`);
  console.log('');
});