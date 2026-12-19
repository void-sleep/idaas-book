---
title: "Authentik 签发 OIDC 身份后，应用仍要核对回调与声明"
description: "用 Authentik 2026.11.1 起 Docker Compose，创建 OIDC 应用，核对未登录重定向、登录后声明和默认登出行为，并写出回调不匹配、密钥混用、策略拒绝、误当成反代和企业功能误用的失败结果与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 84
---

Authentik 是身份提供方（Identity Provider，IdP）。应用把浏览器送到它的 OpenID Connect（OIDC）授权端点，用户登录后，应用用授权码换令牌，再读 userinfo。未登录请求应该被送去登录流；登录成功后，回调和声明对得上，应用才能认这个人。它默认不是反代网关。

本页在写作环境里跑过一次最小路径：Docker 24.0.6、Compose v2.23.0、官方 `compose.yml` 里的 `ghcr.io/goauthentik/server:2026.11.1` 和 `postgres:16-alpine`。官方安装说明见 [Docker Compose installation](https://docs.goauthentik.io/docs/install-config/install/docker-compose/)。OIDC 端点见 [OAuth 2.0 provider](https://docs.goauthentik.io/docs/add-secure-apps/providers/oauth2/)。定位和边界见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。

开源核心是 [MIT](https://github.com/goauthentik/authentik/blob/main/LICENSE)。`authentik/enterprise/` 另有企业许可，见 [Enterprise LICENSE](https://github.com/goauthentik/authentik/blob/main/authentik/enterprise/LICENSE)。本页只用开源核心。

## 场景

你有一个会讲 OIDC 的应用，想在本机先核对：Authentik 能不能把身份交给这个应用。应用自己没有用户库。登录、令牌和会话都在 Authentik。

跑完这条路径，你应该能看到：

1. 未登录访问应用时，浏览器被送到 Authentik 的登录流。
2. 用户登录后，回调带回授权码；应用换到令牌，userinfo 里有预期声明。
3. 默认从应用发起的登出只结束这个应用的会话；Authentik 会话还在。要结束 IdP 会话，走 `default-invalidation-flow`。

写作环境没有驱动浏览器。登录用的是 Authentik 的 Flow executor API，随后走同一组 authorize / token / userinfo 端点。读者用浏览器打开下面的演示应用即可。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 应用已经会讲 OIDC，要先核对 Authentik 能不能签发身份 | 要把 Authentik 当成独立反代，替不会讲协议的应用挡登录 |
| 要一条可回滚的本机演示，再决定是否上生产 | 要写 Kubernetes、高可用、Outpost 或企业功能 |
| 要分清回调、客户端类型、Flow/Policy 和企业许可 | 已经有 Keycloak，只缺入口登录门 |

应用不会讲 OIDC / SAML、只能在入口拦请求时，看 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 或 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。已有 Keycloak 运维经验时，先看 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

## 最小配置

官方把 Docker Compose 写成测试和小规模生产的起步方式。主机至少 2 核、2 GB 内存。下面命令按本次实际跑通的路径写。密码和密钥在运行时生成，不要写进笔记或镜像。

```bash
mkdir authentik-oidc-demo && cd authentik-oidc-demo
curl -fsSL -o compose.yml https://docs.goauthentik.io/compose.yml
# 本次下载到的 compose.yml 默认镜像是 ghcr.io/goauthentik/server:2026.11.1
# 和 docker.io/library/postgres:16-alpine

echo "PG_PASS=$(openssl rand -base64 36 | tr -d '\n')" >> .env
echo "AUTHENTIK_SECRET_KEY=$(openssl rand -base64 60 | tr -d '\n')" >> .env
echo "AUTHENTIK_TAG=2026.11.1" >> .env
chmod 600 .env

docker compose pull
docker compose up -d
```

本次 `docker compose ps` 里，postgresql、server、worker 都到了 healthy。健康检查：

```bash
curl -sS -o /dev/null -w 'live=%{http_code}\n' http://localhost:9000/-/health/live/
curl -sS -o /dev/null -w 'ready=%{http_code}\n' http://localhost:9000/-/health/ready/
# 本次在启动后约一分钟内变成 live=200 ready=200
```

官方默认让你打开 `http://localhost:9000`，走 `initial-setup`，给 `akadmin` 设密码。自动化安装可以设 `AUTHENTIK_BOOTSTRAP_PASSWORD`、`AUTHENTIK_BOOTSTRAP_TOKEN` 和 `AUTHENTIK_WEB__BASE_URL`，见 [Automated install](https://docs.goauthentik.io/docs/install-config/automated-install/)。官方也写明这些变量不能用 `file://` 从文件读入。本次用这组变量跳过了浏览器初始化；读者可以走浏览器。密码用 `openssl rand` 生成，不要用文档里的例子值。

登录管理界面后：

1. 在 **Directory > Users** 建一个内部用户。本次用的是 `demo-user`，邮箱 `demo-user@example.com`。
2. 在 **Applications > Applications** 新建应用，Provider 选 **OAuth2/OpenID Connect**。
3. Redirect URI 填 `http://localhost:8080/callback`，匹配方式用 Strict。
4. 客户端类型选 Confidential。勾选 `authorization_code`。
5. Signing Key 选 `authentik Self-signed Certificate`，这样 JWT 用 RS256，JWKS 里有公钥。
6. Authorization flow 用默认的 implicit consent，演示时不再多一页同意。

官方第一步教程用的是 Grafana，见 [First steps](https://docs.goauthentik.io/docs/install-config/first-steps/)。本页换成下面这个最小 RP，避免再拉一套 Grafana。

本次用 API 建了同一组对象。`GET /api/v3/admin/version/` 返回 `version_current` 为 `2026.11.1`。Discovery 文档：

```bash
curl -sS http://localhost:9000/application/o/demo-app/.well-known/openid-configuration
```

本次关键字段：

```text
issuer = http://localhost:9000/application/o/demo-app/
authorization_endpoint = http://localhost:9000/application/o/authorize/
token_endpoint = http://localhost:9000/application/o/token/
userinfo_endpoint = http://localhost:9000/application/o/userinfo/
end_session_endpoint = http://localhost:9000/application/o/demo-app/end-session/
jwks_uri = http://localhost:9000/application/o/demo-app/jwks/
```

默认 issuer 模式是每个 Provider 一个 issuer，路径带应用 slug。

把下面脚本存成 `demo_rp.py`。它只做三件事：未登录时重定向、用授权码换令牌、把 userinfo 打出来。它不做授权。

```python
#!/usr/bin/env python3
import json, os, secrets, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

BASE = os.environ.get("AUTHENTIK_URL", "http://localhost:9000")
CLIENT_ID = os.environ["OIDC_CLIENT_ID"]
CLIENT_SECRET = os.environ["OIDC_CLIENT_SECRET"]
REDIRECT_URI = "http://localhost:8080/callback"
STATE = secrets.token_urlsafe(16)

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/":
            q = urllib.parse.urlencode({
                "client_id": CLIENT_ID,
                "redirect_uri": REDIRECT_URI,
                "response_type": "code",
                "scope": "openid profile email",
                "state": STATE,
            })
            self.send_response(302)
            self.send_header("Location", f"{BASE}/application/o/authorize/?{q}")
            self.end_headers()
            return
        if parsed.path == "/callback":
            params = urllib.parse.parse_qs(parsed.query)
            if params.get("state", [None])[0] != STATE:
                self.send_response(400); self.end_headers(); return
            data = urllib.parse.urlencode({
                "grant_type": "authorization_code",
                "code": params["code"][0],
                "redirect_uri": REDIRECT_URI,
                "client_id": CLIENT_ID,
                "client_secret": CLIENT_SECRET,
            }).encode()
            req = urllib.request.Request(
                BASE + "/application/o/token/",
                data=data,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            with urllib.request.urlopen(req) as resp:
                tok = json.loads(resp.read().decode())
            ureq = urllib.request.Request(
                BASE + "/application/o/userinfo/",
                headers={"Authorization": "Bearer " + tok["access_token"]},
            )
            with urllib.request.urlopen(ureq) as resp:
                info = json.loads(resp.read().decode())
            body = json.dumps({
                "token_type": tok.get("token_type"),
                "scope": tok.get("scope"),
                "preferred_username": info.get("preferred_username"),
                "email": info.get("email"),
                "email_verified": info.get("email_verified"),
                "sub": info.get("sub"),
            }, ensure_ascii=False, indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(404); self.end_headers()

HTTPServer(("127.0.0.1", 8080), H).serve_forever()
```

```bash
export OIDC_CLIENT_ID='<provider client id>'
export OIDC_CLIENT_SECRET='<provider client secret>'
python3 demo_rp.py
```

Client ID 和 Client Secret 在 Provider 页上。不要把它们写进仓库。

## 验证

先看未登录请求：

```bash
curl -sS -D - -o /dev/null http://127.0.0.1:8080/
```

本次应用返回 `302`，`Location` 指向 `http://localhost:9000/application/o/authorize/?...`。再直接打 authorize：

```bash
curl -sS -D - -o /dev/null -G 'http://localhost:9000/application/o/authorize/' \
  --data-urlencode "client_id=${OIDC_CLIENT_ID}" \
  --data-urlencode 'redirect_uri=http://localhost:8080/callback' \
  --data-urlencode 'response_type=code' \
  --data-urlencode 'scope=openid profile email' \
  --data-urlencode 'state=demo-state-1'
```

本次返回 `302`，`Location` 开头是 `/if/flow/default-authentication-flow/`。

用浏览器打开 `http://localhost:8080/`，用 `demo-user` 登录。回调页应该出现 JSON。本次应用收到的结果：

```json
{
  "token_type": "Bearer",
  "scope": "profile email openid",
  "userinfo": {
    "sub": "c8c87cdce943e8d16dc5267952153709086282848861b3adc5b587afa5f18103",
    "email": "demo-user@example.com",
    "email_verified": false,
    "preferred_username": "demo-user",
    "name": "Demo User",
    "groups": []
  }
}
```

同一次登录的 ID Token 用 RS256。解开 payload 后，本次看到：

```text
iss = http://localhost:9000/application/o/demo-app/
aud = <本次 provider 的 client id>
email = demo-user@example.com
email_verified = false
preferred_username = demo-user
nonce = <请求里带上的 nonce>
acr = goauthentik.io/providers/oauth2/default
```

`sub` 是哈希值，因为本次 `sub_mode` 用了 `hashed_user_id`。不要把这串哈希当成下一次部署的固定值。

从 2025.10 起，`email` scope 默认把 `email_verified` 返回 `False`。本次也是 `false`。应用如果把这个字段当成已验证，会认错人。见 [OAuth 2.0 provider](https://docs.goauthentik.io/docs/add-secure-apps/providers/oauth2/) 里的 Email scope verification。

没有 access token 时，userinfo 本次返回 `401`。

登出按官方默认行为核对。新 Provider 的 Invalidation Flow 是 `default-provider-invalidation-flow`：只结束这个应用的会话，Authentik 会话和其他应用会话还在。见 [Single Logout (SLO)](https://docs.goauthentik.io/docs/add-secure-apps/providers/single-logout/)。

```bash
# 登录后，带上 id_token_hint
curl -sS -D - -o /dev/null -G \
  'http://localhost:9000/application/o/demo-app/end-session/' \
  --data-urlencode "id_token_hint=${ID_TOKEN}" \
  --data-urlencode 'post_logout_redirect_uri=http://localhost:8080/logged-out' \
  --data-urlencode 'state=bye'
```

本次 `end-session` 返回 `302`，`Location` 开头是 `/if/flow/default-provider-invalidation-flow/`。随后再打同一个 authorize，仍然直接 `302` 回到 `http://localhost:8080/callback?code=...`，没有再要密码。旧 access token 再打 userinfo，本次返回 `401`。

要结束 Authentik 会话，走 `default-invalidation-flow`。本次走完这条流之后，再打 authorize，`Location` 重新变成 `/if/flow/default-authentication-flow/`。

登录成功只说明 Authentik 认了这个人。这个人能不能改订单，还要应用自己判。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| authorize 返回 `invalid_request`，`error_description` 是 `The request is otherwise malformed` | 本次用 API 建 Provider 时没写 `grant_types`，结果是空列表；服务器日志是 `Invalid grant_type for provider` | 在 Provider 上勾选 `authorization_code`。UI 新建时默认会选上，API 不会 |
| 页面标题 `Redirect URI Error`，正文 `The request fails due to a missing, invalid, or mismatching redirection URI (redirect_uri).` | 请求里的 `redirect_uri` 和 Provider 登记值不一致。本次把回调改成 `http://localhost:8080/callback-wrong`，HTTP 400 | 回调必须和登记值逐字一致，包括端口和路径 |
| token 端点返回 `invalid_client`，`Client authentication failed` | 机密客户端的 Client Secret 写错，或者根本没交 | Confidential 客户端在 token 请求里带上正确的 secret |
| 公开客户端换令牌返回 `invalid_grant` | 公开客户端不能靠 secret 保密，要用 PKCE。本次 public client 不带 `code_verifier` 时失败；带上 S256 verifier 后 token 返回 200 | 公开客户端走 authorization code + PKCE；不要把它当成 confidential，也不要把 confidential 当成 public |
| 密码已经通过，页面却是 `Permission denied` / `Request has been denied.` | 应用绑了组或 Policy，当前用户不在允许范围。本次把 `demo-app` 绑到空组 `demo-allowed` 后，`demo-user` 的密码阶段返回 `xak-flow-redirect`，随后 authorize 给出这页 | 先看应用绑定和 Policy，不要先改密码 |
| 访问 `/outpost.goauthentik.io/auth/nginx` 得到 404 | 把原生 OIDC 和 Proxy Outpost 混在一起。本次只建了 OIDC Provider，没有部署 Proxy Provider | 会讲 OIDC 的应用走 `/application/o/authorize/`。只有不会讲协议的应用才需要 Proxy Provider 和 Outpost |
| 创建 WS-Federation Provider 返回 `Enterprise is required to create/update this object.` | 把企业功能当成开源核心能力。本次 `GET /api/v3/enterprise/license/` 的 `results` 是空列表 | 先对 [Enterprise features](https://docs.goauthentik.io/docs/enterprise/enterprise-features/)。开源核心不要按企业文档开功能 |
| 登出应用后，再打开应用不用输密码 | 默认 `default-provider-invalidation-flow` 只结束应用会话 | 要全部登出，把该 Provider 的 Invalidation Flow 改成 `default-invalidation-flow` |

回调不匹配时，Authentik 不会把浏览器送到未登记的地址。本次看到的是 400 错误页，不是带 `error=` 的回调。

## 回滚

演示环境按下面顺序拆掉。先废掉应用和 Provider，再停容器，最后丢掉本地 `.env` 和数据卷。

```bash
# 1. 停掉演示 RP
# 2. 在管理界面删掉 Demo App 和对应 Provider；或用 API：
#    DELETE /api/v3/core/applications/demo-app/
#    DELETE /api/v3/providers/oauth2/<id>/
# 本次两步都返回 204。随后用旧 client_id 打 authorize 得到 400；
# 用旧 client_id / client_secret 打 token 得到 invalid_client。

# 3. 停掉并删掉容器和数据卷
docker compose down -v
# 本次输出包括：
#  Container authentik-oidc-demo-server-1  Removed
#  Volume authentik-oidc-demo_database  Removed
#  Network authentik-oidc-demo_default  Removed

# 4. 确认 9000 不再监听
curl -sS -o /dev/null -w 'health=%{http_code}\n' --max-time 3 http://localhost:9000/-/health/live/
# 本次：Failed to connect to localhost port 9000

# 5. 丢掉本地密钥和演示目录
rm -rf .env data custom-templates certs demo_rp.py
```

回到上一套登录：把应用的 issuer、client id、client secret、redirect URI 改回原来的 IdP；如果之前是本地账号，恢复那套配置并重启应用。确认应用不再请求 `http://localhost:9000/application/o/`。演示用的 `localhost`、`demo-user` 和运行时生成的密码不要带进生产。

## 本页停在哪

本页停在 Authentik 2026.11.1 的最小 OIDC 登录、验证、失败路径和回滚。它干什么、不干什么，见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。Keycloak 的定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。下一页读 [解决方案](/docs/solution-blogs/)。
