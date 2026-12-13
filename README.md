# SciNet Node - 科学上网节点

基于 [outplane-vless](https://github.com/KJGX66F/outplane-vless) 模板的科学上网节点。

## 协议支持

| 协议 | 传输 | 优先级 | 说明 |
|------|------|--------|------|
| Hysteria 2 (hy2) | UDP/QUIC | 1 (首选) | 低延迟，快速 |
| TUIC v5 | UDP/QUIC | 2 | 认证传输 |
| VLESS + WebSocket | TCP/WS+TLS | 3 (兼容) | 通用模板 |

## 部署

### Netlify (推荐)
1. Fork 本仓库
2. 在 Netlify 导入仓库
3. 设置环境变量 `UUID`, `DOMAIN`, `WS_PATH`
4. 部署

### Docker
```bash
docker build -t scinet-node .
docker run -e UUID=your-uuid -e PORT=8080 -p 8080:8080 scinet-node
```

### 本地开发
```bash
npm install
npm start
```

## 客户端

- v2rayN / Shadowrocket: 导入分享链接
- Mihomo / Clash Meta: 使用 YAML 配置
- sing-box: 支持所有三种协议