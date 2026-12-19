---
title: "oauth2-proxy 在应用前拦登录，本身不是 IdP"
description: "oauth2-proxy 是开源入口登录门：没有会话就把浏览器送到身份提供方，有会话再放行。本页只写它干什么、不干什么，以及和 Pomerium、Keycloak 的边界。"
date: 2026-07-08T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 50
---

oauth2-proxy 是一道站在应用前面的登录门。官方文档把它写成：一台反向代理和静态文件服务器，用 Provider（Google、GitHub 等）做认证，并按邮箱、域名或组校验账号。见 [Welcome](https://oauth2-proxy.github.io/oauth2-proxy/)。仓库 README 把它写成可以单独当反向代理，也可以当成中间件挂进已有的反向代理或负载均衡：没有认证的请求被送去 OAuth 2.0 / OpenID Connect（OIDC）提供方登录。见 [oauth2-proxy/oauth2-proxy](https://github.com/oauth2-proxy/oauth2-proxy)。

它自己不是身份提供方（Identity Provider，IdP）。用户在哪登录、密码和多因素怎么管，仍在你接上的 Provider。oauth2-proxy 只核对这次请求有没有有效会话，再决定放不放行。

仓库以 [MIT](https://github.com/oauth2-proxy/oauth2-proxy/blob/master/LICENSE) 发布。官方文档把它列为 Cloud Native Computing Foundation（CNCF）Sandbox 项目。见 Welcome。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/oauth2-proxy/oauth2-proxy/releases) 为准。

## 它干什么

浏览器访问受保护的 HTTP 应用时，请求先到 oauth2-proxy，或先到你已有的反向代理，再由代理去问 oauth2-proxy。没有有效会话，它把浏览器送去上游 Provider 登录；登录成功后，它写下自己的会话 Cookie，后续请求带着这枚 Cookie 才放行。

官方端点文档写明：`/oauth2/auth` 只返回 202 或 401，给 Nginx `auth_request` 用；其余路径在认证通过后才代理到上游。见 [Endpoints](https://oauth2-proxy.github.io/oauth2-proxy/features/endpoints/) 和 [Nginx](https://oauth2-proxy.github.io/oauth2-proxy/configuration/integrations/nginx)。Traefik 的 ForwardAuth 也是同一类接法：入口代理先问「这个请求登录了没有」，再决定转不转给应用。

上游若要知道当前用户是谁，oauth2-proxy 可以把邮箱、用户名、组这类信息写进 HTTP 头。README 写明：专用 Provider 实现可以取出更多用户细节，再作为 HTTP 头转给上游应用。见仓库 README。这些头不是客户端可以自己声明的身份凭证。入口必须覆盖或清掉客户端同名头，后端也只应接受来自入口的流量。可复现的头复制和信任边界见方案笔记，本页不写。

它可以按邮箱、域名或组限制谁能进这个应用。见 Welcome。这是入口放行条件，不是业务系统里的授权引擎。本页不写安装步骤。

## 它不干什么

oauth2-proxy 不是 IdP。它不存企业用户库，不管密码，也不签发给应用当登录源的 OIDC / SAML 令牌。Keycloak、Dex、Authentik 这类身份服务器才做这些事。

它不是业务系统的授权引擎。入口放行只说明这次请求带着有效会话，或者通过了邮箱、域名、组这类限制。订单能不能改，仍由应用自己判断。请求头里的用户信息也不能直接当授权依据。网关放行不等于授权，也不等于 Step-Up 已完成，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

`/oauth2/sign_out` 只清掉 oauth2-proxy 自己的 Cookie。官方文档写明：用户仍登录在认证提供方，再次访问应用可能自动免登。见 Endpoints。要结束 IdP 会话，还得把浏览器送到提供方的登出端点。

它也不是 Pomerium 那种身份感知代理。oauth2-proxy 常挂在已有反向代理后面，用 `auth_request` 或 ForwardAuth 回答「有没有登录」。Pomerium 自己就是反向代理和数据面，并可以给上游签发可验签的 JWT。已经会讲 OIDC 的应用，不必为了登录再套一层代理。

自建时，Cookie 密钥、证书、入口代理、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Pomerium](/docs/implementation/pomerium-deep-dive/) 比，两者都站在应用前面做入口认证，也都要另接 IdP。oauth2-proxy 以 MIT 发布，职责是登录门：没会话就把浏览器送去 IdP，有会话再放行，并把用户信息用请求头传给后端。Pomerium 自己做反向代理，按路由评估策略，并可以给上游签发可验签的 JWT。已经有 Nginx 或 Traefik、只需要「登录后才能访问」时，先看 oauth2-proxy。需要代理自己做数据面、按路由写策略、并让上游验签身份时，再评估 Pomerium。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是可自建的完整 IAM：自有用户库、管理面、登录页，应用走 OIDC、OAuth 2.0 或 SAML。oauth2-proxy 不存这些用户，登录要交给 Keycloak 或其他 IdP。已经有 Keycloak、应用全部能走标准 OIDC / SAML 时，不必为了换登录页再引入 oauth2-proxy。应用没有登录页、只能在 HTTP 入口拦请求时，Keycloak 仍是 IdP，oauth2-proxy 才是那道门。

和 [Authentik](/docs/implementation/authentik-deep-dive/)、[Casdoor](/docs/implementation/casdoor-deep-dive/)、[Zitadel](/docs/implementation/zitadel-deep-dive/)、[Logto](/docs/implementation/logto-deep-dive/) 比，这些都是完整 IdP。oauth2-proxy 接它们，不替代它们。Authentik 的 Proxy Outpost 可以替不会走协议的应用挡一道登录，这时它和网关做的是同一类入口事，但用户库仍在 Authentik。

和 [Dex](/docs/implementation/dex-identity/) 比，Dex 把上游身份转成 OIDC 令牌。oauth2-proxy 验证的是 IdP 或 Dex 给出的身份，自己不当 issuer 给下游应用做登录源。

和 [Ory](/docs/implementation/ory-deep-dive/) 比，Oathkeeper 也是入口代理。它是 Ory 栈里的组件。oauth2-proxy 是单独的登录门，不附带 Hydra、Kratos、Keto。

Nginx `auth_request` 和 Traefik ForwardAuth 是入口代理的接口，本身不做认证。它们要指向一个认证后端；oauth2-proxy 常当这个后端。开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业产品本书不展开介绍。

## 何时用

已经有 IdP，内部 HTTP 应用没有登录页，并且已经有反向代理可挂 ForwardAuth 或 `auth_request` 时，再评估 oauth2-proxy。只需要「登录后才能访问」，并且接受用请求头把身份交给后端时，它的职责刚好落在这一层。

需要一台带用户库和管理面的 IdP 时，先看 Keycloak。需要代理自己做数据面、按路由写策略、并让上游验签身份时，看 Pomerium。应用已经会讲 OIDC 或 SAML 时，先让应用直接对接 IdP。团队不接受自建值班时，自建不是默认答案。

## 本页停在哪

本页只回答 oauth2-proxy 干什么、不干什么，以及和 Pomerium、Keycloak、完整 IdP 的边界。安装和接口以官方文档为准，见 [Welcome](https://oauth2-proxy.github.io/oauth2-proxy/)。可复现的 Keycloak 对接见 [IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)。Traefik 入口见 [IAM 入口认证：Traefik ForwardAuth + Keycloak + oauth2-proxy](/docs/solution-blogs/traefik-forwardauth-keycloak/)。常见报错见 [IAM 网关 oauth2-proxy 常见错误排错](/blog/oauth2-proxy-common-errors/)。重定向循环和 401 见 [IAM 网关 Keycloak 重定向循环与 401 排错](/blog/keycloak-redirect-loop-troubleshooting/)。本页停在部署步骤之前。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Pomerium 的定位见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。零信任里策略执行点的位置见 [零信任身份架构](/docs/advanced-topics/zero-trust-identity/)。下一页读 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。
