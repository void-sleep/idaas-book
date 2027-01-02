---
title: "OAuth 2.0 授权码与 PKCE"
description: "授权码流程先让用户登录并同意授权，应用再拿授权码换令牌。PKCE 要求换令牌时出示当初的 code_verifier；机密客户端的 client_secret 挡不住授权码注入。"
date: 2026-07-07T00:00:00+08:00
lastmod: 2027-01-02T00:00:00+08:00
sidebar:
  order: 22
---

授权码流程先让用户登录并同意授权，应用再拿授权码换令牌。换令牌时要出示当初的 `code_verifier`。公开客户端没有 `client_secret`，截到授权码的人可以直接去令牌端点兑换。机密客户端会出示 `client_secret`，授权服务器因此认得出是哪个客户端在换。攻击者若把别人的授权码塞进自己与该客户端的会话，合法客户端会带着自己的密钥去换，密钥校验会通过（[RFC 9700 §4.5](https://www.rfc-editor.org/rfc/rfc9700#section-4.5)）。

授权模式总览见 [OAuth 2.0](/docs/protocols/oauth2-deep-dive/)。公开客户端与机密客户端怎么选，见该页「公开客户端与机密客户端」。

## 授权码流程怎么走

OAuth 2.0 授权码流程（Authorization Code Flow，[RFC 6749 §4.1](https://www.rfc-editor.org/rfc/rfc6749#section-4.1)）有四个角色：用户（Resource Owner）、客户端（Client）、授权服务器（Authorization Server）和资源服务器（Resource Server）（[RFC 6749 §1.1](https://www.rfc-editor.org/rfc/rfc6749#section-1.1)）。OIDC、单页应用和移动 App 的登录都建立在这条流程上。

```mermaid
sequenceDiagram
    actor User as 用户<br/>(Resource Owner)
    participant Client as 客户端<br/>(Client)
    participant AS as 授权服务器<br/>(Authorization Server)
    participant RS as 资源服务器<br/>(Resource Server)

    Note over User,RS: 发起授权请求
    User->>Client: 1. 点击「使用 XX 账号登录」
    Client->>Client: 2. 构造授权请求 URL<br/>含 client_id, redirect_uri,<br/>response_type=code, scope,<br/>state，以及 PKCE 的 code_challenge

    Note over User,RS: 用户授权
    Client->>User: 3. HTTP 302 重定向到<br/>授权服务器的 /authorize 端点
    User->>AS: 4. 浏览器跟随重定向，<br/>用户在授权服务器页面登录并确认授权
    AS->>AS: 5. 验证用户身份<br/>检查 client_id 和 redirect_uri<br/>是否与注册时一致

    Note over User,RS: 获取授权码
    AS->>User: 6. HTTP 302 重定向回<br/>redirect_uri?code=AUTH_CODE&state=xxx
    User->>Client: 7. 浏览器跟随重定向，<br/>将 code 和 state 传给客户端
    Client->>Client: 8. 验证 state 参数

    Note over User,RS: 用授权码换令牌
    Client->>AS: 9. POST /token<br/>grant_type=authorization_code<br/>code=AUTH_CODE<br/>redirect_uri<br/>code_verifier<br/>机密客户端另做客户端认证
    AS->>AS: 10. 验证 code 一次性、<br/>redirect_uri、code_verifier，<br/>以及机密客户端身份
    AS->>Client: 11. 返回 {access_token,<br/>refresh_token, expires_in}

    Note over User,RS: 用令牌访问资源
    Client->>RS: 12. GET /api/user<br/>Authorization: Bearer {access_token}
    RS->>AS: 13. 可选：introspect 或本地校验
    RS->>Client: 14. 返回受保护资源
```

### 每一步在防什么

| 步骤 | 关键参数 | 为什么这么设计 |
|------|----------|---------------|
| 2 | `response_type=code` | 走授权码模式，不走 implicit |
| 2 | `state` | 随机值。客户端在第 8 步核对，把回调绑回发起授权的那次会话（[RFC 6749 §10.12](https://www.rfc-editor.org/rfc/rfc6749#section-10.12)） |
| 2 | `redirect_uri` | 必须预注册。授权码只能回到登记过的地址（[RFC 6749 §3.1.2](https://www.rfc-editor.org/rfc/rfc6749#section-3.1.2)） |
| 4 | 用户在授权服务器页面上登录 | 客户端拿不到用户密码 |
| 6 | `code` 通过浏览器返回 | 授权码是一次性中间凭证。没有 PKCE 时，公开客户端的授权码被截走就能换令牌 |
| 9 | `code` + `code_verifier` | 授权服务器核对 verifier 是否对得上当初的 challenge。机密客户端另外做客户端认证 |
| 9 | `redirect_uri` 再发一次 | 令牌请求里的 `redirect_uri` 必须和授权请求里的一致（[RFC 6749 §4.1.3](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3)）。这能发现 redirect_uri 被改过的注入，发现不了同一 redirect_uri 下的授权码注入 |
| 12 | `Authorization: Bearer` | 持有即可用，必须走 HTTPS（[RFC 6750](https://www.rfc-editor.org/rfc/rfc6750)） |

## PKCE 把授权码绑到这一次授权

PKCE（Proof Key for Code Exchange，[RFC 7636](https://www.rfc-editor.org/rfc/rfc7636)）最初为无法安全保存 `client_secret` 的移动 App 设计。[RFC 9700 §2.1.1](https://www.rfc-editor.org/rfc/rfc9700#section-2.1.1) 规定客户端必须防止授权码注入和授权码被滥用：公开客户端 MUST 使用 PKCE，机密客户端 RECOMMENDED 使用 PKCE。机密的 OpenID Connect 客户端在满足 §4.5.3.2 的额外条件时，可以用 `nonce` 代替。

挑战方法应使用不把 verifier 放进授权请求的算法。目前只有 `S256`。授权服务器 MUST 支持 PKCE。客户端若在授权请求里带了合法的 `code_challenge`，令牌端点 MUST 要求对应的 `code_verifier`。

### 截获和注入是两条路

没有 PKCE 时，公开客户端常见的是截获：

1. 恶意 App 在手机上注册了与合法 App 相同的自定义 URL Scheme，例如 `myapp://callback`
2. 用户在合法 App 里发起授权
3. 授权服务器返回 `myapp://callback?code=AUTH_CODE` 时，操作系统可能把 code 交给恶意 App
4. 恶意 App 拿这个 code 去令牌端点换 access_token

机密客户端还有授权码注入（[RFC 9700 §4.5.1](https://www.rfc-editor.org/rfc/rfc9700#section-4.5.1)）。攻击者先拿到受害者的授权码，再在自己的设备上走一遍与合法客户端的授权，并在回调里把新授权码换成偷来的那枚。合法客户端随后用自己的 `client_secret` 去换令牌。授权服务器核对的是客户端密钥、授权码是否发给这个 `client_id`、`redirect_uri` 是否一致。这些检查都可能通过，攻击者的会话就绑上了受害者的资源。非对称客户端认证也挡不住，因为去令牌端点认证的是合法客户端。

PKCE 让授权码绑上这一次授权生成的 `code_challenge`。注入时，客户端出示的是自己的 `code_verifier`，对不上被注入授权码所绑定的 challenge，校验失败（[RFC 9700 §4.5.3.1](https://www.rfc-editor.org/rfc/rfc9700#section-4.5.3.1)）。截获时，攻击者没有 `code_verifier`，也换不出令牌。

### PKCE 时序

```mermaid
sequenceDiagram
    actor User as 用户
    participant Client as 客户端
    participant AS as 授权服务器
    participant Attacker as 恶意 App

    Note over User,AS: 生成 PKCE 挑战
    Client->>Client: 1. 生成随机 code_verifier<br/>（43-128 字符的高熵随机字符串）
    Client->>Client: 2. 计算 code_challenge<br/>= SHA256(code_verifier)<br/>然后 Base64URL 编码

    Note over User,AS: 发起授权并附上 challenge
    Client->>AS: 3. GET /authorize?<br/>response_type=code&<br/>code_challenge=CHALLENGE&<br/>code_challenge_method=S256
    AS->>AS: 4. 存储 code_challenge<br/>与即将发放的 code 关联
    User->>AS: 5. 用户在授权服务器页面登录并授权
    AS->>User: 6. 返回 myapp://callback?code=AUTH_CODE

    Note over User,AS: 截获后换不出令牌
    Attacker-->>User: 7. 截获授权码
    Attacker->>AS: 8. POST /token<br/>code=AUTH_CODE<br/>没有对应的 code_verifier
    AS->>Attacker: 9. 400 Bad Request<br/>invalid_grant

    Note over User,AS: 合法客户端出示 verifier
    Client->>AS: 10. POST /token<br/>code=AUTH_CODE<br/>code_verifier=ORIGINAL_VERIFIER
    AS->>AS: 11. SHA256(code_verifier)<br/>与存储的 code_challenge 对比
    AS->>Client: 12. 匹配后返回<br/>{access_token, refresh_token}
```

### Code Verifier 和 Code Challenge

```text
code_verifier = 随机生成的高熵字符串
                （长度 43-128，字符集 A-Z a-z 0-9 - . _ ~；RFC 7636 §4.1）

code_challenge = BASE64URL(SHA256(code_verifier))  （S256；RFC 7636 §4.2）

验证时：
  授权服务器重新计算 SHA256(code_verifier)
  与授权请求时收到的 code_challenge 对比
```

匹配只证明：来换令牌的一方持有当初生成 challenge 的 verifier。客户端类型仍按能不能保管凭证来分，见 [OAuth 2.0](/docs/protocols/oauth2-deep-dive/) 的「公开客户端与机密客户端」。机密客户端换令牌时仍要做客户端认证。

- SHA-256 是单向哈希。知道 `code_challenge` 反推不出 `code_verifier`
- `code_verifier` 最短 43 字符，字符集 66 个，穷举空间是 66^43
- 授权码只能用一次，有效期必须短（[RFC 6749 §4.1.2](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.2)）

## 常见攻击面

### Redirect URI 劫持

```mermaid
sequenceDiagram
    actor User as 用户
    participant LegitClient as 合法客户端
    participant AS as 授权服务器
    participant Attacker as 攻击者服务器

    Attacker->>User: 1. 诱导用户点击恶意链接<br/>client_id=合法App&redirect_uri=attacker.com
    User->>AS: 2. 用户在授权服务器正常登录
    AS->>User: 3. 302 重定向到 redirect_uri<br/>attacker.com?code=AUTH_CODE
    User->>Attacker: 4. 攻击者获得授权码
    Attacker->>AS: 5. POST /token<br/>code=AUTH_CODE<br/>公开客户端且无 PKCE 时可能换到令牌
```

- 授权服务器必须按预注册值做精确字符串匹配，不允许通配符，也不允许部分匹配（[RFC 9700 §4.1.3](https://www.rfc-editor.org/rfc/rfc9700#section-4.1.3)）
- 客户端使用 PKCE。攻击者截到 code，没有 `code_verifier` 也换不出令牌
- 客户端用 `state` 把回调绑回发起授权的会话
- 需要连参数一起保护时，用 PAR（[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126)）把授权请求放到后通道提交，前端通道只留 `request_uri`。Keycloak 侧的两种强制方式与报错区别见 [Keycloak PAR 实战](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)

### CSRF 与 State

攻击者在自己网站上嵌入一个隐藏的 iframe，指向：

```
https://auth-server.com/authorize?client_id=victim_app&redirect_uri=victim_app.com/callback&response_type=code&state=ATTACKER_STATE
```

受害者若已在授权服务器登录，授权服务器会把授权码回到 `victim_app.com/callback?code=CODE&state=ATTACKER_STATE`。客户端不核对 `state`，就可能把这次回调当成自己发起的授权。

客户端生成随机 `state`，在回调中核对它与自己存的值一致。攻击者预测不出合法的 `state`（[RFC 6749 §10.12](https://www.rfc-editor.org/rfc/rfc6749#section-10.12)）。`state` 把回调绑回发起授权的那次会话。PKCE 把授权码绑到这一次授权生成的 verifier。少了其中一项，另一项补不上。

### 授权码注入

攻击者把偷来的授权码注入自己与合法客户端的会话。合法客户端用正确的 `redirect_uri` 和客户端认证去换令牌，授权服务器若只核对这两项，会把令牌发给客户端，攻击者的会话就对上了受害者的资源。

令牌请求里再发一次 `redirect_uri`，只能发现授权请求和令牌请求里的地址不一致。注入时合法客户端用的就是它平时的回调地址，这项核对会通过。PKCE 让客户端出示的 verifier 对不上被注入授权码的 challenge。

### Mix-Up Attack

Mix-Up 利用的是客户端确认不了授权响应来自哪个授权服务器。RFC 6749 的授权响应不含 issuer。攻击者把授权请求导向自己控制的授权服务器后，合法客户端可能把授权码或令牌发到错误的一端。

- 客户端在 `/token` 请求中发送 `redirect_uri`（[RFC 6749 §4.1.3](https://www.rfc-editor.org/rfc/rfc6749#section-4.1.3)）
- 授权服务器在授权响应里返回 `iss`（[RFC 9207](https://www.rfc-editor.org/rfc/rfc9207)）
- 客户端核对返回的 `iss` 与预期的授权服务器一致

`redirect_uri` 再发一次，核对的是令牌请求里的回调地址和授权请求里的一致。注入时合法客户端用的就是它平时的回调地址，这项核对会通过。

## OAuth 2.1 草案和已发布的安全基线

OAuth 2.1 是对 2.0 的安全整合草案（[draft-ietf-oauth-v2-1](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/)）。已发布、可执行的安全要求以 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) 为准。

```mermaid
graph TD
    O20[OAuth 2.0 RFC 6749<br/>2012年] --> BCP[安全 BCP<br/>RFC 9700]
    BCP --> O21[OAuth 2.1<br/>草案]

    O20 --> RM1[Implicit Grant<br/>RFC 9700: SHOULD NOT]
    O20 --> RM2[Password Grant<br/>RFC 9700: MUST NOT]
    O20 --> RM3[Bearer Token in URI<br/>RFC 9700: MUST NOT]

    BCP --> ADD1[PKCE<br/>公开客户端 MUST<br/>机密客户端 RECOMMENDED]
    BCP --> ADD2[精确 redirect_uri 匹配]
    BCP --> ADD3[公开客户端的 Refresh Token<br/>发件人约束或轮换]
    BCP --> ADD4[issuer 参数<br/>RFC 9207]
```

| 变更 | OAuth 2.0（RFC 6749） | 已发布安全基线 / 草案方向 |
|------|---------|---------|
| Implicit Grant | 可用 | RFC 9700：SHOULD NOT；草案不再作为推荐流程 |
| Resource Owner Password Grant | 可用 | RFC 9700：MUST NOT |
| PKCE | RFC 7636 扩展，原针对公开客户端 | RFC 9700：公开客户端 MUST，机密客户端 RECOMMENDED |
| redirect_uri 匹配 | 注册了完整 URI 时按简单字符串比较（RFC 6749 §3.1.2.3） | RFC 9700：对预注册 URI 做精确字符串匹配 |
| Refresh Token | 无轮换要求 | RFC 9700 §2.2.2：公开客户端须发件人约束或轮换 |
| Bearer Token in URI | RFC 6750 定义了 query 传法 | RFC 9700：客户端 MUST NOT 把 Access Token 放进 URI query |
| issuer 验证 | RFC 6749 授权响应不含 issuer | RFC 9207：授权响应带 `iss` |

## 配置和核对

### Keycloak

Keycloak 默认对 public client 启用 PKCE。confidential client 可以在客户端设置里强制启用：

```bash
# Keycloak Admin CLI 强制 PKCE
kcadm.sh update clients/CLIENT_ID \
  -s attributes.pkce.code.challenge.method=S256
```

### oauth2-proxy

```yaml
# oauth2-proxy.cfg
provider = "keycloak-oidc"
code_challenge_method = "S256"
```

授权请求里必须出现 `code_challenge`。

### 核对 PKCE 是否生效

```bash
# 1. 抓取授权请求 URL，确认包含 code_challenge
# /authorize?...&code_challenge=xxx&code_challenge_method=S256

# 2. 确认 token 请求中包含 code_verifier
# POST /token  body: code=xxx&code_verifier=xxx&grant_type=authorization_code

# 3. 用无效的 code_verifier 请求 token，应返回 400
```

## 常见误区

| 误区 | 核对 |
|------|------|
| PKCE 只给移动 App 用 | RFC 9700 要求公开客户端 MUST 使用 PKCE，机密客户端 RECOMMENDED。单页应用和服务端应用都要核对 |
| 有 `client_secret` 就不用 PKCE | `client_secret` 证明客户端是谁。授权码注入时，去令牌端点认证的是合法客户端，密钥校验会通过 |
| 用了 HTTPS 就不需要 PKCE | HTTPS 保护传输。授权码仍可能在回调里被截走或掉包 |
| `state` 可有可无 | 没有 `state`，回调绑不回发起授权的那次会话 |
| OAuth 是认证协议 | OAuth 2.0 是授权协议。认证由 OIDC 在它之上完成 |
| 响应类型是 code 就安全 | 不加 PKCE 的授权码流程，公开客户端的授权码仍可被截获后兑换 |
| PKCE 校验失败一定是 provider 的问题 | 同一浏览器并发发起多条授权流时，后发的流会覆盖先发的 code verifier cookie，在 provider 侧表现为 `pkce_verification_failed`。网关场景下常见诱因是把静态资源也纳入受保护路由，见 [Envoy Gateway 原生 OIDC + Keycloak 落地与排错](/docs/solution-blogs/envoy-gateway-oidc-keycloak/) |

## 下一步

- [OAuth 2.1 收紧授权码和客户端约束](/docs/protocols/oauth2.1-changes/)：草案里的 PKCE、Implicit 和 ROPC，以及它们和 RFC 9700 的差别
- [OAuth 2.0 攻击面与防护](/docs/protocols/oauth2-attack-surface/)：回调、授权码和令牌被截走的路径
- [OpenID Connect](/docs/protocols/openid-connect/)：在授权码流程上加的身份认证层
- [SAML 2.0](/docs/protocols/saml2/)：另一种 SSO 协议
- [Keycloak 入门](/docs/keycloak/getting-started/)：OIDC 客户端配置

## 参考规范

- [RFC 6749 — The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)
- [RFC 6750 — Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)
- [RFC 7636 — PKCE](https://www.rfc-editor.org/rfc/rfc7636)
- [RFC 9126 — Pushed Authorization Requests](https://www.rfc-editor.org/rfc/rfc9126)
- [RFC 9207 — Authorization Server Issuer Identification](https://www.rfc-editor.org/rfc/rfc9207)
- [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700)
- [draft-ietf-oauth-v2-1](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/)

## 还要核对的几件事

公开客户端必须用 PKCE。机密客户端按 RFC 9700 是建议用。SPA、移动 App、CLI 和后端服务都应核对授权请求里有没有 `S256` 的 `code_challenge`。

PKCE 管的是授权码换令牌这一跳：换令牌的一方要持有当初的 `code_verifier`。DPoP 和 mTLS 管的是令牌怎么用：调 API 的一方要持有对应的密钥。

Keycloak 默认对 public client 启用 PKCE。confidential client 默认不强制。在客户端的 Advanced 里，把 `Proof Key for Code Exchange Code Challenge Method` 设为 `S256`。

标准 OIDC 库通常会自己生成 `code_verifier` 和 `code_challenge`。要核对的是授权服务器没有接受 `plain`，也没有客户端用自定义 HTTP 客户端跳过 PKCE。OAuth 2.1 仍是草案，升级库之前先按 RFC 9700 核对现网请求。
