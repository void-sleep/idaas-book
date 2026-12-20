---
title: "Authelia 给反向代理补登录和二次验证"
description: "Authelia 是给反向代理用的登录与二次验证服务器。它干什么、不干什么，以及和 oauth2-proxy、Pomerium、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 56
---

Authelia 是反向代理旁边的认证服务器。官方把它写成给应用和用户做双因素认证（two-factor authentication，2FA）与单点登录（single sign-on，SSO）的服务器，并写成反向代理的认证扩展。见 [Prologue](https://www.authelia.com/overview/prologue/introduction/)。仓库 README 把它写成开源认证与授权服务器：经门户给应用做 2FA 和 SSO，并作为反向代理的伴侣，按请求允许、拒绝或重定向。见 [authelia/authelia](https://github.com/authelia/authelia)。

默认用法是挂在已有反向代理后面。代理先问 Authelia 这次请求能不能过；没有有效会话时，浏览器被送到 Authelia 门户。见 [Get started](https://www.authelia.com/integration/prologue/get-started/)。本书把它放在认证网关一侧：它自己核对登录和二次验证，再让入口代理放行。

仓库以 [Apache License 2.0](https://github.com/authelia/authelia/blob/v4.39.28/LICENSE) 发布。README 也写明许可证是 Apache 2.0。见仓库 README。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/authelia/authelia/releases) 为准；写作时最新发布是 v4.39.28。

## 它干什么

浏览器访问受保护的 HTTP 应用时，请求先到你已有的反向代理。代理用 Nginx `auth_request`、Traefik ForwardAuth 这类接口，把这次请求的元数据和会话 Cookie 交给 Authelia。没有有效会话，Authelia 让浏览器去门户登录；登录成功后，代理才把请求转给应用。见 Get started。官方列出的代理包括 nginx、Traefik、Caddy、Skipper、Envoy、HAProxy。见仓库 README。

第一因素有两条后端：LDAP，用户在 OpenLDAP、FreeIPA、Microsoft Active Directory 这类目录里；或者 YAML 文件，里面存哈希后的口令。见 [First Factor](https://www.authelia.com/configuration/first-factor/introduction/)。Authelia 没有内部注册。配置项 `registration.custom_url` 只在登录页放出一个外链；账号仍须先存在认证后端里，用户才能登录。见同一页。

第二因素可以是支持 FIDO2 / WebAuthn 的安全密钥、TOTP，或 Duo 推送。README 也写了用 WebAuthn 做无密码登录。见仓库 README。访问控制按域名、用户、组、URI、方法和网络写规则；每条规则可以要求 `one_factor` 或 `two_factor`。见 [Access Control](https://www.authelia.com/configuration/security/access-control/) 和仓库 README。这是入口放行条件，不是业务系统里的授权引擎。

起步条件写明：Authelia 必须走 `https`，测试环境也不例外。用转发认证保护的应用，通信也必须走 `https` 或 `wss`。见 Get started。配置是静态文件，没有网页管理台。见同一页。会话存储测试和轻量部署可用 SQLite；生产文档推荐 PostgreSQL，高可用还要远程数据库和 Redis。见 Get started 和仓库 README。

Authelia 也可以当 OpenID Connect（OIDC）1.0 提供方。官方把这条标成 open beta。见 [OpenID Connect 1.0](https://www.authelia.com/integration/openid-connect/introduction/)。README 写明它已通过 Basic OP、Implicit OP、Hybrid OP、Form Post OP、Config OP 这些 OpenID Certified 配置，同时把这项能力仍写成路线图上的 beta。见仓库 README。应用已经会讲 OIDC 时，先核对自己要的是这条 beta 提供方，还是另外部署一台完整身份服务器。

可复现的 Nginx `auth_request` 配置、Cookie 域和失败路径见 [Authelia 拦住反代请求后，仍要核对 Cookie 域与策略](/docs/solution-blogs/authelia-nginx-forward-auth/)。安装步骤见官方文档。

## 它不干什么

Authelia 不是完整身份与访问管理（IAM）服务器。它没有内部注册，也没有网页管理台。用户从哪来、账号怎么建，仍在文件或 LDAP 后端。Keycloak 这类身份服务器才把用户库、管理面和多协议下游装在一起。见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

它不是 Pomerium 那种身份感知代理。Authelia 挂在已有反向代理后面，由代理做转发认证。Pomerium 自己就是反向代理和数据面。见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。

它不是业务系统的授权引擎。访问控制只决定这次请求能不能进这个域名或这条 URI。订单能不能改，仍由应用自己判断。网关放行不等于授权，也不等于 Step-Up 已完成，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

OIDC 提供方这条路目前仍是 open beta。不要把 Authelia 默认当成给许多应用签发令牌的那台身份提供方（Identity Provider，IdP）。应用已经会讲 OIDC 或 SAML 时，先让应用直接对接完整 IdP。

自建时，证书、Cookie 域、认证后端、存储、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/) 比，两者都挂在已有反向代理后面，用转发认证回答「这次请求能不能过」。oauth2-proxy 把登录交给上游 Provider，自己不存用户、不管密码。Authelia 自己核对文件或 LDAP 里的第一因素，并可以要求第二因素。已经有 Keycloak 或其他 IdP、只需要「登录后才能访问」时，先看 oauth2-proxy。没有单独 IdP、要在反代旁边自己做登录和 2FA 时，再评估 Authelia。

和 [Pomerium](/docs/implementation/pomerium-deep-dive/) 比，两者都能在入口拦未登录请求。Pomerium 自己做反向代理，登录交给外部 OIDC IdP，并可以给上游签发可验签的 JWT。Authelia 不替代反向代理；登录和 2FA 在它自己的门户完成。需要代理自己做数据面、并让上游验签身份时，看 Pomerium。已经有 Nginx 或 Traefik，并且要在反代旁边补登录和二次验证时，看 Authelia。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是可自建的完整 IAM：自有用户库、管理面、登录页，应用走 OIDC、OAuth 2.0 或 SAML。Authelia 的主路径是给反向代理补登录和 2FA。已经有 Keycloak、应用全部能走标准协议时，不必为了换登录页再引入 Authelia。应用没有登录页、只能在 HTTP 入口拦请求，并且你不想再运维一台完整 IdP 时，Authelia 才落在这一层。

和 [Authentik](/docs/implementation/authentik-deep-dive/) 比，Authentik 是完整 IdP，Proxy Outpost 可以替不会走协议的应用挡一道登录，用户库仍在 Authentik。Authelia 的用户在文件或 LDAP 后端，职责收在反代伴侣这一侧。

和 [Ory](/docs/implementation/ory-deep-dive/) 比，Oathkeeper 也是入口代理。它是 Ory 栈里的组件。Authelia 是单独的反代认证服务器，不附带 Hydra、Kratos、Keto。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

## 何时用

已经有反向代理，内部 HTTP 应用没有登录页，并且要在反代旁边自己做登录和二次验证时，再评估 Authelia。用户已经在 OpenLDAP、FreeIPA 或 Active Directory 里时，第一因素可以接到这些目录。

已经有 IdP、只需要「登录后才能访问」时，先看 oauth2-proxy。需要代理自己做数据面、按路由写策略、并让上游验签身份时，看 Pomerium。需要一台带用户库、管理面和多协议下游的完整 IdP 时，先看 Keycloak。应用已经会讲 OIDC 或 SAML 时，先让应用直接对接 IdP；若仍考虑 Authelia 当 OIDC 提供方，先核对官方仍标 open beta。团队不接受自建值班时，自建不是默认答案。
