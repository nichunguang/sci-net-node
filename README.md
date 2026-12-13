# Beiyong Node — VLESS-WS over Cloudflare Tunnel

实测可用的科学上网节点 + Netlify 订阅面板。

## 现状（已实测）

| 项目 | 值 |
| --- | --- |
| 节点地址 | `beiyong.zhengzheng999.kdns.fr` |
| 端口 | `443` |
| 传输 / 安全 | `ws` / `tls` |
| Path | `/ws` |
| UUID | `ff54e22b-399c-4210-864e-ee95c1a6a774` |
| 隧道 ID | `d87e3498-2104-48cd-87f7-6963e0e3a17e` |

验证结果：

- 隧道：`readyConnections: 4`（QUIC）
- WebSocket：`HTTP/1.1 101 Switching Protocols` ×3
- 真实出网：经节点 `http://cp.cloudflare.com/generate_204` → `204`，1.58s

## 节点链接

```
vless://ff54e22b-399c-4210-864e-ee95c1a6a774@beiyong.zhengzheng999.kdns.fr:443?encryption=none&security=tls&sni=beiyong.zhengzheng999.kdns.fr&fp=chrome&type=ws&host=beiyong.zhengzheng999.kdns.fr&path=%2Fws#Beiyong-VLESS-WS
```

订阅 base64 与 Clash / sing-box 配置见面板页面。

## 架构

```
客户端 --(VLESS/WS/TLS:443)--> Cloudflare 边缘
        --(CNAME -> d87e3498...cfargotunnel.com)--> 隧道
        --(ingress http://127.0.0.1:8001)--> xray (VLESS-WS)
```

## 为什么 hy2 / tuic 不可用

- Cloudflare Tunnel 的 ingress 只转发 HTTP/WebSocket，QUIC 原生 UDP 无法穿透
- 本机到 CF 边缘 UDP 7844 可通（隧道就靠它），但 UDP 443 直连测试无响应
- 结论：这条链路只能走 VLESS-WS；hy2/tuic 需要具备公网 UDP 端口的 VPS

## 关于 Netlify

Netlify 无容器运行时、无入站 UDP，Functions 为短生命周期请求响应模型，无法承载 VLESS 的长连接隧道。
因此 Netlify 在此方案中只承担**订阅面板**（静态页），流量出口在节点侧。

## 目录

- `bin/` — xray / cloudflared 可执行文件（不提交）
- `run/xray-config.json` — 服务端 VLESS-WS 配置
- `run/client-config.json` — 本地验证用客户端配置
- `build-panel.js` — 生成面板静态页
- `Dockerfile` / `start.sh` — 可部署到任意 Docker 平台的模板（Cloudflare Tunnel + xray）
- `ws-probe.js` — WebSocket 101 握手探测

## 迁移到云端（不依赖本机）

`Dockerfile` + `start.sh` 可直接部署到支持 Docker 的平台：

环境变量：`PORT=3000`、`XRAY_PORT=8001`、`UUID=<uuid>`、`WS_PATH=/ws`、`ARGO_AUTH=<隧道 token>`。
