const fs = require('fs');
const path = require('path');

const UUID = 'ff54e22b-399c-4210-864e-ee95c1a6a774';
const HOST = 'beiyong.zhengzheng999.kdns.fr';
const WS_PATH = '/ws';

const vless = `vless://${UUID}@${HOST}:443?encryption=none&security=tls&sni=${HOST}&fp=chrome&type=ws&host=${HOST}&path=${encodeURIComponent(WS_PATH)}#Beiyong-VLESS-WS`;
const sub = Buffer.from(vless).toString('base64');

const clash = `# Mihomo / Clash Meta
proxies:
  - name: Beiyong-VLESS
    type: vless
    server: ${HOST}
    port: 443
    uuid: ${UUID}
    network: ws
    tls: true
    udp: true
    servername: ${HOST}
    client-fingerprint: chrome
    ws-opts:
      path: "${WS_PATH}"
      headers:
        Host: ${HOST}

proxy-groups:
  - name: PROXY
    type: select
    proxies: [Beiyong-VLESS, DIRECT]

rules:
  - MATCH,PROXY
`;

const singbox = `{
  "outbounds": [
    {
      "type": "vless",
      "tag": "beiyong",
      "server": "${HOST}",
      "server_port": 443,
      "uuid": "${UUID}",
      "tls": {
        "enabled": true,
        "server_name": "${HOST}",
        "utls": { "enabled": true, "fingerprint": "chrome" }
      },
      "transport": {
        "type": "ws",
        "path": "${WS_PATH}",
        "headers": { "Host": "${HOST}" }
      }
    }
  ]
}`;

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Beiyong Node · VLESS-WS</title>
<style>
  :root { --bg:#0b0d12; --card:#141821; --line:#232a36; --txt:#e6e9ef; --dim:#8b95a7; --acc:#38bdf8; --ok:#34d399; --no:#f87171; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:var(--bg); color:var(--txt); font-family:-apple-system,"Segoe UI","Noto Sans SC",system-ui,sans-serif; padding:32px 16px; }
  .wrap { max-width:760px; margin:0 auto; }
  h1 { font-size:22px; font-weight:650; letter-spacing:.3px; }
  .sub { color:var(--dim); font-size:13px; margin:6px 0 24px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px; margin-bottom:14px; }
  .ttl { font-size:11px; letter-spacing:1.4px; text-transform:uppercase; color:var(--dim); margin-bottom:12px; }
  .row { display:flex; gap:10px; align-items:center; justify-content:space-between; padding:7px 0; border-bottom:1px solid #1b212c; font-size:13.5px; }
  .row:last-child { border-bottom:none; }
  .k { color:var(--dim); }
  .v { font-family:ui-monospace,Consolas,monospace; font-size:12.5px; word-break:break-all; text-align:right; }
  .pill { font-size:11px; padding:2px 8px; border-radius:99px; }
  .ok { background:#0d2f24; color:var(--ok); }
  .no { background:#331b1b; color:var(--no); }
  code { display:block; background:#0a0d13; border:1px solid var(--line); border-radius:8px; padding:12px; font-family:ui-monospace,Consolas,monospace; font-size:12px; line-height:1.6; color:#9ddcff; word-break:break-all; cursor:pointer; margin-bottom:10px; }
  .hint { font-size:11.5px; color:var(--dim); margin-top:-4px; margin-bottom:12px; }
  .steps { font-size:13px; line-height:1.9; color:#c3cad8; }
  .steps b { color:var(--txt); font-weight:600; }
  .foot { color:#5b6473; font-size:11.5px; text-align:center; margin-top:22px; }
  .toast { position:fixed; left:50%; bottom:26px; transform:translateX(-50%); background:var(--acc); color:#04121c; padding:8px 18px; border-radius:8px; font-size:13px; opacity:0; transition:.25s; pointer-events:none; }
  .toast.show { opacity:1; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Beiyong Node</h1>
  <div class="sub">VLESS + WebSocket + TLS · 经 Cloudflare 隧道承载</div>

  <div class="card">
    <div class="ttl">节点状态</div>
    <div class="row"><span class="k">隧道连接</span><span class="v"><span class="pill ok">4 条 QUIC 连接</span></span></div>
    <div class="row"><span class="k">WebSocket 握手</span><span class="v"><span class="pill ok">101 Switching</span></span></div>
    <div class="row"><span class="k">实际出网</span><span class="v"><span class="pill ok">204 · 1.58s</span></span></div>
    <div class="row"><span class="k">hy2 / tuic</span><span class="v"><span class="pill no">隧道仅转 HTTP/WS</span></span></div>
  </div>

  <div class="card">
    <div class="ttl">节点参数</div>
    <div class="row"><span class="k">地址</span><span class="v">${HOST}</span></div>
    <div class="row"><span class="k">端口</span><span class="v">443</span></div>
    <div class="row"><span class="k">UUID</span><span class="v">${UUID}</span></div>
    <div class="row"><span class="k">路径</span><span class="v">${WS_PATH}</span></div>
    <div class="row"><span class="k">传输 / 安全</span><span class="v">ws / tls</span></div>
    <div class="row"><span class="k">SNI / Host</span><span class="v">${HOST}</span></div>
  </div>

  <div class="card">
    <div class="ttl">分享链接（点击复制）</div>
    <div class="hint">VLESS 链接 — 导入 v2rayN / Shadowrocket / NekoBox</div>
    <code onclick="cp(this)">${esc(vless)}</code>
    <div class="hint">订阅（base64）— v2rayN 订阅分组可直接粘贴</div>
    <code onclick="cp(this)">${esc(sub)}</code>
  </div>

  <div class="card">
    <div class="ttl">Mihomo / Clash Meta</div>
    <code onclick="cp(this)">${esc(clash)}</code>
  </div>

  <div class="card">
    <div class="ttl">sing-box</div>
    <code onclick="cp(this)">${esc(singbox)}</code>
  </div>

  <div class="card">
    <div class="ttl">使用步骤</div>
    <div class="steps">
      <b>1.</b> 复制上面 VLESS 链接<br>
      <b>2.</b> v2rayN：服务器 → 从剪贴板导入批量 URL<br>
      <b>3.</b> Shadowrocket：右上角 + → 从剪贴板导入<br>
      <b>4.</b> 选中节点 → 设为活动节点 → 开代理
    </div>
  </div>

  <div class="foot">本页由 Netlify 托管 · 隧道与出口在节点侧，页面本身不承载流量</div>
</div>
<div class="toast" id="t">已复制</div>
<script>
function cp(el){ navigator.clipboard.writeText(el.textContent.trim()).then(()=>{const t=document.getElementById('t');t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1200);}); }
</script>
</body>
</html>`;

const out = path.join('D:\\工作区\\sci-net-node', 'deploy-src');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html, 'utf8');
console.log('written', path.join(out, 'index.html'), html.length, 'bytes');
