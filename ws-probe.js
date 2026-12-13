const tls = require('tls');
const crypto = require('crypto');

function wsProbe(host, path, timeout = 15000) {
  return new Promise(resolve => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = [
      `GET ${path} HTTP/1.1`,
      `Host: ${host}`,
      'Connection: Upgrade',
      'Upgrade: websocket',
      'Sec-WebSocket-Version: 13',
      `Sec-WebSocket-Key: ${key}`,
      'Sec-WebSocket-Protocol: earlydata',
      '', ''
    ].join('\r\n');

    let buf = '';
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false }, () => {
      s.write(req);
    });
    const t = setTimeout(() => { s.destroy(); resolve({ status: 'TIMEOUT' }); }, timeout);
    s.on('data', d => {
      buf += d.toString('latin1');
      if (buf.includes('\r\n')) {
        if (/^HTTP\/1\.1 (\d{3})/.test(buf)) {
          const m = buf.match(/^HTTP\/1\.1 (\d{3})/);
          clearTimeout(t); s.destroy();
          resolve({ status: m[1], head: buf.split('\r\n').slice(0,4).join(' | ') });
        }
      }
    });
    s.on('error', e => { clearTimeout(t); resolve({ status: 'ERR', err: e.message }); });
    s.on('close', () => { clearTimeout(t); resolve({ status: 'CLOSED', head: buf.split('\r\n')[0] || '' }); });
  });
}

(async () => {
  const host = 'beiyong.zhengzheng999.kdns.fr';
  for (const p of ['/ws']) {
    for (let i = 1; i <= 3; i++) {
      const r = await wsProbe(host, p);
      console.log(`try${i}`, p, '=>', JSON.stringify(r));
    }
  }
})();
