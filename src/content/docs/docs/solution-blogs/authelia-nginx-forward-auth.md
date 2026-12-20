---
title: "Authelia 拦住反代请求后，仍要核对 Cookie 域与策略"
description: "用 Authelia 4.39.28 和 Nginx auth_request 保护 HTTPS 应用，核对未登录跳转与登录后请求头，并记录 Cookie 域、端口、双因素、组策略和漏配拦截的失败与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 86
---

Authelia 是反向代理旁边的认证服务器。Nginx 用 `auth_request` 先问它这次请求能不能过；没有有效会话时，浏览器被送到 Authelia 门户。登录成功后，Nginx 才把请求转给应用，并把用户名写进 `Remote-User` 这类头。Cookie 域、访问策略或 `auth_request` 配错时，应用会直接暴露，或者登录后仍进不去。

写作环境里跑过一次最小路径：Docker 24.0.6、Compose v2.23.0、`authelia/authelia:4.39.28`（digest `sha256:bd97cff4fcbf715b5ff1f9ae286afbe6033afce385302520b0368122d43a6f54`）、`nginx:1.27-alpine`（本次 `nginx/1.27.5`）、`traefik/whoami:v1.10.3`。官方把 Authelia 写成反向代理的认证扩展，见 [Prologue](https://www.authelia.com/overview/prologue/introduction/)。Nginx 接法见 [NGINX](https://www.authelia.com/integration/proxies/nginx/)。起步条件见 [Get started](https://www.authelia.com/integration/prologue/get-started/)：Authelia 必须走 `https`，受保护应用也必须走 `https`。许可证是 [Apache License 2.0](https://github.com/authelia/authelia/blob/v4.39.28/LICENSE)。Authelia 干什么、不干什么，见 [Authelia 给反向代理补登录和二次验证](/docs/implementation/authelia-deep-dive/)。职责划分见 [开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

Authelia 也可以当 OpenID Connect 提供者，官方把这条标成 open beta，见 [OpenID Connect 1.0](https://www.authelia.com/integration/openid-connect/introduction/)。本页只跑反向代理这条路径。

## 场景

你有一个不会讲 OpenID Connect（OIDC）的内部 HTTP 应用，前面已经有 Nginx。你想先在本机核对：未登录请求会不会被拦住，登录后应用能不能看到当前用户。

跑完这条路径，你应该能看到：

1. 未登录访问 `https://app.example.com:9443/` 时，Nginx 返回 `302`，`Location` 指向 Authelia 门户，并带上原来的地址。
2. 用户完成一因素登录后，同一地址返回 `200`，whoami 打出 `Remote-User: demo-user`。
3. 策略要求双因素、用户不在允许组、Authelia 停掉、或者漏配 `auth_request` 时，结果分别是再跳门户、`403`、`500`、未登录也能打开应用。

写作环境没有驱动浏览器填登录表。登录用的是 Authelia 的 `/api/firstfactor`，随后带着同一枚 `authelia_session` Cookie 访问应用。读者用浏览器打开下面的地址即可。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 应用不会讲 OIDC / SAML，只能在 Nginx 入口拦请求 | 应用已经会讲 OIDC，要一台完整身份提供方（Identity Provider，IdP） |
| 要一条可回滚的本机演示，再决定是否上生产 | 要写 Kubernetes Ingress、Redis 会话或生产 SMTP |
| 要分清 Cookie 域、访问策略和反代子请求 | 已经有 Keycloak，只缺入口登录门 |

应用已经会讲 OIDC 时，看 [Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/) 或 [Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调](/docs/solution-blogs/casdoor-oidc-login/)。入口登录门也可以看 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。网关放行不等于授权，见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

## 最小配置

官方示例用 `example.com` 这类带点的域名。会话文档写明：Cookie 域不能是 `localhost` 这种特殊用途域名。本次把 `domain: 'localhost'` 交给 `authelia config validate`，返回 `session: domain config #1 (domain 'localhost'): option 'domain' is not a valid cookie domain: must have at least a single period or be an ip address`。演示用 `auth.example.com`、`app.example.com`、`admin.example.com`，并用 `curl --resolve` 指到本机，不必改 `/etc/hosts`。

密码和密钥在运行时生成，不要写进笔记或镜像。同一配置项不能既写在 `configuration.yml` 里，又用 `*_FILE` 再注入一次。本次两处都写了占位值，Authelia 启动失败，日志是 `it's already defined in other configuration sources`。

```bash
mkdir authelia-nginx-demo && cd authelia-nginx-demo
mkdir -p authelia nginx/snippets nginx/certs nginx/conf.d
umask 077
openssl rand -hex 32 > authelia/JWT_SECRET
openssl rand -hex 32 > authelia/SESSION_SECRET
openssl rand -hex 32 > authelia/STORAGE_ENCRYPTION_KEY
USER_PASS="Aa1!$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)"
printf 'USER_PASS=%s\n' "$USER_PASS" > runtime.env

HASH=$(docker run --rm authelia/authelia:4.39.28 \
  authelia crypto hash generate argon2 --password "$USER_PASS" | awk '/Digest:/{print $2}')
```

把下面内容存成 `authelia/users.yml`，把 `$HASH` 换成上一步的摘要。文件后端会在用户改密码时写回这个文件，容器要能写它。

```yaml
users:
  demo-user:
    disabled: false
    displayname: 'Demo User'
    password: '<argon2id hash>'
    email: 'demo-user@example.com'
    groups: ['users']
  admin-user:
    disabled: false
    displayname: 'Admin User'
    password: '<argon2id hash>'
    email: 'admin-user@example.com'
    groups: ['admins']
```

`authelia/configuration.yml` 用文件用户库和 SQLite。测试环境可以用文件通知；生产改 SMTP。密钥只从文件读。

```yaml
theme: light
server:
  address: 'tcp://:9091/'
identity_validation:
  reset_password: {}
authentication_backend:
  file:
    path: '/config/users.yml'
access_control:
  default_policy: deny
  rules:
    - domain: 'app.example.com'
      policy: one_factor
    - domain: 'admin.example.com'
      policy: two_factor
      subject:
        - 'group:admins'
session:
  cookies:
    - domain: 'example.com'
      authelia_url: 'https://auth.example.com:9443'
      default_redirection_url: 'https://app.example.com:9443'
regulation:
  max_retries: 3
  find_time: '2 minutes'
  ban_time: '5 minutes'
storage:
  local:
    path: '/config/db.sqlite3'
notifier:
  filesystem:
    filename: '/config/notification.txt'
```

访问控制见 [Access Control](https://www.authelia.com/configuration/security/access-control/)。`one_factor` 只要求密码；`two_factor` 还要求第二因素。`default_policy: deny` 表示没有规则命中就拒绝。

生成本机证书，名字覆盖上面几个主机：

```bash
openssl req -x509 -nodes -newkey rsa:2048 -days 2 \
  -keyout nginx/certs/privkey.pem \
  -out nginx/certs/fullchain.pem \
  -subj '/CN=example.com' \
  -addext 'subjectAltName=DNS:example.com,DNS:auth.example.com,DNS:app.example.com,DNS:admin.example.com,DNS:open.example.com'
```

Nginx 官方镜像带了 `http_auth_request`。本次 `nginx -V` 能看到 `--with-http_auth_request_module`。演示端口是 `9443`，转发头必须带上这个端口。官方 FAQ 写明：反代不在 443 时，要把 `$host` 换成带端口的主机名。本次先用了 `$host`，未登录跳转里的 `rd` 变成 `https://app.example.com:443/`。改成 `$http_host` 之后，`rd` 才是 `https://app.example.com:9443/`。

`nginx/snippets/proxy.conf`：

```nginx
proxy_set_header Host $http_host;
proxy_set_header X-Original-URL $scheme://$http_host$request_uri;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-Host $http_host;
proxy_set_header X-Forwarded-URI $request_uri;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_http_version 1.1;
```

`nginx/snippets/authelia-location.conf` 把子请求送到 AuthRequest 端点 `/api/authz/auth-request`。这个 location 必须标 `internal`。

```nginx
set $upstream_authelia http://authelia:9091/api/authz/auth-request;
location /internal/authelia/authz {
    internal;
    proxy_pass $upstream_authelia;
    proxy_set_header X-Original-Method $request_method;
    proxy_set_header X-Original-URL $scheme://$http_host$request_uri;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header Content-Length "";
    proxy_set_header Connection "";
    proxy_pass_request_body off;
    proxy_http_version 1.1;
}
```

`nginx/snippets/authelia-authrequest.conf` 在业务 location 里发起子请求。Authelia 对未登录请求回 `401`，并用 `Location` 给出门户地址；Nginx 再把它改成浏览器能跟随的 `302`。

```nginx
auth_request /internal/authelia/authz;
auth_request_set $user $upstream_http_remote_user;
auth_request_set $groups $upstream_http_remote_groups;
auth_request_set $name $upstream_http_remote_name;
auth_request_set $email $upstream_http_remote_email;
proxy_set_header Remote-User $user;
proxy_set_header Remote-Groups $groups;
proxy_set_header Remote-Email $email;
proxy_set_header Remote-Name $name;
auth_request_set $redirection_url $upstream_http_location;
error_page 401 =302 $redirection_url;
```

`nginx/conf.d/default.conf`：门户反代到 Authelia；`app` 和 `admin` 先走 `auth_request`；`open.example.com` 故意不拦，用来对照漏配。

```nginx
server {
    listen 443 ssl;
    server_name auth.example.com;
    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    location / {
        include /etc/nginx/snippets/proxy.conf;
        proxy_pass http://authelia:9091;
    }
}

server {
    listen 443 ssl;
    server_name app.example.com admin.example.com;
    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    include /etc/nginx/snippets/authelia-location.conf;
    location / {
        include /etc/nginx/snippets/proxy.conf;
        include /etc/nginx/snippets/authelia-authrequest.conf;
        proxy_pass http://whoami:80;
    }
}

server {
    listen 443 ssl;
    server_name open.example.com;
    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    location / {
        include /etc/nginx/snippets/proxy.conf;
        proxy_pass http://whoami:80;
    }
}
```

`compose.yml`：

```yaml
networks:
  net:
    driver: bridge
services:
  authelia:
    image: authelia/authelia:4.39.28
    networks: [net]
    volumes:
      - ./authelia:/config
    environment:
      AUTHELIA_IDENTITY_VALIDATION_RESET_PASSWORD_JWT_SECRET_FILE: /config/JWT_SECRET
      AUTHELIA_SESSION_SECRET_FILE: /config/SESSION_SECRET
      AUTHELIA_STORAGE_ENCRYPTION_KEY_FILE: /config/STORAGE_ENCRYPTION_KEY
  whoami:
    image: traefik/whoami:v1.10.3
    networks: [net]
  nginx:
    image: nginx:1.27-alpine
    networks: [net]
    ports:
      - '9443:443'
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./nginx/snippets:/etc/nginx/snippets:ro
      - ./nginx/certs:/etc/nginx/certs:ro
    depends_on: [authelia, whoami]
```

```bash
touch authelia/notification.txt
chmod 666 authelia/users.yml authelia/notification.txt
docker compose up -d
```

本次 Authelia 日志出现 `Startup complete`，随后 `GET https://auth.example.com:9443/api/health` 返回 `{"status":"OK"}`。whoami 没有映射到主机端口。

## 验证

未登录访问应用：

```bash
curl -sk --resolve app.example.com:9443:127.0.0.1 \
  -D - -o /dev/null https://app.example.com:9443/
```

本次返回 `302`，`Location` 是 `https://auth.example.com:9443/?rd=https%3A%2F%2Fapp.example.com%3A9443%2F&rm=GET`。Authelia 日志写的是 anonymous 用户未授权，状态 `401`，并带上门户地址。

用浏览器打开 `https://app.example.com:9443/`，接受本机证书，用 `demo-user` 登录。也可以走 API：

```bash
# 先取门户，再提交一因素
curl -sk --resolve auth.example.com:9443:127.0.0.1 \
  -c cookies.txt -b cookies.txt -o /dev/null https://auth.example.com:9443/
curl -sk --resolve auth.example.com:9443:127.0.0.1 \
  -c cookies.txt -b cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo-user","password":"<runtime password>","keepMeLoggedIn":false}' \
  https://auth.example.com:9443/api/firstfactor
```

本次成功响应是 `{"status":"OK"}`，并 `Set-Cookie: authelia_session=...; domain=example.com; HttpOnly; secure; SameSite=Lax`。再带这枚 Cookie 访问应用：

```bash
curl -sk --resolve app.example.com:9443:127.0.0.1 \
  -c cookies.txt -b cookies.txt https://app.example.com:9443/
```

本次 whoami 看到：

```text
Remote-Email: demo-user@example.com
Remote-Groups: users
Remote-Name: Demo User
Remote-User: demo-user
X-Original-Url: https://app.example.com:9443/
```

同一响应里还有 `Cookie: authelia_session=...`。应用如果记访问日志，会把 Authelia 会话 Cookie 一起记下来。

`POST /api/logout` 本次返回 `{"status":"OK"}`。随后再访问应用，又回到上面的 `302`。

登录成功只说明 Authelia 认了这个人，并且这条规则允许他访问这个域名。这个人能不能改订单，还要应用自己判。`Remote-User` 也只应来自 Nginx；应用不要接受客户端自己送上来的同名头。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| `authelia config validate` 报 `domain 'localhost' is not a valid cookie domain` | Cookie 域写成了 `localhost` | 用带点的域名，例如 `example.com`。会话文档也写了不要用 `localhost` |
| 启动日志 `it's already defined in other configuration sources` | 同一密钥既写在配置文件里，又用 `*_FILE` 注入 | 密钥只留一处。容器部署用文件或环境变量，不要两处都写 |
| 未登录跳转的 `rd` 是 `https://app.example.com:443/`，浏览器随后打不开 | 反代在 `9443`，`X-Original-URL` 却用了不带端口的 `$host` | 非 443 端口时，用 `$http_host` 写 `X-Original-URL` 和 `X-Forwarded-Host` |
| 直接请求 `/api/authz/auth-request` 返回 `400 Bad Request` | 子请求没带 `X-Original-URL`。AuthRequest 用这个头还原原始 URL | 按官方 snippet 传 `X-Original-Method`、`X-Original-URL`、`X-Forwarded-For` |
| `demo-user` 登录后访问 `admin.example.com` 得到 Nginx `403` | 规则要求 `group:admins`，该用户只在 `users`。日志是 `Access to 'https://admin.example.com:9443/' is forbidden to user 'demo-user'` | 先看访问控制的 `subject`，不要先改密码 |
| `admin-user` 只完成密码登录，访问 `admin.example.com` 仍 `302` 回门户 | 该域名策略是 `two_factor`，会话还停在一因素 | 在门户登记 TOTP 或 WebAuthn 后再访问。本页没有跑完第二因素登记 |
| 密码错 3 次后，正确密码仍返回 `Authentication failed. Check your credentials.` | `regulation.max_retries: 3`。日志是 `user 'other-user' ... banned until ...`。接口正文与密码错误相同 | 看 Authelia 日志里的 banned，不要只看接口那一句 |
| 访问应用得到 Nginx `500`，错误日志是 `auth request unexpected status: 502` | Authelia 容器停了，子请求连不上 `9091` | 先恢复 Authelia。Authelia 不可用时，受保护应用一起不可用 |
| 去掉 `auth_request` 后，未登录也能 `200`，whoami 还接受客户端送来的 `Remote-User: attacker` | 这个 `server` 没有让 Nginx 先问 Authelia | 每个要保护的 location 都 include `auth_request`。对照用的 `open.example.com` 本次未登录就是 `200` |
| 请求 `https://unknown.example.com:9443/` 得到 Authelia 门户 HTML，状态 `200` | 没有匹配的 `server_name`，请求落到第一个 SSL server，也就是门户 | 给每个对外主机写明确的 `server_name`。不要把默认站点指到门户 |
| 浏览器访问 `/internal/authelia/authz` 得到 `404` | 该 location 标了 `internal` | 保持 `internal`。这个地址只给 Nginx 子请求用 |

未登录时，客户端自己加 `Remote-User: attacker`，本次仍然 `302` 去门户。登录成功后，Nginx 用 Authelia 返回的值覆盖这些头。漏配 `auth_request` 时，覆盖不会发生。

## 回滚

演示环境按下面顺序拆掉。先停栈，再丢掉本地密钥、用户库和证书。

```bash
# 1. 停掉并删掉容器
docker compose down
# 本次随后 curl https://app.example.com:9443/ 无法完成 TLS

# 2. 丢掉本地密钥、用户库、SQLite 和证书
rm -rf authelia nginx runtime.env cookies.txt
```

回到上一套入口：从对应 `location` 拿掉 `authelia-authrequest.conf` 和 `authelia-location.conf`，或把应用改回原来的登录方式，然后 reload Nginx。确认未登录访问不再被送到 `https://auth.example.com:9443/`。演示用的 `example.com`、本机证书和运行时密码不要带进生产。

下一步：若要给会讲 OIDC 的应用签发身份，看 Authentik 或 Casdoor 的方案笔记。若只要入口登录门、用户仍在现有 IdP，看 oauth2-proxy 相关方案。
