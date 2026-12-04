This guide documents the full process for deploying an Angular frontend and ASP.NET backend using Docker, Nginx, SQL Server, and Cloudflare Tunnel without exposing any public server ports.

# Architecture

```
Internet
    │
    ▼
Cloudflare DNS
    │
    ▼
Cloudflare Tunnel
    │
    ▼
Nginx Container
    │
    ├── Angular Frontend
    │
    └── ASP.NET API
            │
            ▼
        SQL Server
```

Benefits:

- No public IP required
- No port forwarding
- HTTPS handled by Cloudflare
- Hide server from the internet
- Free SSL certificate

---

# Prerequisites

## Domain Name

Purchase or use an existing domain.

Example:

```
vnwl-management.kbooking.top
```

## Server

Ubuntu Server / VPS / WSL

Required software:

```bash
docker
docker compose
cloudflared
```

---

# Step 1: Configure Domain in Cloudflare

## Add Domain

Open:

```
https://dash.cloudflare.com
```

Add your domain.

Example:

```
kbooking.top
```

Cloudflare will provide nameservers:

Example:

```
john.ns.cloudflare.com
rose.ns.cloudflare.com
```

---

## Update Nameservers

Login to your domain provider.

Replace current nameservers with Cloudflare nameservers.

Example:

```
john.ns.cloudflare.com
rose.ns.cloudflare.com
```

Wait until Cloudflare shows:

```
Active
```

---

# Step 2: Install Cloudflared

## Ubuntu / WSL

```bash
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb

sudo dpkg -i cloudflared-linux-amd64.deb
```

Verify:

```bash
cloudflared version
```

---

# Step 3: Authenticate Cloudflared

Run:

```bash
cloudflared tunnel login
```

Browser opens.

Select your domain.

Authorize Cloudflare Tunnel.

After success:

```
~/.cloudflared/cert.pem
```

is created.

---

# Step 4: Create Tunnel

Create tunnel:

```bash
cloudflared tunnel create vnwl-tunnel
```

Output:

```
Tunnel ID:
d401b4e6-7a47-4eb0-b9b4-a84f31029b8e
```

Credential file generated:

```
d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json
```

Example:

```
~/.cloudflared/d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json
```

Save:

- Tunnel ID
- JSON file

These are required for deployment.

---

# Step 5: Create DNS Route

Map hostname to tunnel.

```bash
cloudflared tunnel route dns vnwl-tunnel vnwl-management.kbooking.top
```

Verify in Cloudflare DNS.

You should see:

```
Type: CNAME
Name: vnwl-management
Target: <tunnel-id>.cfargotunnel.com
```

---

# Step 6: Project Structure

```
project-root
│
├── backend
│   └── Dockerfile
│
├── frontend
│
├── nginx
│   ├── Dockerfile
│   └── nginx.conf
│
├── cloudflared
│   ├── config.yml
│   └── d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json
│
└── docker-compose.yml
```

---

# Step 7: Configure Cloudflare Tunnel

Create:

```
cloudflared/config.yml
```

```yaml
tunnel: d401b4e6-7a47-4eb0-b9b4-a84f31029b8e

credentials-file: /etc/cloudflared/d401b4e6-7a47-4eb0-b9b4-a84f31029b8e.json

ingress:
  - hostname: vnwl-management.kbooking.top
    service: http://nginx:80

  - service: http_status:404
```

Explanation:

```yaml
service: http://nginx:80
```

means tunnel forwards requests directly to the nginx container.

---

# Step 8: Configure Nginx

Create:

```
nginx/nginx.conf
```

```
server {
    listen 80;
    server_name vnwl-management.kbooking.top;

    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://api:8080;
        proxy_http_version 1.1;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';

        proxy_set_header Host $host;

        proxy_cache_bypass $http_upgrade;

        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /account {
        proxy_pass http://api:8080;
    }

    location /connect {
        proxy_pass http://api:8080;
    }

    location /.well-known {
        proxy_pass http://api:8080;
    }
}
```

Purpose:

| Route | Target |
| --- | --- |
| / | Angular |
| /api | ASP.NET API |
| /account | Identity |
| /connect | OpenIddict |
| /.well-known | OpenIddict Discovery |

---

# Step 9: Nginx Dockerfile

Create:

```
nginx/Dockerfile
```

Example:

```docker
# Build stage for Frontend
FROM node:20-alpine AS build-frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build:prod

# Final stage: Nginx
FROM nginx:alpine
COPY --from=build-frontend /app/dist/frontend/browser /usr/share/nginx/html
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

```

Adjust Angular build path if needed.

---

# Step 10: Backend Dockerfile

Example: inside API project (Clean Architecture)

```docker
# See https://aka.ms/customizecontainer to learn how to customize your debug container and how Visual Studio uses this Dockerfile to build your images for faster debugging.

# This stage is used when running from VS in fast mode (Default for Debug configuration)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
USER $APP_UID
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

# This stage is used to build the service project
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY ["Directory.Build.props", "."]
COPY ["VNWLBuddy.API/VNWLBuddy.API.csproj", "VNWLBuddy.API/"]
COPY ["VNWLBuddy.Application/VNWLBuddy.Application.csproj", "VNWLBuddy.Application/"]
COPY ["VNWLBuddy.Domain/VNWLBuddy.Domain.csproj", "VNWLBuddy.Domain/"]
COPY ["VNWLBuddy.Infrastructure/VNWLBuddy.Infrastructure.csproj", "VNWLBuddy.Infrastructure/"]
RUN dotnet restore "./VNWLBuddy.API/VNWLBuddy.API.csproj"
COPY . .
WORKDIR "/src/VNWLBuddy.API"
RUN dotnet build "./VNWLBuddy.API.csproj" -c $BUILD_CONFIGURATION -o /app/build

# This stage is used to publish the service project to be copied to the final stage
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "./VNWLBuddy.API.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# This stage is used in production or when running from VS in regular mode (Default when not using the Debug configuration)
FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "VNWLBuddy.API.dll"]
```

---

# Step 11: Docker Compose

Create:

```
docker-compose.yml
```

```yaml
version: "3.8"

services:

  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    container_name: vnwl-buddy-sqlserver

    environment:
      - ACCEPT_EULA=Y
      - MSSQL_SA_PASSWORD=${MSSQL_SA_PASSWORD}

    ports:
      - "1434:1433"

    volumes:
      - sqlserver_data:/var/opt/mssql

    networks:
      - vnwl-network

    restart: unless-stopped

  api:
    build:
      context: ./backend
      dockerfile: VNWLBuddy.API/Dockerfile

    container_name: vnwl-buddy-api

    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ASPNETCORE_URLS=http://+:8080

      - ConnectionStrings__DefaultConnection=Server=sqlserver;Database=VNWLBuddy;User Id=sa;Password=${MSSQL_SA_PASSWORD};TrustServerCertificate=True;

    depends_on:
      - sqlserver

    networks:
      - vnwl-network

    restart: unless-stopped

  nginx:
    build:
      context: .
      dockerfile: nginx/Dockerfile

    container_name: vnwl-buddy-nginx

    ports:
      - "80:80"

    depends_on:
      - api

    networks:
      - vnwl-network

    restart: unless-stopped

  cloudflared:
    image: cloudflare/cloudflared:latest

    container_name: vnwl-buddy-tunnel

    command: tunnel run

    volumes:
      - ./cloudflared:/etc/cloudflared

    networks:
      - vnwl-network

    restart: unless-stopped

networks:
  vnwl-network:
    driver: bridge

volumes:
  sqlserver_data:
```

---

# Step 12: Environment Variables

Create:

```
.env
```

```
MSSQL_SA_PASSWORD=YourStrongPassword123!
```

---

---

# Step 14: Start Deployment

Build and start:

```bash
docker compose up -d --build
```

Check:

```bash
docker ps
```

Expected:

```
vnwl-buddy-api
vnwl-buddy-nginx
vnwl-buddy-sqlserver
vnwl-buddy-tunnel
```

---

# Step 15: Verify Tunnel

Check logs:

```bash
docker logs -f vnwl-buddy-tunnel
```

Expected:

```
Registered tunnel connection
Connected to Cloudflare edge
```

---

# Step 16: Verify Website

Open:

```
https://vnwl-management.kbooking.top
```

Expected:

- Angular frontend loads
- API requests work
- HTTPS active
- Cloudflare certificate active

---

# Common Troubleshooting

## Tunnel Not Connecting

Check:

```bash
docker logs vnwl-buddy-tunnel
```

Verify:

```
config.yml
json credential file
tunnel id
```

all match.

---

## 502 Bad Gateway

Verify:

```bash
docker exec -it vnwl-buddy-nginx sh
```

Test:

```bash
curl http://api:8080/swagger
```

If failed:

- API container not running
- Wrong port

---

## Angular Refresh Returns 404

Ensure:

```
try_files $uri $uri/ /index.html;
```

exists.

---

## OpenIddict Login Fails

Ensure Nginx proxies:

```
/account
/connect
/.well-known
```

to API.

Also ensure ASP.NET trusts forwarded headers:

```csharp
app.UseForwardedHeaders();
```

and configure:

```csharp
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor |
        ForwardedHeaders.XForwardedProto;
});
```

---

# Recommended Production Improvements

### Remove SQL Port Exposure

Instead of:

```yaml
ports:
  - "1434:1433"
```

use:

```yaml
expose:
  - "1433"
```

Database stays internal.

### Use Docker Secrets

Avoid storing SA passwords in compose files.

### Enable Health Checks

Add healthchecks for:

- SQL Server
- API
- Nginx

### Automatic Updates

Use:

```
Watchtower
```

for automated container updates.

### Backups

Schedule:

```bash
sqlcmd
```

or

```
Azure SQL Backup Strategy
```

for daily backups.

---

This setup provides a production-ready deployment where **Cloudflare Tunnel is the only public entry point**, Nginx serves Angular and proxies ASP.NET APIs, SQL Server remains private, and HTTPS is automatically handled by Cloudflare.