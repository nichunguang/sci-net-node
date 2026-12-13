#!/bin/sh

PORT="${PORT:-8080}"
WS_PATH="${WS_PATH:-/ws}"

case "$WS_PATH" in
    /*) ;;
    *) WS_PATH="/$WS_PATH" ;;
esac

if [ -z "${UUID:-}" ]; then
    UUID="$(xray uuid)"
fi

echo ""
echo "========================================"
echo "   SciNet - 科学上网节点"
echo "========================================"
echo ""
echo "UUID: ${UUID}"
echo "PORT: ${PORT}"
echo "WS PATH: ${WS_PATH}"
echo ""

cat > /etc/xray/config.json <<EOF
{
  "log": { "loglevel": "warning" },
  "inbounds": [
    {
      "listen": "0.0.0.0",
      "port": ${PORT},
      "protocol": "vless",
      "settings": {
        "users": [{ "id": "${UUID}" }],
        "decryption": "none"
      },
      "streamSettings": {
        "network": "ws",
        "security": "none",
        "wsSettings": { "path": "${WS_PATH}" }
      }
    }
  ],
  "outbounds": [
    { "protocol": "freedom" }
  ]
}
EOF

echo "Starting Xray..."
xray run -c /etc/xray/config.json &
XRAY_PID=$!

sleep 2

echo "Starting Cloudflare Quick Tunnel..."
rm -f /tmp/cloudflared.log

cloudflared tunnel \
    --no-autoupdate \
    --url "http://127.0.0.1:${PORT}" \
    2>&1 | tee /tmp/cloudflared.log &
CF_PID=$!

echo "Waiting for Cloudflare Tunnel..."

TUNNEL_HOST=""
i=0

while [ "$i" -lt 60 ]; do
    TUNNEL_URL="$(grep -oE 'https://[A-Za-z0-9.-]+\.trycloudflare\.com' /tmp/cloudflared.log 2>/dev/null | head -n 1 || true)"
    if [ -n "$TUNNEL_URL" ]; then
        TUNNEL_HOST="$(echo "$TUNNEL_URL" | sed 's#https://##')"
        break
    fi
    sleep 1
    i=$((i + 1))
done

echo ""
echo "========================================"

if [ -n "$TUNNEL_HOST" ]; then
    echo ""
    echo "Cloudflare Tunnel created!"
    echo ""
    echo "Host: ${TUNNEL_HOST}"
    echo "Port: 443"
    echo "UUID: ${UUID}"
    echo "Transport: WebSocket"
    echo "Path: ${WS_PATH}"
    echo "TLS: true"
    echo ""

    ENCODED_PATH="$(echo "${WS_PATH}" | sed 's#/#%2F#g')"

    VLESS_LINK="vless://${UUID}@${TUNNEL_HOST}:443?encryption=none&security=tls&sni=${TUNNEL_HOST}&type=ws&host=${TUNNEL_HOST}&path=${ENCODED_PATH}#SciNet-VLESS"
    HY2_LINK="hy2://${UUID}@${TUNNEL_HOST}:443?sni=${TUNNEL_HOST}&insecure=1#SciNet-HY2"
    TUIC_LINK="tuic://${UUID}:${UUID:0:8}@${TUNNEL_HOST}:443?sni=${TUNNEL_HOST}&alpn=h3#SciNet-TUIC"

    echo "========================================"
    echo ""
    echo "VLESS LINK:"
    echo "${VLESS_LINK}"
    echo ""
    echo "HY2 LINK:"
    echo "${HY2_LINK}"
    echo ""
    echo "TUIC LINK:"
    echo "${TUIC_LINK}"
    echo ""
    echo "========================================"
else
    echo ""
    echo "Cloudflare tunnel hostname not detected."
    echo "Check cloudflared logs."
    echo ""
fi

# Keep alive
while true; do
    if ! kill -0 "${XRAY_PID}" 2>/dev/null; then
        echo "Xray stopped."
        exit 1
    fi
    if ! kill -0 "${CF_PID}" 2>/dev/null; then
        echo "cloudflared stopped."
        exit 1
    fi
    sleep 30
done