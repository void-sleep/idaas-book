---
title: "术语表：IAM、OAuth、OIDC、SAML 与 SCIM"
description: "术语表按协议和产品名速查。IDaaS 是第三方托管并负责运维的 IAM；自己部署并值守的 Keycloak 是自建 IAM，不是 IDaaS。"
date: 2024-05-05T00:00:00+08:00
sidebar:
  order: 99
---


术语表按协议、能力和产品里常见的名字排列。点术语可以进对应正文。

## 协议与标准

| 术语 | 全称 | 说明 |
|-----|------|------|
| **[OAuth 2.0](/docs/protocols/oauth2-deep-dive/)** | OAuth 2.0 Authorization Framework | 授权框架（RFC 6749），不是认证协议；OAuth 并非 "Open Authorization" 的缩写，名称即 OAuth |
| **[OIDC](/docs/protocols/openid-connect/)** | OpenID Connect | 基于 OAuth 2.0 的身份认证协议 |
| **[SAML 2.0](/docs/protocols/saml2/)** | Security Assertion Markup Language 2.0 | 基于 XML 的身份联邦协议（OASIS 标准，2005） |
| **[SCIM](/docs/protocols/scim-protocol/)** | System for Cross-domain Identity Management | 跨域身份管理协议（RFC 7642 概念 / 7643 Schema / 7644 Protocol） |
| **[JWT](/docs/protocols/jwt-deep-dive/)** | JSON Web Token | JSON 格式的安全令牌（RFC 7519） |
| **[JWS](/docs/protocols/jwt-deep-dive/)** | JSON Web Signature | JSON 签名通用规范（RFC 7515），JWT 常用其作签名 |
| **[JWE](/docs/protocols/jwt-deep-dive/)** | JSON Web Encryption | JSON 加密通用规范（RFC 7516） |
| **[JWK](/docs/protocols/jwt-deep-dive/)** | JSON Web Key | JSON 密钥表示（RFC 7517） |
| **JWA** | JSON Web Algorithms | JSON 签名/加密算法（RFC 7518） |
| **[LDAP](/docs/protocols/ldap-directory-services/)** | Lightweight Directory Access Protocol | 轻量级目录访问协议 |
| **TLS** | Transport Layer Security | 传输层安全协议 |
| **[mTLS](/docs/core-capabilities/mtls-workload-identity/)** | Mutual TLS | 双向 TLS。服务间 mTLS 让两端都出示证书，通道认证持有对应私钥的对端。加密不等于授权；持有任意 TLS 证书也不等于策略能点名的工作负载身份 |
| **[双向 TLS](/docs/core-capabilities/mtls-workload-identity/)** | Mutual TLS | 即 mTLS。见上条 |
| **[SPIFFE](/docs/protocols/spiffe/)** | Secure Production Identity Framework for Everyone | 为工作负载签发 SPIFFE ID 与 SVID 的身份标准 |
| **[AuthZEN](/docs/protocols/authzen/)** | OpenID AuthZEN Authorization API | PEP 向 PDP 询问授权决策的标准 API，不定义授权模型，也不是策略引擎 |
| **[SSF](/docs/protocols/shared-signals-caep/)** | OpenID Shared Signals Framework | 在 Transmitter 和 Receiver 之间传递 SET 安全事件的框架；CAEP 是其上的连续访问评估事件配置，不代替会话吊销 |
| **[PAR](/docs/protocols/par-jar-jarm/)** | OAuth 2.0 Pushed Authorization Requests | 客户端先把授权请求 POST 到授权服务器，浏览器只带 `request_uri`（RFC 9126）；不签名请求，也不替代 PKCE |
| **[JAR](/docs/protocols/par-jar-jarm/)** | JWT-Secured Authorization Request | 把授权请求参数放进签名、并可选加密的 Request Object（RFC 9101）；按值传递时参数仍可出现在浏览器 URL |
| **[JARM](/docs/protocols/par-jar-jarm/)** | JWT Secured Authorization Response Mode for OAuth 2.0 | 把授权响应参数装进 JWT 返回（OpenID Foundation Final）；不是请求保护机制 |
| **[PKCE](/docs/protocols/oauth2-authorization-code-pkce/)** | Proof Key for Code Exchange | OAuth 2.0 授权码增强（RFC 7636） |
| **[公开客户端](/docs/protocols/oauth2-deep-dive/)** | Public Client | 保管不了客户端凭证的 OAuth 客户端（RFC 6749 §2.1），典型是原生应用或浏览器应用；安装包或前端包里有 secret 字符串，也不等于机密客户端 |
| **[机密客户端](/docs/protocols/oauth2-deep-dive/)** | Confidential Client | 能保管客户端凭证的 OAuth 客户端（RFC 6749 §2.1），典型是服务端应用；Client Credentials 只给这类客户端 |
| **[DPoP](/docs/protocols/oauth2-dpop/)** | Demonstrating Proof of Possession | Token 持有证明（RFC 9449） |
| **[Token Exchange](/docs/protocols/oauth2-token-exchange/)** | OAuth 2.0 Token Exchange | 用已有安全令牌换新令牌（RFC 8693），通常改 audience 或 scope；delegation 保留 actor，impersonation 让接收方把调用方当成 subject |
| **[SLO](/docs/core-capabilities/sso-single-sign-on/)** | Single Logout | 单点登出。OIDC 里 RP-Initiated 把登出送到 OP；Front-Channel 和 Back-Channel 是 OP 通知其他 RP 的两条路 |
| **[RP-Initiated Logout](/docs/core-capabilities/sso-single-sign-on/)** | OpenID Connect RP-Initiated Logout 1.0 | RP 请求 OP 登出 End-User。停在 OP 侧登出请求，不单独清掉其他 RP 会话 |
| **[Front-Channel Logout](/docs/core-capabilities/sso-single-sign-on/)** | OpenID Connect Front-Channel Logout 1.0 | OP 经 User Agent 通知 RP。停在正在登出的那个浏览器 |
| **[Back-Channel Logout](/docs/core-capabilities/sso-single-sign-on/)** | OpenID Connect Back-Channel Logout 1.0 | OP 向 RP POST Logout Token。停在已登记且 OP 可达的 logout URI |
| **[FIDO2](/docs/core-capabilities/multi-factor-authentication/)** | Fast IDentity Online 2 | 无密码认证标准，= WebAuthn（W3C）+ CTAP2（FIDO Alliance） |
| **[WebAuthn](/docs/core-capabilities/multi-factor-authentication/)** | Web Authentication | W3C 的 Web 认证 API（Recommendation） |
| **[DID](/docs/advanced-topics/future-of-idaas/)** | Decentralized Identifier | 去中心化标识符（W3C Recommendation，2022-07-19） |
| **[VC](/docs/advanced-topics/future-of-idaas/)** | Verifiable Credential | 可验证凭证（W3C Recommendation；1.1: 2022-03-03，2.0: 2025-05-15） |
| **[Device Flow](/docs/protocols/oauth2-deep-dive/)** | OAuth 2.0 Device Authorization Grant | 设备授权流（RFC 8628），适用于无浏览器或输入受限的设备 |
| **[OpenID4VCI](/docs/advanced-topics/future-of-idaas/)** | OpenID for Verifiable Credential Issuance | 钱包用 OAuth 2.0 向 Credential Issuer 取可验证凭证。停在签发，不管出示 |
| **[OpenID4VP](/docs/advanced-topics/future-of-idaas/)** | OpenID for Verifiable Presentations | 验证方向钱包请求出示，收回 VP Token。停在出示；EUDI Wallet 远程出示可用这份协议，也可用 ISO/IEC 18013-7 |
| **mDL** | mobile Driver's License | 移动驾照（ISO 18013-5），可验证凭证在物理身份上的现实落地 |

## 认证与授权

| 术语 | 全称 | 说明 |
|-----|------|------|
| **[AuthN](/docs/fundamentals/authentication-vs-authorization/)** | Authentication | 认证——"你是谁？" |
| **[AuthZ](/docs/fundamentals/authentication-vs-authorization/)** | Authorization | 授权——"你能做什么？" |
| **[SSO](/docs/core-capabilities/sso-single-sign-on/)** | Single Sign-On | 单点登录 |
| **[MFA](/docs/core-capabilities/multi-factor-authentication/)** | Multi-Factor Authentication | 多因素认证 |
| **[2FA](/docs/core-capabilities/multi-factor-authentication/)** | Two-Factor Authentication | 双因素认证 |
| **[密码策略](/docs/core-capabilities/password-policy/)** | Password Policy | 约束口令怎么设、何时校验的 IAM 能力；不管第二因素，也不把 Passkey 收成口令规则 |
| **[无密码](/docs/core-capabilities/password-policy/)** | Passwordless | 主登录不再依赖用户记住的口令。Passkey 是一种无密码凭据；是否还要第二因素由认证策略决定 |
| **[TOTP](/docs/core-capabilities/multi-factor-authentication/)** | Time-based One-Time Password | 基于时间的一次性密码 |
| **[HOTP](/docs/keycloak/security-features/mfa/)** | HMAC-based One-Time Password | 基于计数的一次性密码 |
| **[OTP](/docs/core-capabilities/multi-factor-authentication/)** | One-Time Password | 一次性密码 |
| **[Passkey](/docs/core-capabilities/multi-factor-authentication/)** | | 通行密钥，FIDO2/WebAuthn 的消费者友好名称，私钥可在用户设备间端到端加密同步（iCloud Keychain / Google Password Manager 等） |
| **[AMR](/docs/protocols/openid-connect/)** | Authentication Methods Reference | 认证方法引用（OIDC Claim） |
| **[ACR](/docs/protocols/openid-connect/)** | Authentication Context Class Reference | 认证强度级别引用（OIDC Claim） |
| **[Step-Up](/docs/advanced-topics/rfc9470-step-up/)** | Step Up Authentication | 当前访问令牌对应的认证事件不够强或不够新时，资源服务器要求客户端取得满足要求的新令牌。RFC 9470 用 `insufficient_user_authentication` 挑战表达这件事；不是重新登录按钮，也不选 MFA 方法 |
| **[RFC 9470](/docs/advanced-topics/rfc9470-step-up/)** | OAuth 2.0 Step Up Authentication Challenge Protocol | 资源服务器用 Bearer 挑战返回 `insufficient_user_authentication`，并用 `acr_values`、`max_age` 说明所需认证上下文和认证事件新鲜度 |
| **[RBAC](/docs/advanced-topics/authorization-models/)** | Role-Based Access Control | 基于角色的访问控制 |
| **[ABAC](/docs/advanced-topics/authorization-models/)** | Attribute-Based Access Control | 基于属性的访问控制 |
| **[PBAC](/docs/advanced-topics/authorization-models/)** | Policy-Based Access Control | 基于策略的访问控制 |
| **[ReBAC](/docs/advanced-topics/authorization-models/)** | Relationship-Based Access Control | 基于关系的访问控制 |
| **[DAC](/docs/advanced-topics/authorization-models/)** | Discretionary Access Control | 自主访问控制 |
| **[MAC](/docs/advanced-topics/authorization-models/)** | Mandatory Access Control | 强制访问控制 |
| **[SoD](/docs/fundamentals/iam-fundamentals/)** | Separation of Duties | 职责分离 |
| **[PoLP](/docs/solution-blogs/iam-least-privilege-guide/)** | Principle of Least Privilege | 最小权限原则 |
| **[JIT](/docs/solution-blogs/iam-least-privilege-guide/)** | Just-In-Time Access | 即时访问（临时提权） |

## 身份架构

| 术语 | 全称 | 说明 |
|-----|------|------|
| **[IAM](/docs/fundamentals/what-is-iam/)** | Identity and Access Management | 身份与访问管理。管谁能访问什么；自建还是托管，不改变这套能力本身 |
| **[IDaaS](/docs/fundamentals/what-is-idaas/)** | Identity as a Service | 第三方托管并负责运维的 IAM。自己部署并值守的身份软件是自建 IAM，不因为对外提供登录就变成 IDaaS |
| **[身份生命周期](/docs/fundamentals/identity-lifecycle/)** | Identity Lifecycle | 身份从创建、变更、暂停到注销的阶段；不是 SCIM 报文，也不是产品配置 |
| **[用户供应](/docs/fundamentals/identity-lifecycle/)** | Provisioning | 把账号建到目标系统并随后变更、停用。阶段见身份生命周期；协议见 [SCIM](/docs/protocols/scim-protocol/)；配置见 [SCIM 实战](/docs/solution-blogs/iam-scim-provisioning-guide/) |
| **[JIT Provisioning](/docs/fundamentals/identity-lifecycle/)** | Just-In-Time Provisioning | 用户首次登录时才在依赖方创建本地账户；和 [最小权限](/docs/solution-blogs/iam-least-privilege-guide/) 里的 JIT 临时提权不是同一件事 |
| **[IdP](/docs/protocols/saml2/)** | Identity Provider | 身份提供方 |
| **[SP](/docs/protocols/saml2/)** | Service Provider | 服务提供方（依赖 IdP 的应用） |
| **[RP](/docs/protocols/openid-connect/)** | Relying Party | OIDC 中的依赖方（同 SP） |
| **[OP](/docs/protocols/openid-connect/)** | OpenID Provider | OIDC 的身份提供方 |
| **[CIAM](/docs/advanced-topics/iam-vs-ciam-workforce/)** | Customer Identity and Access Management | 客户身份管理 |
| **[IGA](/docs/core-capabilities/identity-governance/)** | Identity Governance and Administration | 身份治理与管理。审查现有账号和权限是否仍该保留，并留下谁批准过；不是 IAM、SSO 或 SCIM 的别名，生命周期阶段也不是这次审查本身 |
| **[PAM](/docs/core-capabilities/privileged-access/)** | Privileged Access Management | 特权访问管理。控制特权账号和特权会话：谁能获得提升后的访问、能用多久、走哪条路径、留下什么记录。最小权限是规则，零信任是架构；PAM 不是二者的别名 |
| **[机器身份](/docs/core-capabilities/machine-identity/)** | Machine Identity | 服务、工作负载或非人客户端证明自己是谁。不是人的登录，也不是密钥管理本身 |
| **[工作负载身份](/docs/core-capabilities/machine-identity/)** | Workload Identity | 机器身份里针对运行中进程的那一类。SPIFFE 是其中一种协议，不是这个能力的全部 |
| **[设备身份](/docs/core-capabilities/device-trust/)** | Device Identity | 这台设备是谁，以及它是否出现在清单里。设备证书可以标识设备，本身不单独授予访问。不是人的登录，也不是工作负载身份 |
| **[密钥](/docs/core-capabilities/keys-and-certificates/)** | Cryptographic Key | 签名密钥证明令牌或断言来自签发方；加密密钥保护数据或令牌。加密不是认证，密钥库也不是这项能力本身 |
| **[证书](/docs/core-capabilities/keys-and-certificates/)** | Certificate | 把公钥绑到主体的数据结构。TLS 证书认证服务器，mTLS 还可认证客户端。证书不是用户会话 |
| **AM** | Access Management | 访问管理 |
| **DAG** | Directed Acyclic Graph | 有向无环图（认证流结构） |

## 令牌与会话

| 术语 | 全称 | 说明 |
|-----|------|------|
| **[Access Token](/docs/protocols/oauth2-deep-dive/)** | | 访问令牌，用于访问受保护资源 |
| **[Refresh Token](/docs/protocols/oauth2-deep-dive/)** | | 刷新令牌，用于获取新的 Access Token |
| **[ID Token](/docs/protocols/openid-connect/)** | | OIDC 身份令牌（JWT 格式） |
| **[TGT](/docs/implementation/cas-apereo/)** | Ticket Granting Ticket | CAS/Kerberos 的票据授予票据 |
| **[ST](/docs/implementation/cas-apereo/)** | Service Ticket | CAS 的服务票据 |
| **[Session](/docs/advanced-topics/iam-session-management/)** | | 会话，服务器端维护的用户登录状态 |

## 软件与产品

| 术语 | 说明 |
|-----|------|
| **[Keycloak](/docs/fundamentals/what-is-keycloak/)** | 可自建的开源 IAM 服务器。应用把登录交给它，由它认证用户并签发令牌。自己部署并值守时是自建 IAM，不是 IDaaS |
| **[CAS](/docs/implementation/cas-apereo/)** | Apereo CAS，教育领域广泛使用的 SSO 服务器 |
| **[Dex](/docs/implementation/dex-identity/)** | 最初由 CoreOS 开发、现由 dexidp 社区维护的轻量级 OIDC 身份代理 |
| **[OpenLDAP](/docs/implementation/openldap-deep-dive/)** | 开源 LDAP 实现。slapd 存目录，本身不是身份服务器。协议见 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/) |
| **[AD](/docs/protocols/ldap-directory-services/)** | Active Directory，微软目录服务 |
| **[AD FS](/docs/solution-blogs/adfs-migration-entra-id/)** | Active Directory Federation Services，Windows Server 的联邦身份服务角色；新部署已被建议改为 Microsoft Entra ID。迁移路径见 [AD FS 迁移 Microsoft Entra ID](/docs/solution-blogs/adfs-migration-entra-id/) |
| **Okta** | 完全闭源的商业身份服务。选型边界见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) |
| **Auth0** | 完全闭源的商业身份服务。选型边界见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) |
| **Azure AD** | 微软云身份服务的旧称，现名 Microsoft Entra ID。完全闭源商业产品，选型边界见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) |
| **Microsoft Entra ID** | 完全闭源的商业身份服务。选型边界见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) |
| **[OPA](/docs/implementation/opa-deep-dive/)** | Open Policy Agent，CNCF 毕业项目，通用策略引擎。不负责登录 |
| **[OpenFGA](/docs/implementation/openfga-deep-dive/)** | 开源关系授权引擎（Apache 2.0），CNCF Incubating。不负责登录 |
| **[SpiceDB](/docs/implementation/spicedb-deep-dive/)** | 受 Zanzibar 启发的开源权限数据库（Apache 2.0）。不负责登录 |
| **[Cedar](/docs/implementation/cedar-deep-dive/)** | 开源授权策略语言和评估规范（Apache 2.0）。不是身份服务器 |
| **[Casbin](/docs/implementation/casbin-deep-dive/)** | 开源访问控制库（Apache 2.0）。嵌进应用做授权，不是身份服务器 |
| **[MaxKey](/docs/implementation/maxkey-deep-dive/)** | Dromara 社区的开源 IAM（Apache 2.0）。自己存用户并签发令牌 |
| **[WSO2 Identity Server](/docs/implementation/wso2-identity-server-deep-dive/)** | 可自建的开源 IAM（Apache 2.0）。自己存用户并签发令牌 |
| **[Shibboleth IdP](/docs/implementation/shibboleth-idp-deep-dive/)** | 开源 SAML 身份提供方（Apache 2.0），面向联邦 |
| **[FreeIPA](/docs/implementation/freeipa-deep-dive/)** | Linux 域身份系统（GPL-3.0）。目录、Kerberos 和证书 |
| **[LLDAP](/docs/implementation/lldap-deep-dive/)** | 轻量 LDAP 认证服务器（GPL-3.0）。不是完整目录 |
| **[SPIRE](/docs/implementation/spire-deep-dive/)** | SPIFFE 的一种运行时（Apache 2.0）。给已证明的工作负载签发 SVID |
| **[Teleport](/docs/implementation/teleport-deep-dive/)** | 基于身份的基础设施访问平台。Community 仓库许可证是 AGPL-3.0。不是通用 IdP |
| **[Vault](/docs/implementation/vault-deep-dive/)** | HashiCorp Vault，管机器密钥。当前仓库许可证是 BSL 1.1 |
| **[step-ca](/docs/implementation/step-ca-deep-dive/)** | Smallstep 在线 CA（Apache 2.0）。签发 X.509 和 SSH 证书，不是给人登录的 IdP |
| **[Zitadel](/docs/implementation/zitadel-deep-dive/)** | Go 语言事件驱动开源 IAM（AGPL-3.0），事件溯源 + CQRS 架构，原生多租户，支持 OIDC/OAuth2/SAML/Passkey。详见 [Zitadel 用组织隔离租户，本身不是反代网关](/docs/implementation/zitadel-deep-dive/) |
| **[Logto](/docs/implementation/logto-deep-dive/)** | TypeScript 编写的现代开源 CIAM（MPL-2.0），面向 SaaS 和 AI 应用，原生多租户 Organization，支持 OIDC/OAuth 2.1/SAML，30+ SDK，MCP AI Agent 集成。详见 [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/) |
| **[SuperTokens](/docs/implementation/supertokens-deep-dive/)** | 开源用户认证方案。把登录和会话做进应用，不是完整 IdP。详见 [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/) |
| **[Authentik](/docs/implementation/authentik-deep-dive/)** | Python/Django 开源身份提供方与 SSO 平台。开源核心以 MIT 发布，企业目录另有许可。认证行为用 Flow 编排，Outpost 把认证延伸到目标网络。 |
| **[Casdoor](/docs/implementation/casdoor-deep-dive/)** | Casbin 社区的开源 IAM（Apache 2.0），Go 后端 + React 前端，内置 Casbin 授权，支持 OAuth、OIDC、SAML。 |
| **[Ory](/docs/implementation/ory-deep-dive/)** | Go 编写的云原生身份组件栈。Hydra 做 OAuth 2.1 / OIDC，Kratos 做用户认证与身份管理，Keto 做权限，Oathkeeper 做身份感知反向代理。各组件以 Apache 2.0 发布。Hydra、Kratos、Keto、Oathkeeper 没有单独专页，见本栈页。 |
| **[Pomerium](/docs/implementation/pomerium-deep-dive/)** | 身份感知代理（IAP），把认证与授权做进反向代理。源码以 Apache 2.0 发布；官方二进制和镜像从 v0.34 起使用 Pomerium Community Edition License。 |
| **[oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)** | 反向代理前的 OAuth2 / OIDC 登录门（MIT）。不存储用户、不管理密码、不签发令牌。 |
| **[Authelia](/docs/implementation/authelia-deep-dive/)** | 反向代理旁边的认证服务器（Apache 2.0）。给入口补登录和二次验证；用户在文件或 LDAP 后端。OIDC 提供方目前仍是 open beta。 |
| **[Hanko](/docs/implementation/hanko-deep-dive/)** | Go 编写的开源认证与用户管理方案（AGPL-3.0），以 Passkey 为先；不是完整企业 IAM。 |
| **[OpenBao](/docs/implementation/openbao-deep-dive/)** | HashiCorp Vault 的开源社区分支（MPL-2.0），身份驱动的密钥管理与加密引擎，管机器身份和密钥，不做人的登录。 |
| **[Istio](/docs/implementation/istio-deep-dive/)** | 开源服务网格（Apache 2.0）。可终止服务间 mTLS 并执行授权策略；不是身份提供方。 |

## 安全概念

| 术语 | 说明 |
|-----|------|
| **[零信任](/docs/advanced-topics/zero-trust-identity/)** | "永远不信任，始终验证"的安全架构 |
| **[策略引擎 / PE](/docs/advanced-topics/zero-trust-identity/)** | Policy Engine。NIST SP 800-207 的组件：用企业策略和 CDM、威胁情报等输入跑信任算法，决定授予、拒绝或撤销访问，并记录决定。执行交给 PA。不要写成 XACML 的 PDP |
| **[策略管理器 / PA](/docs/advanced-topics/zero-trust-identity/)** | Policy Administrator。NIST SP 800-207 的组件：按 PE 的决定，指挥 PEP 建立或拆除主体到资源的通信路径，并可签发会话凭证。有的实现把 PE 和 PA 做成同一个服务 |
| **[策略执行点 / PEP](/docs/advanced-topics/zero-trust-identity/)** | Policy Enforcement Point。NIST SP 800-207 的组件：启用、监视并终止主体与企业资源之间的连接。可以是客户端代理、资源前网关，或单一门户。AuthZEN 也把询问 PDP 的调用方叫做 PEP |
| **[ZTNA](/docs/advanced-topics/ztna-vpn-boundary/)** | Zero Trust Network Access。NIST SP 800-215 把零信任架构下的网络通信范式叫做 ZTNA：经客户端或浏览器、策略控制器和网关到达具体资源。微隔离和 SDP 是常见实现手段。它不是零信任架构本身 |
| **[设备信任](/docs/core-capabilities/device-trust/)** | 把设备是否受管、系统版本、补丁和越狱等状态当作访问条件。主体登录成功，所用设备仍要单独核对 |
| **[纵深防御](/docs/fundamentals/iam-fundamentals/)** | 多层安全防御策略 |
| **威胁建模** | 系统性地识别和评估安全威胁 |
| **[CSRF](/docs/protocols/oauth2-attack-surface/)** | Cross-Site Request Forgery，跨站请求伪造 |
| **XSS** | Cross-Site Scripting，跨站脚本攻击 |
| **OWASP** | Open Web Application Security Project |
| **[ZKP](/docs/advanced-topics/future-of-idaas/)** | Zero-Knowledge Proof，零知识证明：不泄露信息本身即可证明某事实的密码学方法 |
| **[GDPR](/docs/core-capabilities/audit-and-compliance/)** | 欧盟通用数据保护条例 |
| **[等保 2.0](/docs/advanced-topics/iam-compliance-dengbao/)** | 中国网络安全等级保护 2.0 |
| **[信创](/docs/advanced-topics/china-landing-constraints/)** | 信息技术应用创新。约束运行栈，不是等保测评本身，也不是工作入口对接 |
| **[中国落地约束](/docs/advanced-topics/china-landing-constraints/)** | 等保、信创、企业微信 / 飞书 / 钉钉要分开核对。过了其中一项，其余两项仍要单独看 |
| **[SOC 2](/docs/core-capabilities/audit-and-compliance/)** | 服务组织控制 2 报告（安全审计标准） |
| **[ISO 27001](/docs/core-capabilities/audit-and-compliance/)** | 信息安全管理体系国际标准 |
