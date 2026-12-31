---
title: "会话和 Token 从签发管到吊销"
description: "登录之后会话和 Token 怎么续、怎么作废。刷新令牌一旦被重用，吊销的是当前有效的刷新令牌，合法客户端要重新授权。"
date: 2026-07-10T00:00:00+08:00
sidebar:
  order: 58
---

刷新令牌被重用时，授权服务器吊销的是当前仍有效的那枚刷新令牌。合法客户端要重新走授权。该用户在其他客户端上的令牌不在这次吊销范围内。

登录成功之后，还要管会话和 Token 能活多久、怎么刷新、什么时候作废。SSO 模式见[单点登录](/docs/core-capabilities/sso-single-sign-on/)。

## 三层会话各管一段

一次登录会打开一段受控的信任窗口。窗口里，用户不必每进一个应用就再输一次密码。窗口什么时候关、怎么延长、怎么提前作废，决定了被盗凭证还能用多久。

| 会话层 | 含义 | 生命周期 |
|--------|------|---------|
| **IdP 会话** | 用户在 IdP（如 Keycloak）的登录状态 | 用户登出或超时 |
| **应用会话** | 用户在某应用内的登录状态 | 应用自身管理 |
| **Token 会话** | Access Token / Refresh Token 的有效期 | Token 过期或吊销 |

三层通过 OIDC、SAML 联动，但各自计时。应用 A 登出了，应用 B 的本地会话仍可能还在。IdP 会话还在，也不等于已经签出的 Access Token 立刻失效。

## Token 生命周期

OAuth 2.0 / OIDC 的会话，落到实处是 Token 的签发、刷新和吊销。

```mermaid
sequenceDiagram
    participant U as 用户/客户端
    participant IdP as IdP (Keycloak)
    participant App as 应用
    participant RS as 资源服务器

    Note over U,RS: 第一阶段：认证与授权
    U->>IdP: 1. 登录请求（OIDC Authorization Code + PKCE）
    IdP->>U: 2. 返回授权码（Authorization Code）
    U->>IdP: 3. 授权码换取 Token（Token Endpoint）
    IdP->>U: 4. Access Token + Refresh Token + ID Token

    Note over U,RS: 第二阶段：使用 Access Token
    U->>RS: 5. API 请求 (Authorization: Bearer <AT>)
    RS->>RS: 6. 验证签名 + aud + exp
    RS->>U: 7. 返回资源

    Note over U,RS: 第三阶段：Token 过期 → 刷新
    U->>IdP: 8. Refresh Token 请求新 Access Token
    IdP->>IdP: 9. 验证 Refresh Token + 轮换
    IdP->>U: 10. 新 Access Token + 新 Refresh Token

    Note over U,RS: 第四阶段：用户登出
    U->>IdP: 11. 登出请求（/logout, 含 id_token_hint）
    IdP->>IdP: 12. 销毁 IdP Session；按部署策略撤销/拒绝后续 Token
    IdP->>App: 13. 可选：Backchannel Logout 通知
```

### Access Token

资源服务器用 Access Token 判断这个请求有没有权限。

- **格式**：通常是 JWT（自包含），也可以是 Opaque（引用型，需 Introspection）
- **有效期**：由 IAM/Realm 配置决定。越短，泄露后还能用的窗口越小，刷新也越频繁
- **验证方式**：资源服务器用 IdP 公钥验证签名（RS256/ES256），不依赖 IdP 在线
- **关键声明**：`sub`（用户）、`iss`（签发者）、`aud`（接收方）、`exp`（过期时间）、`scope`（权限范围）、`iat`（签发时间）

资源服务器没有验证 `aud` 时，发给应用 A 的 Token 会被应用 B 接受。Keycloak 里如果没有为 client 配置 audience mapper，Token 的 `aud` 可能默认是 `account`，接收方会报 `expected audience`。

### Refresh Token

Refresh Token 用来换新的 Access Token，用户不必每次过期都重新登录。

- **轮换**：每次用 Refresh Token 换新 Access Token 时，授权服务器再发一枚新的 Refresh Token，并作废刚用过的那枚
- **重用检测**：已作废的 Refresh Token 再被提交，授权服务器知道这条刷新链出了问题。它分不出是攻击者先用，还是合法客户端先用，所以吊销当前仍有效的那枚 Refresh Token。合法客户端要重新取得授权。见 [RFC 9700 §4.14.2](https://www.rfc-editor.org/rfc/rfc9700#section-4.14.2)
- **有效期**：通常几小时到几天，比 Access Token 长，但不应超过 IdP 会话的绝对超时
- **存储**：Web 应用用 HttpOnly Secure Cookie。SPA 用 BFF，不要让浏览器直接持有 Refresh Token

公开客户端的 Refresh Token 必须做发件人约束，或者做轮换。见 [RFC 9700 §2.2.2](https://www.rfc-editor.org/rfc/rfc9700#section-2.2.2)。Keycloak 是否轮换，由 Realm 的 **Revoke Refresh Token** 决定。打开后，刷新请求会撤销旧 Refresh Token，并签发新的 Refresh Token。支持这项能力，不等于每个部署默认已打开。

Keycloak 在同一条刷新链上发现已经有更新的 Refresh Token，或同一枚 Token 的使用次数超过 `refreshTokenMaxReuse`（默认 `0`）时，刷新返回 `invalid_grant`。并发刷新、失败重试和会话是否还活着，见 [IAM BFF 模式与 SPA Token 安全](/docs/solution-blogs/iam-bff-spa-token-architecture/)。

### ID Token

ID Token 用在 OIDC 认证流程里，告诉客户端当前登录的是谁。它不授予资源访问权限。

- **用途**：客户端验证用户身份后创建本地会话，不发给资源服务器
- **验证项**：签名、`iss`（issuer）、`aud`（client_id）、`exp`（过期）、`iat`（签发）、`nonce`（防重放）
- **有效期**：通常与 Access Token 一致或略短

## SSO 会话

### 已登录后再进另一个应用

用户已在 IdP 登录、会话仍有效时，再打开一个应用：

1. 应用把用户重定向到 IdP 的 `/authorize`
2. IdP 看到已有有效会话，跳过认证
3. 直接签发新 Token
4. 用户不再输密码

IdP 会话被劫持后，持有这个会话的人可以进入已授权的应用。

### 登出要传到哪一层

OIDC 有三种登出机制：

| 机制 | 说明 | 适用场景 |
|------|------|---------|
| **RP-Initiated Logout** | 用户从应用发起登出，应用重定向到 IdP 的 `/logout`，IdP 销毁会话后可选重定向回应用 | 基础场景，需要 `id_token_hint` |
| **Backchannel Logout** | IdP 通过后端直连通知已登录的应用销毁会话 | 敏感应用，需要应用支持 Backchannel Logout URI |
| **Frontchannel Logout** | IdP 通过 iframe 在前端通知应用登出 | 遗留场景，受第三方 Cookie 限制 |

生产上先做 RP-Initiated Logout，敏感应用再加 Backchannel Logout。Keycloak 在客户端设置里可以配 Backchannel Logout URL，但这个字段和 Front-Channel Logout 是同一客户端上的互斥开关。配了 URL 却没关开关时，不会有登出请求发出。

用户在应用 A 登出后，应用 B 刷新页面仍是登录状态，常见原因是 Backchannel Logout 没配，或应用 B 的登出端点不可达。源码级判定、Logout Token 字段和 oauth2-proxy 的跳转配置见 [IAM 单点登出排错](/blog/keycloak-single-logout/)。

## 会话超时与吊销

### Keycloak 的会话超时

Keycloak 的会话超时分在两个 Tab。**Realm Settings → Sessions** 管用户会话（SSO Session Idle / Max）和客户端会话（Client Session Idle / Max）。**Realm Settings → Tokens** 管 Access Token 生命周期和 Refresh Token 轮换开关。改了 Client Session，不等于改了整个 Realm 的登录有效期。

| 配置项 | 位置 | 建议 |
|--------|------|------|
| **SSO Session Idle** | Sessions | 按应用风险和用户操作模式设定 |
| **SSO Session Max** | Sessions | 高风险管理面应明显短于普通办公应用 |
| **Client Session Idle / Max** | Sessions | 留空即继承 SSO 值；只收紧、不放大 |
| **Access Token Lifespan** | Tokens | 在可接受的刷新开销下尽量缩短 |

`SSO Session Idle` 是用户无操作后的空闲超时。`SSO Session Max` 是绝对超时：无论用户是否活跃，到时间后必须重新认证。

客户端会话是用户会话的子会话。它的到期时刻还要与用户会话到期时刻取最小值，所以把 Client Session Max 调得比 SSO Session Max 更大，不会延长 Refresh Token 的有效期。26.5 起这种越界配置会在保存时被直接拒绝。各字段的取值优先级、校验报错文本与 `kcadm` 配置示例见 [Keycloak 会话超时：SSO 与 Client Session 约束](/blog/keycloak-session-timeouts/)。

### 吊销范围

| 场景 | 触发 | 吊销范围 |
|------|------|---------|
| 用户主动登出 | 用户点击登出 | 该用户的 IdP 会话。Token 是否立刻失效，取决于撤销与校验策略 |
| 密码修改 | 用户修改密码 | 该用户的会话可以被撤销，要在 Realm Settings 里打开对应策略后再验证 |
| 管理员吊销 | Admin Console 中 `Revoke` | 指定会话 |
| 安全事件 | 风险检测触发 | 指定用户或所有用户，按运维动作决定 |
| Refresh Token 重用 | 已作废的 Refresh Token 再被提交 | 当前仍有效的那枚 Refresh Token。合法客户端要重新授权 |

Keycloak 的 Admin Console → Sessions 可以看到当前活跃会话，并能手动吊销。API 可以用 `DELETE /admin/realms/{realm}/sessions/{session}`。

### 上线前要核对的配置

1. **不要把 SSO Session Max 设成 30 天。** Token 刷新已经能让用户不反复登录。会话越长，被盗 Cookie 还能用的时间越长。

2. **密码修改后验证旧会话是否失效。** Keycloak 的 **Revoke Refresh Token** 在 Realm Settings → Tokens，用于刷新令牌轮换和撤销。它不会自动销毁已经存在的 Access Token，也不会自动销毁应用本地会话。登出、会话撤销和 Token 校验要分开验证。

3. **不要只比一个默认值。** Refresh Token 的实际可用窗口受 Realm/客户端配置、SSO Session Max、轮换和撤销策略共同影响。上线前用真实配置验证：会话到期后刷新是否被拒绝；旧 Refresh Token 重用后，当前那枚仍有效的 Refresh Token 是否失效，合法客户端是否必须重新授权。

4. **SPA 不要直接拿 Refresh Token。** 浏览器的 localStorage / sessionStorage 对 XSS 不安全。SPA 用 BFF：Token 只存在后端会话里，浏览器只拿 HttpOnly Session Cookie，刷新由后端发起。后端调的是 Token Endpoint。前端只调一个自己的刷新接口、Token 仍然进浏览器，攻击面没有变。BFF 与网关模式的边界、并发刷新的排错见 [IAM BFF 模式与 SPA Token 安全](/docs/solution-blogs/iam-bff-spa-token-architecture/)。

## IAM 会话管理 FAQ

### Q1：SSO Session Idle 和 SSO Session Max 应该设多少？

| 风险等级 | 示例 | Idle | Max |
|---------|------|------|-----|
| 低 | 内部 Wiki、知识库 | 60min | 24h |
| 中 | 企业内部应用、邮件 | 15-30min | 8h |
| 高 | 财务系统、管理后台 | 5-10min | 1-2h |
| 极高 | 生产环境管理、安全控制台 | 3-5min | 15min |

Idle 缩到 5 分钟以内时，用户会更常被要求重新认证。可以用 Refresh Token 减少这种感知，但不能用它绕过 Max。

### Q2：Access Token 过期后，前端怎么无感刷新？

前端拦截 401，用 Refresh Token 换新的 Access Token，再重试原请求。

1. 多个 401 同时出现时只发一次刷新请求
2. 刷新失败，例如 Refresh Token 也过期或已被吊销，跳转登录页
3. SPA 用 BFF。非 SPA 用 HttpOnly Cookie 存 Refresh Token

### Q3：OIDC 和 SAML 的会话管理有什么区别？

| 方面 | OIDC | SAML |
|------|------|------|
| 会话载体 | Token（JWT 或 Opaque） | XML Assertion |
| 刷新机制 | Refresh Token + 轮换 | 没有标准刷新，需重新发起 SAML Request |
| 登出 | RP-Initiated + Backchannel | SLO（Single Logout），SOAP 绑定较重 |
| 移动/SPA 支持 | 原生支持 | 困难（重定向 + POST 绑定） |
| 会话状态 | 无状态（Token 自包含） | 通常需要 IdP 端状态 |

OIDC 的会话靠 Token 刷新。SAML 没有对等的刷新令牌，登出要走 SLO。

### Q4：Keycloak 的 Session 存在哪里？怎么水平扩展？

- **单节点**：存在 Infinispan（内存缓存），重启后 Session 丢失
- **集群模式**：Infinispan 分布式缓存，Session 在节点间复制。节点发现和传输栈按当前 Keycloak 版本的集群文档配置，不要直接复制旧版 `DNS_PING` 示例
- **外部存储**：Keycloak 支持 Infinispan 外部缓存服务器。Session 仍以内存为主，不建议用数据库持久化 Session

高可用至少 2 个节点，加上 Infinispan 分布式缓存。配置细节见 [Keycloak 高可用与灾备方案](/docs/solution-blogs/keycloak-ha-dr/)。集群发现以 [Keycloak 高可用概述](https://www.keycloak.org/high-availability/introduction) 为准。

### Q5：IAM 会话固定攻击是什么？怎么防？

攻击者在用户登录前先拿到一个会话标识，例如 Keycloak 的 `AUTH_SESSION_ID` Cookie，再诱骗用户用这个会话 ID 完成登录。登录成功后，攻击者也持有同一个会话 ID。

Keycloak 在登录成功后更换会话 ID。认证完成时重新分配 `AUTH_SESSION_ID`，旧的未认证会话 ID 失效。

- 自定义认证 SPI 如果绕过了会话 ID 轮换，会重新引入这个漏洞
- 通过 Identity Provider 登录时，首次从外部 IdP 返回后也会更换会话 ID
- 反向代理（Nginx/Traefik）不应缓存 `KEYCLOAK_SESSION` / `AUTH_SESSION_ID` Cookie

### Q6：「记住我（Remember Me）」和「Keep Me Signed In」怎么实现？

| 功能 | 作用 | 实现方式 | 安全风险 |
|------|------|---------|---------|
| **Remember Me** | 用户关浏览器再打开时，自动恢复 IdP 会话 | 持久化 Cookie（`KEYCLOAK_REMEMBER_ME`），浏览器关闭不删除 | Cookie 泄露后，账户可被长期冒用 |
| **Keep Me Signed In** | 用户关浏览器后，Access Token 过期但可用 Refresh Token 续期 | 长有效期 Refresh Token + Silent Refresh（iframe） | Refresh Token 泄露 |

Keycloak 在 Realm Settings → Tokens → **Remember Me** 控制这项。打开后，登录页显示「记住我」。`KEYCLOAK_REMEMBER_ME` Cookie 的 Max-Age 由 Realm Settings → Tokens → `Remember Me (token idle timeout)` 控制，默认 30 天。

- 企业内部应用可以打开 Remember Me，并把有效期缩到 7 天
- 面向公网的应用不要打开，或用 1 天
- 配合设备识别和异常登录告警，见 [IAM 安全最佳实践](/docs/advanced-topics/security-best-practices/)

## 延伸阅读

- [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)：授权方式和安全边界
- [OAuth 2.0 攻击面与防护图解](/docs/protocols/oauth2-attack-surface/)：Token 泄露、CSRF、重放
- [OpenID Connect 详解](/docs/protocols/openid-connect/)：ID Token 和 UserInfo
- [JWT 深入解读](/docs/protocols/jwt-deep-dive/)：JWT 结构、签名验证、JWS/JWE/JWK
- [IAM 安全最佳实践](/docs/advanced-topics/security-best-practices/)：Session Cookie 和 Token 保护
- [Keycloak OAuth2-Proxy 配置与排错](/docs/solution-blogs/keycloak-oauth2-proxy/)：Token audience
- [Keycloak 高可用与灾备方案](/docs/solution-blogs/keycloak-ha-dr/)：会话复制和集群
- [Keycloak Redis 外部会话缓存](/docs/solution-blogs/keycloak-redis-session-cache/)：用 Redis 做会话跨节点共享

## 小结

刷新令牌重用后，先核对当前那枚仍有效的 Refresh Token 是否已经失效，以及合法客户端是否必须重新授权。不要按「该用户的全部 Token 都已吊销」去验收。IdP 会话、应用会话和 Token 各自计时。登出要传到这三层，否则另一个应用刷新后仍是登录状态。
