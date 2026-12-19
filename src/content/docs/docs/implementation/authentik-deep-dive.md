---
title: "Authentik 用 Flow 编排认证，本身不是反代网关"
description: "Authentik 是可自建的开源身份提供方，用 Flow 编排登录，用 Outpost 接 LDAP、RADIUS 和代理认证。本页只写它干什么、不干什么，以及和 Keycloak、oauth2-proxy、Pomerium 的边界。"
date: 2026-07-08T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 48
---

Authentik 是一台可以自己部署的身份提供方（Identity Provider，IdP）和单点登录（SSO）平台。官方文档把它写成：存储或导入用户，把用户登录到应用；也可以把用户供应到别的系统，或在不会走单点登录的应用前面放一道登录。见 [Welcome to authentik](https://docs.goauthentik.io/) 和 [Key concepts](https://docs.goauthentik.io/docs/core/concepts/)。

开源核心以 [MIT](https://github.com/goauthentik/authentik/blob/main/LICENSE) 发布。`authentik/enterprise/` 目录另有企业许可，生产使用要有对应座位的订阅，见 [Enterprise LICENSE](https://github.com/goauthentik/authentik/blob/main/authentik/enterprise/LICENSE)。官方把产品分成两套：开源项目，以及带支持中心和额外能力的 Enterprise。见上文欢迎页。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/goauthentik/authentik/releases) 为准。

## 它干什么

应用把浏览器送到 Authentik。用户在它那里登录。认证成功后，应用收到身份，再自己决定这个人能看哪些业务数据。这套基本动作见官方 [Key concepts](https://docs.goauthentik.io/docs/core/concepts/) 里 Grafana 登录的例子。

登录、注册、授权、恢复账号这些过程，在 Authentik 里都是 Flow：一串 Stage，每一步做一次核对或判断。Policy 是可复用的检查，绑到 Flow、Stage 或应用上，决定某一步跑不跑、某个人能不能进这个应用。见 [Flows](https://docs.goauthentik.io/docs/add-secure-apps/flows-stages/flow/) 和 [Policies](https://docs.goauthentik.io/docs/customize/policies/)。不同应用可以绑不同的认证流，不用为此改应用代码。

应用怎么跟 Authentik 说话，由 Provider 决定。OAuth 2.0 / OpenID Connect、SAML、WS-Federation 让应用把用户送过来登录。LDAP、RADIUS、Proxy、远程访问由 Outpost 跑。SCIM 等 Provider 把用户和组供应到下游。见 [Providers](https://docs.goauthentik.io/docs/add-secure-apps/providers/)。这些是它作为 IdP 的边界，不是功能清单。

用户可以是 Authentik 本地账号，也可以从 Source 进来：LDAP / Active Directory、外部 IdP，或别的系统通过 SCIM 推过来。Source 把用户带进 Authentik；Provider 把 Authentik 接到应用。两个方向不要混。见 [Sources and providers](https://docs.goauthentik.io/docs/core/concepts/#sources-and-providers)。

一套部署必须有 server、worker 和 PostgreSQL。外部 Outpost 可选。见 [Architecture](https://docs.goauthentik.io/docs/core/architecture/)。本页不写安装步骤。

## 它不干什么

Authentik 不是业务系统的授权引擎。令牌或请求头里可以带组和属性，最终「这个人能不能改这张订单」仍由应用或网关执行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 Authentik 签发身份是三件事。

它不替代企业目录。已有 AD / LDAP 时，常见做法是让目录继续管账号，用 LDAP Source 把用户导进来。要让只会讲 LDAP 的应用来查 Authentik 里的用户，走的是 LDAP Provider，不是 Source。见 [LDAP Provider](https://docs.goauthentik.io/docs/add-secure-apps/providers/ldap/) 和 [Sources](https://docs.goauthentik.io/docs/users-sources/sources/)。

它不是独立的反代网关。Proxy Provider 可以让 Outpost 代理流量，也可以让你已有的反向代理只来问「这个请求登录了没有」。见 [Proxy provider](https://docs.goauthentik.io/docs/add-secure-apps/providers/proxy/)。这是 IdP 上的一种 Provider，不是另一台只做入口认证的网关。应用已经会讲 OIDC 或 SAML 时，不必为了登录再套一层代理。

它也不是托管服务。PostgreSQL、反向代理、证书、升级和备份都在你这边。官方把 Docker Compose 写成测试和小规模生产的起步方式，见 [Docker Compose installation](https://docs.goauthentik.io/docs/install-config/install/docker-compose/)。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整 IAM：自有用户库、管理面、OIDC 与 SAML 下游。差别在认证流怎么改，以及谁把 LDAP、RADIUS、代理认证当成一等公民。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。Authentik 用 Flow 和 Stage 编排登录，用 Outpost 把 LDAP、RADIUS、Proxy、远程访问这些 Provider 跑在目标网络里。见 [Outposts](https://docs.goauthentik.io/docs/add-secure-apps/outposts/)。Keycloak 以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布；Authentik 开源核心是 MIT，企业目录另算。已经有 Keycloak 运维经验、应用全部能走标准 OIDC / SAML 时，不必为了换一种认证流编排方式再引入 Authentik。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。oauth2-proxy 不存用户、不管密码、不签发令牌，只把没登录的请求送去 IdP。Pomerium 把认证和授权做进反向代理，IdP 另外部署。Authentik 是那台 IdP。它的 Proxy Outpost 可以替不会走协议的应用挡一道登录，这时它和网关做的是同一类入口事，但用户库、Flow 和令牌仍在 Authentik 核心。已经有 Keycloak 或 Authentik 当 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关，不要把 Authentik 本身当成反代。

和 [Dex](/docs/implementation/dex-identity/) 比，Dex 是 OIDC 身份代理：把上游身份转成下游可用的令牌，不接管用户库。Authentik 是完整 IdP。只需要把某个上游目录转成 OIDC、不想运维完整 IAM 时，先看 Dex。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。

## 何时用

需要自建身份服务器、应用能走 OIDC / SAML，并且登录流要按应用拆成不同的 Stage 组合时，再评估 Authentik。还有只会讲 LDAP 或 RADIUS 的应用，或者有不会走单点登录、只能在入口拦请求的内部站点时，也可以评估。这些由 Outpost 承担，核心仍是 IdP。

应用全部能走标准 OIDC / SAML、团队已经在运维 Keycloak，并且不需要 Flow 这套编排时，先看 Keycloak。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班时，自建不是默认答案。

`authentik/enterprise/` 里的能力不在 MIT 核心里。选型时先核对你要的是开源核心还是 Enterprise，不要把两套许可当成同一件事。

## 本页停在哪

本页只回答 Authentik 干什么、不干什么，以及和 Keycloak、oauth2-proxy、Pomerium、Dex 的边界。安装、Flow 配置和 Outpost 部署以官方文档为准，见 [Installation and Configuration](https://docs.goauthentik.io/docs/install-config/)。可复现的 OIDC 配置、验证和失败路径见 [Authentik 签发 OIDC 身份后，应用仍要核对回调与声明](/docs/solution-blogs/authentik-oidc-login/)。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [Zitadel 用组织隔离租户，本身不是反代网关](/docs/implementation/zitadel-deep-dive/)。
