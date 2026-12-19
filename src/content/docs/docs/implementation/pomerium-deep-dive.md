---
title: "Pomerium 把认证授权做进反向代理，本身不是 IdP"
description: "Pomerium 是开源身份感知代理：请求先到它，它向身份提供方确认身份并按策略放行，再把请求转给上游。本页只写它干什么、不干什么，以及和 oauth2-proxy、Keycloak 的边界。"
date: 2026-09-11T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 51
---

Pomerium 是一台身份感知代理（Identity-Aware Proxy，IAP）。官方把它写成按 BeyondCorp 和零信任原则工作的开源身份感知代理。见 [What is Pomerium?](https://www.pomerium.com/docs/)。仓库 README 把它写成身份与上下文感知的反向代理，用来在没有企业 VPN 的情况下访问内部 Web 应用和其他服务。见 [pomerium/pomerium](https://github.com/pomerium/pomerium)。

官方认证文档写明：Pomerium 自己不是身份提供方（Identity Provider，IdP）。它对接你已有的 IdP，只要对方走 OpenID Connect（OIDC）。见 [Authentication and Single Sign-On](https://www.pomerium.com/docs/capabilities/authentication)。

仓库源码以 [Apache License 2.0](https://github.com/pomerium/pomerium/blob/main/LICENSE) 发布。官方发布的二进制、软件包和容器镜像从 v0.34 起改用 [Pomerium Community Edition License](https://github.com/pomerium/pomerium/blob/main/licenses/POMERIUM-COMMUNITY-LICENSE-1.0.txt)。源码许可和官方构建许可不是同一份。见仓库 README、[Upgrading](https://www.pomerium.com/docs/deploy/upgrading) 和 [许可变更说明](https://www.pomerium.com/blog/we-are-changing-how-we-license-pomerium-builds)。许可证允许看源码和自建，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/pomerium/pomerium/releases) 为准。

本书以可自建的 Pomerium Core 为主。官方文档还列出 Pomerium Zero 和 Pomerium Enterprise 两条控制面。本页不展开这两条。

本页讲入口网关干什么、不干什么。零信任架构以及 PE、PA、PEP 的位置见[零信任](/docs/advanced-topics/zero-trust-identity/)。按当前信号决定放行、拦截或加验见[条件访问](/docs/advanced-topics/iam-conditional-access/)。密钥、令牌、会话和攻击面见[安全实践](/docs/advanced-topics/security-best-practices/)。

## 它干什么

请求先到 Pomerium。它向你的 IdP 确认这个人是谁，再按策略决定能不能进、进哪条上游，然后把请求转进去。官方把这条路径收成三步：Authenticate、Authorize、Proxy。见 What is Pomerium?。

架构上，Pomerium 站在用户和需要强认证的服务之间。认证服务用 OAuth 2.0 / OIDC 跟 IdP 走登录，并建立 Pomerium 自己的会话。授权服务按策略判断这次请求能不能过。代理服务负责把流量转到上游。状态由 Databroker 保存。见 [Architecture](https://www.pomerium.com/docs/internals/architecture)。

应用可以不写登录页。上游若要知道当前用户是谁，应验证 Pomerium 签发的 JWT，不要盲信明文请求头。官方写明：IdP 原来的 ID Token 不会转给上游；Pomerium 用自己的签名密钥重新签发一枚 JWT，放在 `X-Pomerium-Jwt-Assertion`。见 [Continuous Identity Verification at the Application Layer](https://www.pomerium.com/docs/capabilities/getting-users-identity)。验签步骤和可复现配置见方案笔记，本页不写。

Pomerium Core 是自管的数据面。配置、IdP 对接、证书、存储和扩缩都由你负责。见 What is Pomerium?。本页不写安装步骤。

## 它不干什么

Pomerium 不是 IdP。它不存企业用户库，不签发给应用当登录源的 OIDC / SAML 令牌，也不替代 Keycloak 这类身份服务器。用户在哪登录、密码和多因素怎么管，仍在你接上的 IdP。

它不是业务系统的授权引擎。策略可以决定这次请求能不能进某条路由；订单能不能改，仍由应用自己判断。上游若要用身份做二次授权，应先验签。网关放行不等于授权，也不等于 Step-Up 已完成，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

oauth2-proxy 通常挂在已有反向代理后面，用 `auth_request` 或 ForwardAuth 回答「有没有登录」。Pomerium 自己就是反向代理和数据面。官方升级说明写明：v0.21 起移除了 forward auth。见 Upgrading。把 Pomerium 配成 Nginx `auth_request` 后端的旧教程，对当前版本不成立。

它不是 VPN 客户端那一套网络接入。官方把它写成无客户端的访问层：信任绑在身份和策略上，不绑在先进入内网。见 What is Pomerium?。用这类入口替换 VPN，改的是接入路径，见 [ZTNA 换的是接入路径，不是零信任本身](/docs/advanced-topics/ztna-vpn-boundary/)。已经会讲 OIDC 的应用，不必为了登录再套一层代理。

自建时，证书、DNS、存储、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/) 比，两者都站在应用前面做入口认证，也都要另接 IdP。oauth2-proxy 以 [MIT](https://github.com/oauth2-proxy/oauth2-proxy/blob/master/LICENSE) 发布，职责是登录门：没会话就把浏览器送去 IdP，有会话再放行，并把用户信息用请求头传给后端。Pomerium 自己做反向代理，按路由评估策略，并可以给上游签发可验签的 JWT。已经有 Nginx 或 Traefik、只需要「登录后才能访问」时，先看 oauth2-proxy。需要代理自己做数据面、按路由写策略、并让上游验签身份时，再评估 Pomerium。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是可自建的完整 IAM：自有用户库、管理面、登录页，应用走 OIDC、OAuth 2.0 或 SAML。Pomerium 不存这些用户，登录要交给 Keycloak 或其他 IdP。已经有 Keycloak、应用全部能走标准 OIDC / SAML 时，不必为了换登录页再引入 Pomerium。应用没有登录页、只能在 HTTP 入口拦请求时，Keycloak 仍是 IdP，Pomerium 才是那道门。

和 [Authentik](/docs/implementation/authentik-deep-dive/)、[Casdoor](/docs/implementation/casdoor-deep-dive/)、[Zitadel](/docs/implementation/zitadel-deep-dive/)、[Logto](/docs/implementation/logto-deep-dive/) 比，这些都是完整 IdP。Pomerium 接它们，不替代它们。Authentik 的 Proxy Outpost 可以替不会走协议的应用挡一道登录，这时它和网关做的是同一类入口事，但用户库仍在 Authentik。

和 [Dex](/docs/implementation/dex-identity/) 比，Dex 把上游身份转成 OIDC 令牌。Pomerium 验证的是 IdP 或 Dex 给出的身份，自己不当 issuer 给下游应用做登录源。

和 [Ory](/docs/implementation/ory-deep-dive/) 比，Oathkeeper 也是入口代理。它是 Ory 栈里的组件。Pomerium 是单独的身份感知代理，不附带 Hydra、Kratos、Keto。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

已经有 IdP，内部 HTTP 应用没有登录页，并且希望由反向代理统一做认证和按路由授权时，再评估 Pomerium。上游若要拿身份写审计或做二次判断，应同时准备验签，不要只信明文头。

只需要「登录后才能访问」、并且已经有反向代理可挂 ForwardAuth 或 `auth_request` 时，先看 oauth2-proxy。需要一台带用户库和管理面的 IdP 时，先看 Keycloak。应用已经会讲 OIDC 或 SAML 时，先让应用直接对接 IdP。团队不接受自建值班时，自建 Core 不是默认答案。官方构建的许可和源码许可要分开核对，不要把 Apache 2.0 直接当成官方镜像的使用条件。

## 本页停在哪

本页停在入口网关干什么、不干什么，以及和 oauth2-proxy、Keycloak、完整 IdP 的边界。零信任架构见[零信任](/docs/advanced-topics/zero-trust-identity/)，按信号加验见[条件访问](/docs/advanced-topics/iam-conditional-access/)，密钥和会话防护见[安全实践](/docs/advanced-topics/security-best-practices/)。安装和接口以官方文档为准，见 [What is Pomerium?](https://www.pomerium.com/docs/)。可复现的 Keycloak 对接、路由策略和上游验签见 [Pomerium Core 代理认证实战：Keycloak + JWT 验签保护内部应用](/docs/solution-blogs/pomerium-core-keycloak-proxy-auth/)。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。oauth2-proxy 的定位见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。下一页读 [Ory 按组件拼认证与授权，不是开箱即用 IAM](/docs/implementation/ory-deep-dive/)。
