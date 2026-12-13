/**
 * Netlify Function: API handler
 * Returns status, protocol list, and share links
 */
const crypto = require('crypto');

const UUID = process.env.UUID || crypto.randomUUID();
const DOMAIN = process.env.DOMAIN || '';
const WS_PATH = process.env.WS_PATH || '/ws';

const PROTOCOLS = {
  hy2: { tag: 'hy2', name: 'Hysteria 2', transport: 'udp', priority: 1 },
  tuic: { tag: 'tuic', name: 'TUIC v5', transport: 'udp', priority: 2 },
  vless: { tag: 'vless', name: 'VLESS + WebSocket', transport: 'tcp+ws', priority: 3 },
};

function generateLinks(host, uuid, wsPath) {
  const encodedPath = encodeURIComponent(wsPath);
  return {
    hy2: `hy2://${uuid}@${host}:443?sni=${host}&insecure=1#SciNet-HY2`,
    tuic: `tuic://${uuid}:${uuid.substring(0,8)}@${host}:443?sni=${host}&alpn=h3#SciNet-TUIC`,
    vless: `vless://${uuid}@${host}:443?encryption=none&security=tls&sni=${host}&type=ws&host=${host}&path=${encodedPath}#SciNet-VLESS`,
  };
}

exports.handler = async (event) => {
  const path = event.path || event.rawPath || '/';
  const host = DOMAIN || event.headers?.host || 'localhost';
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
  };

  if (path === '/api/status' || path.endsWith('/status')) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: 'running',
        uuid: UUID,
        domain: host,
        wsPath: WS_PATH,
        protocols: Object.values(PROTOCOLS),
      }),
    };
  }

  if (path === '/api/link' || path.endsWith('/link')) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        uuid: UUID,
        domain: host,
        wsPath: WS_PATH,
        links: generateLinks(host, UUID, WS_PATH),
      }),
    };
  }

  if (path === '/api/protocols' || path.endsWith('/protocols')) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ protocols: Object.values(PROTOCOLS) }),
    };
  }

  return {
    statusCode: 404,
    headers,
    body: JSON.stringify({ error: 'Not found' }),
  };
};