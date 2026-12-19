---
title: "Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调"
description: "用 Casdoor v4.38.0 起 all-in-one 容器，创建 OIDC 应用，核对未登录授权页、登录后声明，并写出回调不匹配、密钥错误、组织错配、误当成反代和企业许可不足的失败结果与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 85
---

Casdoor 是身份提供方（Identity Provider，IdP）。应用把浏览器送到它的 OpenID Connect（OIDC）授权端点，用户在对应组织里登录后，应用用授权码换令牌，再读 userinfo。未登录请求会停在 Casdoor 的登录页；登录成功后，组织、回调和声明对得上，应用才能认这个人。它默认不拦应用前的 HTTP。

本页在写作环境里跑过一次最小路径：Docker 24.0.6。官方快速体验镜像是 `casbin/casdoor-all-in-one`，见 [Run Casdoor with Docker](https://casdoor.ai/docs/basic/try-with-docker)。本次拉到的 `latest` digest 是 `sha256:de268dd84370fcd0886b2afb17c4135b04dbfe0f27f08deef49a9741c16b1c85`。`GET /api/get-version-info` 返回 `version` 为 `v4.38.0`，`commitId` 为 `78b83703df8867333232d071d330b4dd7ce4e1b4`。官方 Docker 文档写的是 `casbin/casdoor-all-in-one`，没有钉版本 tag。本次实际跑的是 `latest`。OIDC 端点见 [OAuth 2.0](https://casdoor.ai/docs/how-to-connect/oauth)，发现文档见 [Connect a standard OIDC client](https://casdoor.ai/docs/how-to-connect/oidc-client)。定位和边界见 [Casdoor 自己存用户并签发令牌，不是认证代理](/docs/implementation/casdoor-deep-dive/)。

开源部分是 [Apache License 2.0](https://github.com/casdoor/casdoor/blob/master/LICENSE)。`ee/` 和 `web/src/ee/` 另有 [Casdoor Enterprise License](https://github.com/casdoor/casdoor/blob/master/ee/LICENSE)。本次 `GET /api/get-license` 的 `edition` 是 `Community`。本页只用开源核心能跑通的能力。

## 场景

你有一个会讲 OIDC 的应用，想在本机先核对：Casdoor 能不能把身份交给这个应用。应用自己没有用户库。登录、令牌和会话都在 Casdoor。

跑完这条路径，你应该能看到：

1. 未登录访问应用时，浏览器被送到 Casdoor 的 `/login/oauth/authorize`，页面是登录页，不是带 `code` 的回调。
2. 用户登录后，回调带回授权码；应用换到令牌，userinfo 里有预期声明。
3. 回调、客户端密钥、组织或应用对不上时，登录或换令牌失败。

写作环境没有驱动浏览器填登录表。登录用的是 Casdoor 的 `/api/login`，随后走同一组 token / userinfo 端点。读者用浏览器打开下面的演示应用即可。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 应用已经会讲 OIDC，要先核对 Casdoor 能不能签发身份 | 要把 Casdoor 当成独立反代，替不会讲协议的应用挡登录 |
| 要一条可回滚的本机演示，再决定是否上生产 | 要写 Kubernetes、高可用、Sites 生产代理或企业功能 |
| 要分清组织、回调、客户端密钥和企业许可 | 已经有 Keycloak，只缺入口登录门 |

应用不会讲 OIDC / SAML、只能在入口拦请求时，看 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。已有 Keycloak 运维经验时，先看 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

## 最小配置

官方把 all-in-one 镜像写成评估用：容器里带 SQLite 和示例数据，容器删掉数据也没了，不用于生产。生产用标准镜像 `casbin/casdoor` 加自己的数据库。仓库里的 `docker-compose.yml` 会从源码构建，并带上 `mysql:8.0`；本页没有走那条路。密码在运行时生成，不要写进笔记或镜像。

```bash
mkdir casdoor-oidc-demo && cd casdoor-oidc-demo
ADMIN_PASS="Aa1!$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)"
USER_PASS="Aa1!$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)"
umask 077
printf 'ADMIN_PASS=%s\nUSER_PASS=%s\n' "$ADMIN_PASS" "$USER_PASS" > runtime.env

# 官方体验命令是 docker run -p 8000:8000 casbin/casdoor-all-in-one
# 本次多传了 initAdminPassword，避免第一个打开页面的人设管理员密码
# 本次镜像：casbin/casdoor-all-in-one:latest
# digest sha256:de268dd84370fcd0886b2afb17c4135b04dbfe0f27f08deef49a9741c16b1c85
docker run -d --name casdoor-oidc-demo -p 8000:8000 \
  -e initAdminPassword="$ADMIN_PASS" \
  casbin/casdoor-all-in-one:latest
```

健康检查：

```bash
curl -sS http://127.0.0.1:8000/api/health
# 本次启动后约 3 秒返回 {"status":"ok", ...}
curl -sS http://127.0.0.1:8000/api/get-version-info
# 本次 data.version = v4.38.0
```

官方 README 里的 `built-in` / `admin` / `123` 是演示口令，不要留到生产。本次用运行时密码登录成功；再用 `123` 登录，返回 `wrong-password`。

发现文档跟请求里的 Host 走。本次容器里 `runmode = dev`。用 `127.0.0.1` 打开时：

```bash
curl -sS http://127.0.0.1:8000/.well-known/openid-configuration
```

本次关键字段：

```text
issuer = http://127.0.0.1:8000
authorization_endpoint = http://127.0.0.1:8000/login/oauth/authorize
token_endpoint = http://127.0.0.1:8000/api/login/oauth/access_token
userinfo_endpoint = http://127.0.0.1:8000/api/userinfo
jwks_uri = http://127.0.0.1:8000/.well-known/jwks
end_session_endpoint = http://127.0.0.1:8000/api/logout
```

同一实例改用 `http://localhost:8000/.well-known/openid-configuration`，本次 `issuer` 变成 `http://localhost:8000`，`authorization_endpoint` 变成 `http://localhost:7001/login/oauth/authorize`。端口 7001 没有在听。演示里固定用一个 Host，不要把 `localhost` 和 `127.0.0.1` 混用。

登录管理接口后：

1. 新建组织。本次用的是 `demo-org`。组织名不能是 `admin` 或 `app`。见 [Organizations](https://casdoor.ai/docs/organization/overview)。
2. 在该组织下新建应用。本次用的是 `demo-app`。Redirect URLs 填 `http://localhost:8080/callback`。勾选 `authorization_code`。见 [Application configuration](https://casdoor.ai/docs/application/config)。
3. 再在该组织里建用户。本次用的是 `demo-user`，邮箱 `demo-user@example.com`。组织还没有应用时，本次加用户返回 `The organization: demo-org has no application yet, users can only be added after an application is created in it`。
4. 用户密码要在创建时写入。本次先按管理员对象复制再改字段，密码字段是掩码 `***`，随后用运行时密码登录得到 `wrong-password`。

本次用 API 建了同一组对象。Client ID 和 Client Secret 在应用编辑页上。不要把它们写进仓库。

把下面脚本存成 `demo_rp.py`。它只做三件事：未登录时重定向、用授权码换令牌、把 userinfo 打出来。它不做授权。

```python
#!/usr/bin/env python3
import json, os, secrets, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

BASE = os.environ.get("CASDOOR_URL", "http://127.0.0.1:8000")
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
            self.send_header("Location", f"{BASE}/login/oauth/authorize?{q}")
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
                BASE + "/api/login/oauth/access_token",
                data=data,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            with urllib.request.urlopen(req) as resp:
                tok = json.loads(resp.read().decode())
            ureq = urllib.request.Request(
                BASE + "/api/userinfo",
                headers={"Authorization": "Bearer " + tok["access_token"]},
            )
            with urllib.request.urlopen(ureq) as resp:
                info = json.loads(resp.read().decode())
            body = json.dumps({
                "token_type": tok.get("token_type"),
                "scope": tok.get("scope"),
                "preferred_username": info.get("preferred_username"),
                "email": info.get("email"),
                "name": info.get("name"),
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
export OIDC_CLIENT_ID='<application client id>'
export OIDC_CLIENT_SECRET='<application client secret>'
export CASDOOR_URL='http://127.0.0.1:8000'
python3 demo_rp.py
```

## 验证

先看未登录请求：

```bash
curl -sS -D - -o /dev/null http://127.0.0.1:8080/
```

本次应用返回 `302`，`Location` 指向 `http://127.0.0.1:8000/login/oauth/authorize?...`。再直接打 authorize：

```bash
curl -sS -D - -o /dev/null -G 'http://127.0.0.1:8000/login/oauth/authorize' \
  --data-urlencode "client_id=${OIDC_CLIENT_ID}" \
  --data-urlencode 'redirect_uri=http://localhost:8080/callback' \
  --data-urlencode 'response_type=code' \
  --data-urlencode 'scope=openid profile email' \
  --data-urlencode 'state=demo-state-1'
```

本次返回 `200` 和 Casdoor 的 HTML 登录页，没有把浏览器送到 `http://localhost:8080/callback`。已登录会话再打同一个 authorize，本次仍然是 `200` HTML；授权码要等登录页把流程走完。

用浏览器打开 `http://localhost:8080/`，用 `demo-org` / `demo-user` 登录。回调页应该出现 JSON。本次应用收到的结果：

```json
{
  "token_type": "Bearer",
  "scope": "openid profile email",
  "preferred_username": "demo-user",
  "email": "demo-user@example.com",
  "name": "Demo User",
  "sub": "5b18d779-6576-49f0-83e8-625294761380"
}
```

同一次登录的 token 响应里，`expires_in` 是 `604800`。ID Token 用 RS256，`kid` 是 `cert-built-in`。解开 payload 后，本次看到：

```text
iss = http://127.0.0.1:8000
aud = <本次应用的 client id>
email = demo-user@example.com
email_verified = false
name = demo-user
nonce = <请求里带上的 nonce>
```

userinfo 里的 `name` 是显示名 `Demo User`，`preferred_username` 是 `demo-user`。ID Token 里的 `name` 本次是用户名。应用不要假设这两处的 `name` 是同一个字段。

没有 access token 时，userinfo 本次返回 `401`，`code` 是 `login-required`，`msg` 是 `Please login first`。

授权码只能用一次。本次第二次交换同一个码，返回 `invalid_grant`，`error_description` 是 `The sign-in has expired or was already used, please sign in again`。

登录成功只说明 Casdoor 认了这个人。这个人能不能改订单，还要应用自己判。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| `GET /api/get-app-login` 返回 `Redirect URI: http://localhost:8080/callback-wrong doesn't exist in the allowed Redirect URI list` | 请求里的 `redirect_uri` 和应用登记值不一致。本次把回调改成 `http://localhost:8080/callback-wrong` | 回调必须和登记值逐字一致，包括端口和路径 |
| token 端点返回 `invalid_client`，`client_secret is invalid for application: [admin/demo-app]` | 机密客户端的 Client Secret 写错，或者根本没交。本次两种情况都是 HTTP 401 | 在 token 请求里带上正确的 secret |
| 登录返回 `user-not-found`，`The user: built-in/demo-user doesn't exist` | 登录表里的组织和用户所属组织不一致。本次 `demo-user` 属于 `demo-org`，却用 `built-in` 去登 | 组织、用户、应用要对上。用户只属于一个组织 |
| 登录返回 `The user: demo-org/demo-user is not allowed to sign in to the application: app-built-in by the permissions of the organization: built-in` | 用另一个组织的应用去登录。本次 `demo-user` 打的是 `app-built-in` | 应用的 Organization 要和用户组织一致，或者把应用设成共享应用 |
| 访问 `/api/forward-auth` 得到 `403`，正文 `Casdoor forward auth error: no site with a Casdoor application is found for host: 127.0.0.1:8000` | 把 Casdoor 当成应用前的反代。本次没有配好可用的 Site；应用端口 8080 在 RP 启动前也没有人在听 | 会讲 OIDC 的应用走 `/login/oauth/authorize`。入口登录门看 oauth2-proxy。Sites 是另一条入口，不是本页这条 OIDC 路径 |
| `GET /api/get-security-overview` 返回 `edition-required`，`Security dashboard and reports needs an enterprise edition license` | 把企业功能当成开源核心能力。本次 `edition` 是 `Community`。`GET /api/get-access-reviews` 同样返回 `edition-required` | 先对 `ee/LICENSE`。没有许可证密钥时，不要按企业文档开功能 |
| 把证书 `keyStorage` 改成 `HSM` 返回 `Hardware security module needs an enterprise edition license` | HSM 在企业许可里 | 开源核心用普通证书签 JWT |
| 把组织 `securityPolicy.adaptiveRisk` 设成 `true` 返回 `Security policy needs a commercial or enterprise edition license` | 安全策略不在 Community 版里 | 不要把企业安全策略写进开源部署清单 |

回调不匹配时，本次登录接口直接拒绝，没有把浏览器送到未登记的地址。同一枚尚未使用的授权码，在 token 请求里把 `redirect_uri` 改成 `http://localhost:8080/callback-wrong`，本次仍然换到了令牌。应用仍要在授权请求里核对回调，不要假设 token 端点会替你再核一次。

`built-in` 的全局管理员本次能登录 `demo-app`，userinfo 里是 `admin`。这不能当成普通用户可以跨组织登录。

本次试过用域名 `localhost` 建 Site，`GET /api/get-sites` 随后返回 `publicsuffix: cannot derive eTLD+1 for domain "localhost"`。演示里不要用 `localhost` 当 Site 域名。

## 回滚

演示环境按下面顺序拆掉。先废掉应用和用户，再停容器，最后丢掉本地密码文件。

```bash
# 1. 停掉演示 RP
# 本次停掉后，curl http://127.0.0.1:8080/ 无法连接

# 2. 在管理接口删掉 Demo App、demo-user、demo-org；或用 API：
#    POST /api/delete-application
#    POST /api/delete-user
#    POST /api/delete-organization
# 本次这三步都返回 status=ok。随后用旧 client_id 打 /api/get-app-login
# 得到 Invalid client_id；用旧 client_id / client_secret 打 token
# 得到 invalid_client，client_id is invalid。

# 3. 停掉并删掉容器
docker rm -f casdoor-oidc-demo
# 本次随后 curl http://127.0.0.1:8000/api/health 无法连接

# 4. 丢掉本地密码和演示目录
rm -rf runtime.env demo_rp.py
```

回到上一套登录：把应用的 issuer、client id、client secret、redirect URI 改回原来的 IdP；如果之前是本地账号，恢复那套配置并重启应用。确认应用不再请求 `http://127.0.0.1:8000/login/oauth/authorize`。演示用的 `localhost`、`demo-user` 和运行时生成的密码不要带进生产。

## 本页停在哪

本页停在 Casdoor v4.38.0 的最小 OIDC 登录、验证、失败路径和回滚。它干什么、不干什么，见 [Casdoor 自己存用户并签发令牌，不是认证代理](/docs/implementation/casdoor-deep-dive/)。Keycloak 的定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Authentik 的定位见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。下一页读 [解决方案](/docs/solution-blogs/)。
