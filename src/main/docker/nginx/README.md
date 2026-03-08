# Nginx Reverse Proxy Setup Guide

This directory contains the Nginx configuration to serve as a reverse proxy in front of your FraudMgt application.

## Files included:

- **Dockerfile** - Docker image definition for Nginx with health checks
- **nginx-http.conf** - HTTP-only configuration (recommended for development)
- **nginx.conf** - HTTPS configuration with SSL support (for production)

## Quick Start (HTTP - Development)

1. Build and start the stack with the updated `app.yml`:
```bash
npm run docker:app:up
```

2. Access the application at:
```
http://localhost
```

The Nginx proxy will forward requests to `http://fraudmgt-app:8080`.

## Configuration Details

### HTTP Configuration (nginx-http.conf)
- Listens on port 80
- Reverse proxies to the Java application on port 8080
- Includes gzip compression
- Security headers configured
- WebSocket support enabled

### HTTPS Configuration (nginx.conf)
- Listens on ports 80 (redirects to 443) and 443 (SSL)
- Requires SSL certificates to be mounted
- Enhanced security with TLS 1.2+ and strong ciphers

## Setting Up HTTPS for Production

### Generate Self-Signed Certificate (Testing Only)
```bash
mkdir -p ./nginx/certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ./nginx/certs/server.key \
  -out ./nginx/certs/server.crt \
  -subj "/C=US/ST=State/L=City/O=Organization/CN=fraudmgt.local"
```

### Update Docker Compose
In `src/main/docker/app.yml`, uncomment the volumes section:
```yaml
fraudmgt-nginx:
  build:
    context: ./nginx
    dockerfile: Dockerfile
  # ... other config ...
  volumes:
    - ./nginx/certs/server.crt:/etc/nginx/certs/server.crt
    - ./nginx/certs/server.key:/etc/nginx/certs/server.key
```

### Switch to HTTPS Configuration
Update the Dockerfile:
```dockerfile
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

Then rebuild and restart:
```bash
docker-compose -f src/main/docker/app.yml up -d --build
```

## Nginx Container Management

### View logs:
```bash
docker logs fraudmgt-nginx -f
```

### Restart:
```bash
docker-compose -f src/main/docker/app.yml restart fraudmgt-nginx
```

### Rebuild after configuration changes:
```bash
docker-compose -f src/main/docker/app.yml up -d --build
```

## Port Mapping

| Service | Internal Port | External Port | Access Via |
|---------|---------------|---------------|-----------|
| Nginx   | 80            | 80 (localhost)| http://localhost |
| Nginx   | 443           | 443 (localhost)| https://localhost |
| Java App| 8080          | None (internal)| Only via Nginx |
| MongoDB | 27017         | 27017         | localhost:27017 |

## Proxy Headers

The Nginx configuration forwards these important headers:
- `X-Real-IP` - Client's real IP address
- `X-Forwarded-For` - List of IPs passed through proxies
- `X-Forwarded-Proto` - Original protocol (http/https)
- `X-Forwarded-Host` - Original host
- `X-Forwarded-Port` - Original port

Your Java application should recognize these headers for accurate logging and session handling.

## Security Considerations

1. **Development Mode**: The HTTP configuration is suitable for local development only
2. **Production Mode**: Always use HTTPS with valid SSL certificates
3. **Firewall**: Remove `127.0.0.1:` prefix from port bindings to expose externally (only after security hardening)
4. **SSL Certificates**: Use valid certificates from a trusted Certificate Authority (CA) for production
5. **Headers**: Security headers are configured but review them based on your application's needs

## Troubleshooting

### Application not reachable
- Verify `fraudmgt-app` service is running: `docker ps`
- Check logs: `docker logs fraudmgt-nginx`

### SSL certificate errors
- Ensure certificate files exist in `./nginx/certs/`
- Check file permissions
- Verify paths in docker-compose volumes

### 502 Bad Gateway
- Verify the backend application is healthy
- Check if `fraudmgt-app` is running
- Review proxy_pass endpoint in nginx configuration

## Advanced Configuration

To modify Nginx behavior:
1. Edit the configuration file (nginx-http.conf or nginx.conf)
2. Rebuild the Docker image: `docker-compose -f src/main/docker/app.yml build fraudmgt-nginx`
3. Restart the service: `docker-compose -f src/main/docker/app.yml up -d`

Common modifications:
- Cache settings: Add `proxy_cache` directives
- Load balancing: Add multiple upstream servers
- Rate limiting: Add `limit_req` directives
- Access control: Add `allow`/`deny` directives per location
