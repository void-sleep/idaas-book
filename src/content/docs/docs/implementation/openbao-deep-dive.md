---
title: "OpenBao 管机器密钥，不是给人登录的身份提供方"
description: "OpenBao 是开源密钥与加密管理系统，集中存放并按身份发放机器凭证。本页只写它干什么、不干什么，以及和 Keycloak 的边界；它不是给人登录的身份提供方。"
date: 2026-07-11T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 54
---

OpenBao 是一套身份驱动的密钥与加密管理系统。官方文档把它写成：用认证和授权把住对密钥、密码、证书和加密能力的访问，并留下审计。见 [What is OpenBao?](https://openbao.org/docs/what-is-openbao/)。仓库 README 把它写成管理、存储和分发敏感数据的软件，包括 secrets、证书和密钥。见 [openbao/openbao](https://github.com/openbao/openbao)。本书把它放在密钥引擎一侧，不是给人登录的身份提供方（Identity Provider，IdP）。

仓库根目录 [LICENSE](https://github.com/openbao/openbao/blob/main/LICENSE) 是 Mozilla Public License, version 2.0。官方首页的使命写明：社区以 OSI 批准的开源许可提供这套软件，并按开放治理运行。见 [OpenBao](https://openbao.org/)。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/openbao/openbao/releases) 为准。

## 它干什么

你要管的是数据库密码、API Key、TLS 证书、加密密钥这类机器凭证。OpenBao 把它们收到一处：客户端先认证，再按路径策略取密钥或调加密能力。官方把这条路径收成四步：Authenticate、Validate、Authorize、Access。见 What is OpenBao?。

密钥引擎挂在路径上，负责存、生成或加密数据。KV 引擎存任意键值密钥。见 [KV secrets engine](https://openbao.org/docs/secrets/kv/)。数据库引擎按角色动态生成数据库凭证，服务不再把密码写死在配置里。见 [Databases](https://openbao.org/docs/secrets/databases/)。PKI 引擎按需签发 X.509 证书。见 [PKI secrets engine](https://openbao.org/docs/secrets/pki/)。Transit 引擎做加密即服务，不存你送进去的数据。见 [Transit secrets engine](https://openbao.org/docs/secrets/transit/)。本页不写引擎清单，也不写挂载步骤。

认证方法回答「谁在取密钥」。机器侧常用 AppRole；Kubernetes Pod 可以用 Service Account Token 登录。见 [Auth methods](https://openbao.org/docs/auth/) 和 [Kubernetes auth method](https://openbao.org/docs/auth/kubernetes/)。JWT/OIDC 认证方法接受外部身份提供方签发的 JWT 或 OIDC 登录。见 [JWT/OIDC auth method](https://openbao.org/docs/auth/jwt/)。这是它作为密钥系统的认证面，不是它对外当 IdP。

动态生成的密钥带租约。租约到期后自动吊销；客户端可以续租。官方首页和 What is OpenBao? 都把租约、续租和吊销写成核心能力。这是它和「配置文件里放一串静态密码」的分界。

启动后默认处于封印状态。解封之前，几乎不能认证，也不能读密钥。见 [Seal/Unseal](https://openbao.org/docs/concepts/seal/)。生产环境要把解封和高可用一起值班。本页不写解封步骤。

## 它不干什么

OpenBao 不是给人登录的 IdP。它不管员工、客户或合作伙伴的账号密码，不对外签发给应用当登录源的 OIDC / SAML 令牌，也不做单点登录。人在哪登录、密码和多因素怎么管，仍在 Keycloak 这类身份服务器。见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

JWT/OIDC 认证方法可以接受外部 IdP 的登录结果，让人或工作负载进入 OpenBao 取密钥。见 JWT/OIDC auth method。这是 OpenBao 当依赖方（RP）核对上游身份，不是它变成那台 IdP。

它不是业务系统的授权引擎。路径策略只决定这枚 OpenBao Token 能访问哪些密钥路径。订单能不能改，仍由应用自己判断。业务授权模型见 [RBAC/ABAC/ReBAC](/docs/advanced-topics/authorization-models/)。

它也不替代 Kubernetes Secret。K8s Secret 是集群里的静态对象；OpenBao 可以按身份发放、租约到期后吊销。已经有 K8s Secret，不等于已经有动态凭证和审计。

它不是入口登录门。应用自己不会走登录、只能在 HTTP 入口拦请求时，要另外放网关。OpenBao 仍是密钥层。

自建时，存储、解封、TLS、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。安装入口见 [Installing OpenBao](https://openbao.org/docs/install/)。本页不写安装步骤。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都能自建，也都认证调用方。差别在职责。Keycloak 是完整身份服务器：应用把浏览器送到它那里登录，它签发令牌或断言；配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。OpenBao 管的是服务能不能拿到数据库密码、证书或加密密钥。Keycloak 管人能不能登录这个应用。应用全部能走标准 OIDC / SAML、还要把目录当用户联邦时，先看 Keycloak。应用要动态取数据库凭证或管内部证书时，才评估 OpenBao。OpenBao 不是 Keycloak 的替代品。

和 HashiCorp Vault 的分界先看许可证和分叉，不看功能导览。官方首页 FAQ 问分叉进度，以及计划从哪一版 HashiCorp Vault 分出，并问现有 MPL 2.0 代码会不会改许可。见 [OpenBao](https://openbao.org/)。OpenBao 仓库 LICENSE 仍是 MPL-2.0。Vault 仓库当前 [LICENSE](https://github.com/hashicorp/vault/blob/main/LICENSE) 是 Business Source License，Licensed Work 写的是 Vault Version 1.15.0 or later。Vault 专页本书还没写；许可证变化和产品边界留给那一页，本页不展开 Vault。

和 [Hanko](/docs/implementation/hanko-deep-dive/)、[SuperTokens](/docs/implementation/supertokens-deep-dive/) 比，后两者把登录和会话做进应用。OpenBao 不做应用登录。你在写一个应用、只需要注册登录和会话时，先看应用认证库。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证，自己不是 IdP。OpenBao 不替代这道门。已经有 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

你要集中管机器密钥、证书或动态凭证，并且能值班存储、解封和升级时，再评估 OpenBao。服务不该把数据库密码写死在配置里，或者内部服务需要短有效期证书时，它才进候选。

只需要人登录系统时，先看 Keycloak。你在写一个应用、只需要注册登录和会话时，先看 SuperTokens 或 Hanko。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。只需要把上游身份转成 OIDC 时，先看 Dex。团队不接受自建值班时，自建 OpenBao 不是默认答案。

自建前先核对许可证：仓库 LICENSE 是 MPL-2.0。若你现在跑的是 Vault，先对照当前 Vault LICENSE，不要把两份许可当成同一份。人的登录仍交给 IdP；OpenBao 若接 JWT/OIDC，按 RP 来接，不要按 IdP 来接。

## 本页停在哪

本页只回答 OpenBao 干什么、不干什么，以及和 Keycloak 的边界。安装、引擎和认证方法以官方文档为准，见 [What is OpenBao?](https://openbao.org/docs/what-is-openbao/) 和 [OpenBao documentation](https://openbao.org/docs/)。本书还没有 OpenBao 的可复现方案页。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。密钥引擎在选型里的位置见[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。机器身份与 mTLS 的上下文见 [零信任身份架构](/docs/advanced-topics/zero-trust-identity/)。架构分层见 [IAM 架构设计指南](/docs/advanced-topics/iam-architecture-design/)。下一页读 [Istio 终止网格 mTLS 并做授权，本身不是 IdP](/docs/implementation/istio-deep-dive/)。
