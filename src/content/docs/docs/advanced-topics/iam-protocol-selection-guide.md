---
title: "协议选型：登录用 OIDC 或 SAML，API 用 Access Token"
description: "浏览器登录用 OIDC 或 SAML。调用 API 时，资源服务器校验的是 OAuth 2.0 Access Token，不是 ID Token。LDAP 查目录，SCIM 管帐号生命周期。"
date: 2026-07-10T00:00:00+08:00
lastmod: 2026-12-21T23:00:00+08:00
sidebar:
  order: 57
---

浏览器里登录，用 OpenID Connect（OIDC）或 SAML 2.0。调用 API 时，资源服务器校验的是 OAuth 2.0 Access Token。ID Token 只证明这次登录，不能拿去当 API 凭证。

协议各自的报文和端点，见[协议与标准](/docs/protocols/)。

## 先分清这次要解决的问题

选错协议，后面的配置会按错误的问题继续做。

| 问题 | 后果 | 常见做法 |
|------|------|----------|
| 用 OAuth 2.0 做认证 | 拿到 Access Token，仍不知道用户是谁 | 把 OAuth 2.0 当成社交登录协议 |
| 内部工具全部上 SAML | 每个 SP 都要交换 XML 元数据 | 几十个内部工具各自维护 metadata |
| OIDC 和 SAML 同时开，会话没统一 | 一个应用登出后，另一个应用还能进 | 双栈只配了登录，没配登出 |
| 缺 PKCE、不校验 `redirect_uri`、不用 `state` | 授权码被拦截，或出现 CSRF、Mix-Up Attack | 授权码流程只接了回调 |

用 OIDC 登录，不等于应用已经完成 API 授权。网关放行之后，资源服务器仍要验证 Access Token 的 `iss`、`aud`、有效期和权限。网关这一层见 [Keycloak + oauth2-proxy 的认证与后端校验边界](/docs/solution-blogs/keycloak-oauth2-proxy/)。

## 五个协议各管一件事

OIDC 是 OAuth 2.0 之上的身份层（[OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)）。OAuth 2.0 本身管的是受保护资源的访问（[RFC 6749](https://www.rfc-editor.org/rfc/rfc6749)）。

```mermaid
graph TD
    subgraph "IAM 协议体系"
        AUTH_N[认证<br/>OpenID Connect] --> |建在| AUTH_Z[授权<br/>OAuth 2.0]
        AUTH_N --> |浏览器登录可互换| SAML[SAML 2.0<br/>企业 SSO]
        DIR[LDAP<br/>目录查询] --> |用户源| AUTH_N
        DIR --> |用户源| SAML
        PROV[SCIM<br/>生命周期管理] --> |同步到| AUTH_N
        PROV --> |同步到| SAML
    end

    style AUTH_Z fill:#e1f5fe
    style AUTH_N fill:#c8e6c9
    style SAML fill:#fff9c4
    style DIR fill:#f3e5f5
    style PROV fill:#ffe0b2
```

| 协议 | 回答的问题 | 在 IAM 里的位置 | 数据格式 | 常见端口 |
|------|------------|----------------|----------|----------|
| **OAuth 2.0** | 这个客户端能访问哪些资源 | 授权。资源服务器按 Access Token 放行 | JSON | HTTPS |
| **OpenID Connect (OIDC)** | 这次登录的人是谁 | 认证。在 OAuth 2.0 上加 ID Token | JSON（JWT） | HTTPS |
| **SAML 2.0** | 企业身份提供方认的这个人是谁 | 联邦认证。跨组织传递断言 | XML | HTTPS |
| **LDAP** | 用户记录在哪里 | 目录查询和绑定验证 | ASN.1 / LDIF | 389 / 636 |
| **SCIM** | 帐号怎么创建、更新、停用 | 用户供应 | JSON（REST） | HTTPS |

要授权第三方访问资源，用 OAuth 2.0。要证明登录的人是谁，用 OIDC 或 SAML。要连企业 AD，用 LDAP。要自动创建或停用用户，用 SCIM。跨公司单点登录，用 SAML 或 OIDC Federation。

## 按需求往下走

一个项目可以同时走几条分支。SaaS 可以用 OIDC 让用户登录，用 OAuth 2.0 接第三方，再用 SCIM 同步企业客户的用户。

```mermaid
graph TD
    START["我需要什么？"] --> Q1{"需要授权第三方<br/>访问我在另一个服务上的资源？"}
    Q1 -->|是| Q1A{"有用户在场吗？"}
    Q1A -->|是| REC_OAuth_Code["OAuth 2.0 Authorization Code + PKCE<br/>需要用户身份时再加 OIDC"]
    Q1A -->|否| Q1B{"是服务间通信？"}
    Q1B -->|是| REC_OAuth_CC["OAuth 2.0 Client Credentials Grant"]
    Q1B -->|否| Q1C{"是没有浏览器的设备？"}
    Q1C -->|是| REC_OAuth_DC["OAuth 2.0 Device Code Grant"]
    Q1C -->|否| REC_OAuth_Code["OAuth 2.0 Authorization Code + PKCE<br/>让授权服务器处理用户认证"]

    Q1 -->|否| Q2{"需要跨组织 / 跨公司 SSO？"}
    Q2 -->|是| Q2A{"对方是否支持 OIDC？"}
    Q2A -->|是| REC_OIDC_FED["OIDC Federation<br/>或 OpenID Federation 1.0"]
    Q2A -->|否/传统企业| Q2B{"需要 SAML？"}
    Q2B -->|是| REC_SAML["SAML 2.0 SP-Initiated SSO"]
    Q2B -->|否| REC_OIDC["OpenID Connect"]
    Q2 -->|否| Q3{"应用类型？"}
    Q3 -->|"现代 SPA / 移动 App"| REC_OIDC_SPA["OIDC Authorization Code + PKCE"]
    Q3 -->|"传统 Web 应用<br/>/ .NET / Java EE"| Q3A{"技术栈偏好？"}
    Q3A -->|"已有 SAML 基础设施<br/>或使用 AD FS"| REC_SAML2["SAML 2.0"]
    Q3A -->|"现代化优先"| REC_OIDC_WEB["OIDC Authorization Code Flow"]
    Q3 -->|"需要查询/验证 AD/LDAP"| REC_LDAP["LDAP / LDAPS<br/>可选 Keycloak User Federation 封装"]
    Q3 -->|"需要自动化用户生命周期管理"| REC_SCIM["SCIM 2.0<br/>配合 IdP 的 SCIM 端点使用"]

    style REC_OAuth_Code fill:#c8e6c9
    style REC_OIDC fill:#c8e6c9
    style REC_OIDC_SPA fill:#c8e6c9
    style REC_OIDC_WEB fill:#c8e6c9
    style REC_OIDC_FED fill:#c8e6c9
    style REC_SAML fill:#fff9c4
    style REC_SAML2 fill:#fff9c4
    style REC_LDAP fill:#f3e5f5
    style REC_SCIM fill:#ffe0b2
    style REC_OAuth_CC fill:#e1f5fe
    style REC_OAuth_DC fill:#e1f5fe
```

SPA 或移动 App 登录走到 OIDC，只解决浏览器或 App 里的登录。这个应用还要调用 API 时，回到上面「授权第三方访问资源」那一支。资源服务器校验 Access Token，不校验 ID Token。

没有「把用户密码交给客户端」这条分支。[RFC 9700 §2.4](https://www.rfc-editor.org/rfc/rfc9700) 要求不得使用 ROPC。遗留系统应迁到 Authorization Code + PKCE。

## 几个常见场景怎么判断

### 登录

SaaS 要让企业客户用 Okta、Entra ID 或 Google Workspace 的帐号登录时，新接入先用 OIDC。客户现有 IdP 只给 SAML，再接 SAML。金融、政务和 AD FS 生态里，SAML 仍然常见。Keycloak 可以同时做 OIDC Provider 和 SAML IdP。Dex 只做 OIDC 到上游 IdP 的联邦代理，不原生支持 SAML。

内部的 Grafana、Jenkins、Harbor、GitLab，多数已经支持 OIDC。可以用 oauth2-proxy 做反向代理，也可以用工具自己的 OIDC 集成。为每个内部工具维护 SAML metadata，成本高于 OIDC。旧版 Jenkins 可能只有 SAML 插件，先看能不能升级。

原生 iOS 或 Android App 用 OIDC Authorization Code + PKCE。App 存不住 `client_secret`。PKCE 把授权码绑到发起这次请求的客户端，防止授权码被拦走后换令牌。库用 AppAuth。不要用 WebView 直接加载登录页，也不要用 Implicit Grant。[RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) 要求不要用 Implicit Grant：令牌可能被拦截，也无法按授权码流程校验。

用微信、Google 或 Apple 登录时，Google 和 Apple 支持 OIDC，微信用的是变种 OAuth 2.0。在 Keycloak 的 Identity Provider 里加上这些上游。同一个邮箱可能来自不同平台，帐号关联要单独处理。

Nginx Ingress 或 Traefik 要挡住未登录请求时，用 OIDC 配合 oauth2-proxy。Nginx Ingress 把 auth-url 指向 oauth2-proxy。Traefik 的 ForwardAuth 指向 `/oauth2/auth`。oauth2-proxy 用 `X-Auth-Request-User`、`X-Auth-Request-Email`、`X-Auth-Request-Groups` 把用户信息传给后端。配置见 [Keycloak + oauth2-proxy](/docs/solution-blogs/keycloak-oauth2-proxy/) 和 [Traefik ForwardAuth](/docs/solution-blogs/traefik-forwardauth-keycloak/)。

### 调用 API

Service A 调用 Service B，没有用户在场。用 OAuth 2.0 Client Credentials。A 用 `client_id` 和客户端凭证向授权服务器换 Access Token，再带着这个令牌调用 B。走 API Gateway 时，网关校验令牌。直连时，B 自己校验，用 Token Introspection 或本地 JWT 验证。静态 API Key 没有过期、scope、撤销和审计这些约束。

没有浏览器的设备要上报数据时，设备已经有自己的凭证就用 Client Credentials。出厂时还没有唯一凭证、需要人确认，用 Device Code Grant：设备向授权服务器要 `device_code` 和 `user_code`，用户在手机上打开验证地址并输入 `user_code`，设备轮询后拿到令牌。步骤见 [OAuth 2.0 设备授权流程](/docs/solution-blogs/oauth2-device-authorization-grant/)。能不能拿到 Refresh Token，取决于授权服务器、scope 和客户端策略。

### 目录、同步和迁移

从 AD / LDAP 同步用户到 SaaS，用户生命周期用 SCIM 2.0，读目录用 LDAP。不要把 LDAP 直接暴露到互联网。SCIM 走 HTTPS，带令牌，支持过滤和分页。Keycloak 用 LDAP User Federation 实时读目录。SCIM 服务端要按当前版本文档确认，不要假设裸安装就有。

从自建 LDAP 迁到 Keycloak 时，先让 Keycloak 用 LDAP User Federation 连上旧目录，用户还能登录。再分批把应用从直连 LDAP 改成对接 Keycloak OIDC。最后把用户导入 Keycloak，断开 LDAP。不要在第一步就切 DNS 或改认证端点。步骤见 [Keycloak LDAP/AD 联合配置](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

### 跨组织

两家公司合并后互相访问内部系统，两边很可能已经各有 IdP。传统做法是 SAML 2.0。新方案是 OIDC Federation。IdP 到 IdP 的联邦里，A 的 IdP 把 B 的 IdP 配成可信任方。用户在 A 登录后访问 B，B 的 IdP 信任 A 的断言。

[OpenID Federation 1.0](https://openid.net/specs/openid-federation-1_0.html) 用 Trust Anchor 和 Entity Statement 配置联邦信任。它不能自动替换已有的 SAML 互信。用不用，看参与方是否支持这份规范，以及信任怎么运营。

## 对照表

| 维度 | OAuth 2.0 | OIDC | SAML 2.0 | LDAP | SCIM 2.0 |
|------|----------|------|----------|------|----------|
| 核心目的 | 授权 | 认证 | 联邦认证 | 目录查询 | 用户生命周期 |
| 规范组织 | IETF | OpenID Foundation | OASIS | IETF | IETF |
| 规范基线 | RFC 6749 | OpenID Connect Core 1.0 | SAML 2.0 | RFC 4510 | RFC 7643 / 7644 |
| 传输格式 | 表单参数和 JSON | JSON（JWT） | XML | ASN.1 BER | JSON（REST） |
| 移动端 | 支持 | 支持 | 需要额外处理 | 不适用 | 不适用 |
| SPA | 支持，用 PKCE | 支持，用 PKCE | 不推荐 | 不适用 | 不适用 |
| 跨组织 SSO | 不是认证协议 | 支持 OIDC Federation | 原生支持 | 不适用 | 不适用 |
| 会话管理 | 规范不定义 | Session Management / Logout | SLO | 不适用 | 不适用 |
| 用户信息 | 各实现自定 | UserInfo | SAML Attributes | LDAP Schema | SCIM Schema |
| 发现与配置 | 无统一发现文档 | `/.well-known/openid-configuration` | Metadata XML | 手工配置 | ServiceProviderConfig |

## 选型时容易踩的坑

### 用 OAuth 2.0 做认证

OAuth 2.0 管授权。拿到 Access Token，不等于知道用户是谁。Access Token 给资源服务器用，格式和内容没有统一成身份断言。

需要认证时，用 OIDC，在 OAuth 2.0 上加 ID Token。只有 Access Token 时，用授权服务器的 Token Introspection，或按资源服务自己的令牌校验规则。不要把 OIDC UserInfo 当成通用的 OAuth 认证接口，除非这个授权服务器同时提供 OIDC，并且写明了调用约定。

### 把 ROPC 当成脚本或内网的快捷登录

`grant_type=password` 要求客户端直接收用户密码。RFC 9700 §2.4 要求不得使用这种授权。它扩大密码泄露面，也带不动 MFA、Passkey 这类需要授权服务器参与的多步认证。内网、测试环境、只有自己维护的客户端，都不是例外。

有人在场的登录用 Authorization Code + PKCE。没有用户在场的服务调用用 Client Credentials，客户端凭证设短有效期、最小 scope，并且轮换。没有浏览器的设备用 Device Authorization Grant。旧系统暂时迁不动，就登记成隔离的遗留风险，不要写进新架构。

### 在 SPA 和移动 App 里接 SAML

SAML 的 XML 签名和加密，对 React、Vue、Flutter 这类客户端太重。新应用默认用 OIDC。对接已有 SAML IdP，例如 AD FS、Shibboleth，才用 SAML。

后端是 .NET 或 Spring Security 时，这些框架的 SAML 支持可能比 OIDC 更早落地。按现有栈判断。已有 AD FS 的环境，还要把 AD FS 自己的退场路径算进去。迁到 Entra ID 还是迁到自建 IdP，见 [AD FS 迁移 Microsoft Entra ID](/docs/solution-blogs/adfs-migration-entra-id/)。

### 在公网暴露 LDAP

LDAP 的默认安全模型假设它在内网运行。把 LDAP 暴露到互联网，目录就暴露在暴力尝试下。用 SCIM，或用 IdP 的 User Federation 包住 LDAP。外部要访问时，走 VPN 或 Zero Trust 隧道，不要直接开 389/636。

### 五个协议全支持

同时支持 OIDC、SAML、LDAP、SCIM，每一种都要注册、属性映射、密钥轮换和排错路径。先按已确认的应用和客户约束定边界。新应用通常从 OIDC 开始。已有 SAML 信任关系才引入 SAML。LDAP 交给 IdP 的 User Federation 或目录适配层。下游确实需要自动开通、变更和禁用时，再实现 SCIM。每增加一种协议，同时补齐密钥或元数据轮换、失败重试、审计和回滚。

### 选完协议就不管令牌生命周期

Access Token 设多长、Refresh Token 要不要轮换、登出时前端令牌清了但后端令牌还有效，这些不在协议名字里。按资源风险、撤销能力、客户端类型和可接受的重新认证频率来定。不要把某个产品的默认值当成通用基线。登出时要不要通知 IdP，按协议和会话模型验证，不能只清浏览器端状态。细节见 [OAuth 2.0 Token 管理](/docs/protocols/oauth2-deep-dive/) 和 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。

## 常见问题

### OAuth 2.1 还在草案阶段，现有系统要整体升级吗？

不用为了版本号整体重写。OAuth 2.1 仍是 IETF Internet-Draft，不是已发布的 RFC。草案状态以 [IETF Datatracker](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/) 为准。现有 OAuth 2.0 系统按已发布的 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) 逐项改：授权码流程用 PKCE，不用 Implicit Grant 和 ROPC，并精确校验 `redirect_uri`。`iss` 参数结合 [RFC 9207](https://www.rfc-editor.org/rfc/rfc9207) 的 Mix-Up Attack 防护来评估。

这些改动可以在现有 OAuth 2.0 上分阶段做。先做负向测试和小流量切换。不要用「支持 OAuth 2.1」代替具体验收项。草案里收了哪些变化，见 [OAuth 2.1 收紧授权码和客户端约束](/docs/protocols/oauth2.1-changes/)。

### 中小企业只有 50 个员工，需要这些协议吗？

需要，但不需要全上。可以先用 OIDC 统一登录。要不要 SCIM，看下游系统是否支持、离职回收要多快、人工操作是否已经成为风险。SAML 只在现有 IdP 或业务伙伴要求时引入。本地帐号、LDAP 和云 IdP 怎么选，看现有身份源、运维能力和故障回退路径，不看员工数。

### SAML 和 OIDC 能同时开吗？

能。Keycloak、Okta、Entra ID 都可以同时做 SAML IdP 和 OIDC Provider。代价在三处：用户在 OIDC 端登出后，SAML 端的会话可能还在；两套协议的排错路径不同；要有人同时看得懂 JWT 和 XML 签名。

能统一用 OIDC，就不要再引入 SAML。客户用的是 AD FS、业务要求满足不了时，再加 SAML。

### 用 Keycloak，协议选择会不会简单一些？

会。在 Keycloak 里创建 OIDC Client 或 SAML Client，协议细节由 Keycloak 处理。开发者要判断的是该建哪一种 Client。

Keycloak 不把自己当成 LDAP Server。它用 User Federation 反向读 LDAP。SCIM 服务端要看当前版本是否已经打开对应能力，不要假设裸安装就有。

### LDAP 还要学吗？

环境里有 Windows 域控或已有目录联邦时，会遇到 AD。这时要懂 LDAP/LDAPS 的连接、查询过滤器和属性映射。应用只通过 OIDC 接入 IAM 时，应用本身不必直接实现 LDAP。没有 AD、身份数据在数据库里的新项目，可以不把 LDAP 当成应用接口。

### Device Code 为什么不能用于 SPA？

Device Code Grant 假设设备能显示 `user_code`，并且用户有第二台设备完成认证。SPA 在同一个浏览器里做完登录，应该用 Authorization Code + PKCE。把 Device Code 用在 SPA 上，会多出轮询，`user_code` 也可能被截获。

## 接入前先验证边界

协议名字写进架构图，不等于接入完成。下面这组检查把「能登录」和「能安全运行」分开。

| 检查项 | 最小验收动作 | 不通过时 |
|--------|--------------|----------|
| OIDC 发现与签发者 | 从应用实际使用的 issuer URL 读 `/.well-known/openid-configuration`，确认 `authorization_endpoint`、`token_endpoint` 和 `jwks_uri` 属于同一个发行者 | 先修 issuer、反向代理的外部 URL 或 TLS 终止，不要先改应用代码 |
| 令牌用途 | 用测试令牌分别验证 `iss`、`aud`、`exp` 和权限声明。资源服务不能只验签名 | 回退到旧客户端或网关规则。保留失败令牌的 `iss`/`aud`，不要记录完整令牌 |
| 回调与 PKCE | 用一次成功授权，和一次错误 `redirect_uri` 或 `code_verifier` 的请求做负向测试 | 不要放宽回调地址，也不要关闭 PKCE |
| SAML 元数据 | 校验 Entity ID、ACS URL、签名证书有效期，并用过期证书演练拒绝 | 保留旧证书和旧 SP 配置。先完成证书轮换，再切生产信任 |
| SCIM 生命周期 | 用测试用户演练创建、属性更新、`active=false` 和重复请求。确认下游重试不会产生重复帐号 | 暂停自动推送，进入人工补偿。不要直接删生产帐号 |

发现文档返回 200，只证明配置读得到。资源服务的令牌校验还要按这个授权服务器的约定做。SCIM 也不能只看 HTTP 成功码，还要核对下游最终状态。

接入按这个顺序做，出问题可以退回去：

1. 先创建新客户端或新 SP，旧客户端不动。新配置只允许一个测试用户或测试组。
2. 做完上表里的成功和负向测试，记下 issuer、受众、回调地址、证书指纹和下游帐号状态。
3. 小范围切流量，看登录失败率、回调错误、令牌校验失败和 SCIM 重试队列。
4. 出异常时，把认证入口切回旧客户端或旧 SP，暂停 SCIM 推送。不要用接受任意 `aud`、任意 `redirect_uri`，或跳过签名校验来止血。

## 和架构设计的关系

协议回答用什么格式传递身份和授权。架构回答身份数据放在哪、谁做决策、怎么扩展，见 [IAM 架构设计](/docs/advanced-topics/iam-architecture-design/)。

选了 SAML，IAM 就要支持 XML 签名验证和 Metadata 管理。选了 LDAP，架构里就要有一个组件承担目录查询的延迟。协议定下来之后，再做架构，并选定[授权模型](/docs/advanced-topics/authorization-models/)。

平台要同时支持 OIDC 和 SAML 时，跨协议会话、属性映射和排错见 [IAM 多协议集成](/docs/solution-blogs/iam-multi-protocol-integration/)。

## 小结

拿到一个需求，先问三件事：这是授权还是认证？是内部还是跨组织？有用户在场，还是服务间通信？

- OAuth 2.0 管授权。OIDC 在它上面管认证。
- 浏览器登录可以用 OIDC 或 SAML。调用 API 用 Access Token。
- SAML 在企业联邦里仍然常用。新的 SPA 和移动 App 登录用 OIDC。
- LDAP 是目录。多数应用不直接连它。
- SCIM 把建帐号、改帐号、停帐号变成接口调用。
