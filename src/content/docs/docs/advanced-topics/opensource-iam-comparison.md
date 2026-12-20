---
title: "开源身份软件按职责选型，不按功能多少排名"
description: "已经决定自建之后，按职责给开源身份软件分流：完整 IAM、身份代理、网关、应用认证库和密钥引擎。决策表和适用条件，不排名，也不比较商业托管产品。"
date: 2026-07-11T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 60
---

已经决定自建之后，开源身份软件先按职责分流，再在同一职责里比协议、运维和许可证。完整 IAM、身份代理、认证网关、应用认证库、密钥引擎分属不同职责。把它们放进一张功能清单里排名，会把网关和身份服务器比成一回事。

商业托管和开源自建怎么分，见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/)。Okta、Auth0、Microsoft Entra ID 和国内云 IDaaS 是完全闭源商业产品：它们卖托管运行时，登录仍走 OIDC / SAML。本页不展开这些产品，也不用 star 数或年成本当论据。

## 先问你要的是哪一类软件

先问这套软件在架构里扮什么角色，再问具体产品名。

- 应用要把登录交给一台身份服务器，并且需要用户库、管理面和多协议：看完整 IAM。
- 上游已经有目录或外部 IdP，你只想给下游一个统一的 OIDC：看身份代理。
- 应用自己不会走 OIDC / SAML，要在入口拦住未登录请求：看认证网关。网关是策略执行点；身份服务器另算。
- 你在写一个应用，需要注册、登录和会话，不打算对外当 IdP：看应用认证库。
- 你要管的是数据库密码、API Key、证书：看密钥引擎。它不做人的登录。

架构怎么分层，先读 [IAM 架构设计指南 — 从单体到零信任的演进](/docs/advanced-topics/iam-architecture-design/)。协议怎么选，读 [IAM 认证协议选型：OAuth、OIDC、SAML、LDAP、SCIM](/docs/advanced-topics/iam-protocol-selection-guide/)。

## 按职责对照

许可证以各产品专页为准。尚未单开专页的软件，只保留职责。

| 软件 | 职责 | 边界 | 从哪读 |
|------|------|------|----------|
| Keycloak | 完整开源 IAM 服务器 | 自建运行时；不管网关放行 | [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/) |
| Casdoor | 完整开源 IAM | 自建用户库和管理面 | [Casdoor 自己存用户并签发令牌，不是认证代理](/docs/implementation/casdoor-deep-dive/) |
| Authentik | 完整开源 IAM，认证流可视化编排 | 自建 IAM，不是反代网关本身 | [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/) |
| Zitadel | 完整开源 IAM，多租户是一等公民 | 许可证 AGPL-3.0 | [Zitadel 用组织隔离租户，本身不是反代网关](/docs/implementation/zitadel-deep-dive/) |
| Logto | 面向客户身份的开源 CIAM | 客户身份，不是企业目录 IAM | [Logto 面向 SaaS 客户身份，不是企业目录 IAM](/docs/implementation/logto-deep-dive/) |
| MaxKey | 完整开源 IAM | 自建用户库和管理面 | [MaxKey 自己存用户并签发令牌，是完整 IAM](/docs/implementation/maxkey-deep-dive/) |
| WSO2 Identity Server | 完整开源 IAM | Java 运行时；托管云另算 | [WSO2 Identity Server 自己存用户并签发令牌](/docs/implementation/wso2-identity-server-deep-dive/) |
| Ory | 按组件拼的身份与授权栈 | 多组件协同，无单进程管理台 | [Ory 按组件拼认证与授权，不是开箱即用 IAM](/docs/implementation/ory-deep-dive/) |
| Apereo CAS | 以 Web SSO 为核心的认证服务器 | 完整认证服务器，配置面大 | [Apereo CAS 提供开源企业级 SSO](/docs/implementation/cas-apereo/) |
| Shibboleth IdP | SAML 身份提供方 | 面向联邦，不是通用 IAM 套件 | [Shibboleth IdP 签发 SAML 断言，面向联邦](/docs/implementation/shibboleth-idp-deep-dive/) |
| Dex | OIDC 身份代理 | 把上游身份转成 OIDC | [Dex 身份代理 — Kubernetes 原生 OIDC 联邦方案](/docs/implementation/dex-identity/) |
| Pomerium | 身份感知代理 / 网关 | 入口代理，IdP 另外部署 | [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) |
| oauth2-proxy | 反向代理前的 OAuth2 / OIDC 登录门 | 登录门，用户目录另算 | [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) |
| Authelia | 反向代理侧的登录与二次验证 | 反代伴侣，不是完整 IAM | [Authelia 给反向代理补登录和二次验证](/docs/implementation/authelia-deep-dive/) |
| SuperTokens | 应用内的认证与会话 | 应用认证库 | [SuperTokens 把登录和会话做进应用，不是完整 IdP](/docs/implementation/supertokens-deep-dive/) |
| Hanko | 以 Passkey 为先的应用认证 | 应用认证，不是完整企业 IAM | [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/) |
| OpenLDAP | LDAP 目录 | 身份源，不是 IdP | [OpenLDAP 用 slapd 存目录，本身不是身份服务器](/docs/implementation/openldap-deep-dive/) |
| FreeIPA | Linux 域身份 | 目录、Kerberos 和证书 | [FreeIPA 给 Linux 域提供目录、Kerberos 和证书](/docs/implementation/freeipa-deep-dive/) |
| LLDAP | 轻量 LDAP 用户库 | 不是完整目录 | [LLDAP 用简化 LDAP 管用户，不是完整目录](/docs/implementation/lldap-deep-dive/) |
| OpenFGA | 关系授权服务 | 不负责登录 | [OpenFGA 按关系回答授权，不负责登录](/docs/implementation/openfga-deep-dive/) |
| SpiceDB | 关系权限数据库 | 不负责登录 | [SpiceDB 用关系库回答权限，不负责登录](/docs/implementation/spicedb-deep-dive/) |
| OPA | 通用策略引擎 | 不负责登录 | [OPA 按策略回答决策，不负责登录](/docs/implementation/opa-deep-dive/) |
| Cedar | 授权策略语言 | 不负责登录 | [Cedar 用策略语言判定授权，不是身份服务器](/docs/implementation/cedar-deep-dive/) |
| Casbin | 应用内授权库 | 不是身份服务器 | [Casbin 把授权规则做进应用，不是身份服务器](/docs/implementation/casbin-deep-dive/) |
| SPIRE | SPIFFE 运行时 | 工作负载身份，不是人的登录 | [SPIRE 给已证明的工作负载签发 SVID](/docs/implementation/spire-deep-dive/) |
| Teleport | 基础设施访问 | 不是通用 IdP | [Teleport 管基础设施访问，本身不是通用 IdP](/docs/implementation/teleport-deep-dive/) |
| OpenBao | 密钥与机器凭证 | 机器身份和密钥，不做人的 SSO | [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/) |
| Vault | 密钥与机器凭证 | 当前许可证是 BSL，不是 OSI 开源 | [Vault 管机器密钥，当前许可证是 BSL](/docs/implementation/vault-deep-dive/) |
| step-ca | 在线证书颁发机构 | 签发证书，不是 IdP | [step-ca 签发短期证书，不是给人登录的 IdP](/docs/implementation/step-ca-deep-dive/) |

Janssen 是开源企业 IAM。本书不给 Janssen 单开专页。完全闭源商业产品不进这张表。

## 同一职责里怎么收窄

职责定了，再看约束。下面按条件收窄候选。

已有 AD / LDAP，要让目录继续管账号、身份服务器做协议桥：在完整 IAM 里评估能做用户联邦的产品。Keycloak 的配置和失败路径见 [Keycloak 把 LDAP 和 AD 当用户联邦源](/docs/solution-blogs/keycloak-ldap-ad-federation/)。只需要把上游目录转成 OIDC、不想运维完整 IAM 时，先看 Dex。

你在做多租户 SaaS，每个租户要独立登录入口和品牌：在完整 IAM / CIAM 里评估把租户当一等公民的产品。隔离模式见 [多租户 IAM 架构设计与方案对比 — 隔离模式、实现与选型](/docs/advanced-topics/multi-tenant-iam/)。

应用全部能走标准 OIDC，你只缺一个联邦入口：不要为此引入完整 IAM。应用不会走协议、只能在 HTTP 入口拦请求：评估网关，并且另外准备一台 IdP。网关放行不等于应用已经授权。

团队只能接受某一语言栈、或者必须避开某一许可证时，把这条写进候选条件。Zitadel 的 AGPL-3.0 对对外提供认证服务的场景有约束，要单独看，不能和 Apache 2.0 的产品当成同一许可。

## 用一个真应用做验证

候选收到两个之后，不要继续加功能列。各自接上你的第一个真应用，走通登录、单点登录、MFA 和登出。验收看回调、会话和登出是否按你的失败路径工作。

生产部署的共性约束见 [Kubernetes 生产部署：以 Keycloak 为例](/docs/implementation/kubernetes-production/)。各产品怎么跑起来，写在各自的专页或实战页。
