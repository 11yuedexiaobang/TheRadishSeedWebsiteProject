# certs/ - TLS 证书目录

本目录存放 Nginx 反向代理（`frontend/nginx.conf`）使用的 TLS 证书：

- `fullchain.pem` — 证书链（自签：CN=localhost，SAN: localhost, 127.0.0.1，有效期 10 年）
- `privkey.pem` — 私钥（请勿外传！）

## 当前证书

为**自签证书**，用于本地/内网测试 HTTPS（浏览器会提示不安全，需手动信任或加例外）。

## 生产环境替换为真实证书（推荐 Let's Encrypt 免费证书）

1. 在服务器上申请证书（需先解析域名 A 记录到服务器）：
   ```bash
   certbot certonly --standalone -d your-domain.com --email you@example.com --agree-tos --no-eff-email
   ```
2. 将证书复制为本目录的两个文件：
   ```bash
   cp /etc/letsencrypt/live/your-domain.com/fullchain.pem ./certs/fullchain.pem
   cp /etc/letsencrypt/live/your-domain.com/privkey.pem   ./certs/privkey.pem
   ```
3. 重启前端容器生效：
   ```bash
   docker compose restart frontend
   ```
4. 续期（证书 90 天有效，每月自动续期并重载）：
   ```bash
   0 3 1,15 * * certbot renew --quiet && docker compose exec frontend nginx -s reload
   ```

## 重新生成自签证书（可选）

```bash
openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
  -keyout certs/privkey.pem -out certs/fullchain.pem \
  -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```
