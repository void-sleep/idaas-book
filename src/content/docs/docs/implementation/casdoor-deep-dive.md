---
title: "Casdoor 自己存用户并签发令牌，不是认证代理"
description: "Casdoor 是可自建的开源身份与访问管理平台：应用把登录交给它，由它认证用户并签发令牌。本页只写它干什么、不干什么，以及和 Keycloak、Authentik 的边界。"
date: 2026-07-08T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 47
---

Casdoor 是一台可以自己部署的身份与访问管理（IAM）和单点登录（SSO）平台。官方文档把这件事写成：应用把用户送到 Casdoor 登录，Casdoor 通过 OAuth 2.0、OpenID Connect、SAML 或 CAS 把已验证的身份交回应用；用户、应用、登录页和身份源在网页管理控制台里管。见 [What is Casdoor](https://casdoor.ai/docs/overview)。

开源部分以 [Apache License 2.0](https://github.com/casdoor/casdoor/blob/master/LICENSE) 发布。仓库里名为 `ee` 的目录（`ee/` 和 `web/src/ee/`）另有 [Casdoor Enterprise License](https://github.com/casdoor/casdoor/blob/master/ee/LICENSE)。官方 README 写明：构建产物会带上这些代码；没有许可证密钥时它们保持关闭，Casdoor 按开源版运行。见 [casdoor/casdoor](https://github.com/casdoor/casdoor)。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/casdoor/casdoor/releases) 为准。

## 它干什么

应用把浏览器送到 Casdoor。用户在它那里登录。认证成功后，应用收到令牌或断言，再自己决定这个人能看哪些业务数据。官方概览用 OAuth 2.0 授权码流程说明这条路：应用把浏览器重定向到授权端点，用户登录，Casdoor 带着一次性 `code` 送回，应用后端再换令牌。见上文 What is Casdoor。

配置按四个对象组织：Organization、User、Application、Provider。Organization 装着用户和应用；用户通过某个 Application 登录；Application 用 Provider 提供登录方式和发信。见 [Core concepts](https://casdoor.ai/docs/basic/core-concepts)。一个用户只属于一个 Organization，登录后可以打开该组织下的全部应用，不必再登一次。见 [Organizations](https://casdoor.ai/docs/organization/overview)。

应用怎么跟 Casdoor 说话，由协议决定。新应用官方建议走 OAuth 2.0 / OpenID Connect。只支持 SAML 的系统走 SAML。只支持 CAS 的遗留应用走 CAS。见 [Connect an application to Casdoor](https://casdoor.ai/docs/how-to-connect/overview)。只会讲 LDAP 或 RADIUS 的系统，官方概览写明 Casdoor 也可以当 LDAP 服务器和 RADIUS 服务器。见 What is Casdoor 和 [LDAP server](https://casdoor.ai/docs/ldap/ldapserver)。这些是它作为身份提供方（Identity Provider，IdP）的边界，不是功能清单。

身份可以来自 Casdoor 自己的用户库，也可以从外部身份提供方进来：OAuth、OIDC、SAML。LDAP / Active Directory 用户由 Syncer 同步进 Casdoor，登录时口令仍到 LDAP 核对，Casdoor 不存 LDAP 口令。见 [LDAP](https://casdoor.ai/docs/ldap/overview)。Provider 把外部账号带进登录页；Application 把 Casdoor 接到你的应用。两个方向不要混。

权限默认较宽：组织里的用户可以打开该组织的全部应用。要限制谁能进哪个应用、谁能碰哪份资源，用 Permission。Casdoor 的权限建在 [Casbin](https://casbin.apache.org/) 上，模型可以是 ACL、RBAC、ABAC。应用自己不跑 Casbin，而是调用 Casdoor 暴露的接口，例如 `/api/enforce`。见 [Permissions](https://casdoor.ai/docs/permission/overview)。令牌或接口可以给出判定，最终「这个人能不能改这张订单」仍由应用执行。

运行时是一个 Go 二进制加一份 SQL 数据库。管理控制台和登录页是 React。见 What is Casdoor 的 Architecture。本页不写安装步骤。

官方概览还写了 MCP：Casdoor 把自己的管理 API 暴露成 MCP 服务器，并可以作为 MCP 服务器的 OAuth 2.1 授权服务器。见 What is Casdoor。这是 IdP 上的接入面，不改变它作为用户库和令牌签发方的定位。

## 它不干什么

Casdoor 不是认证代理，也不是嵌进应用的库。官方 README 写明：它是完整的身份提供方；它存用户、签发令牌、提供管理控制台，应用把登录完全委托出去，自己不碰密码。见 [casdoor/casdoor](https://github.com/casdoor/casdoor)。只需要在已有反向代理前面加一道登录页时，官方也写了：更小的工具可能更合适。

它也不是独立的反代网关。Sites 可以把域名指到上游，并可选挂上一个 Casdoor 应用做登录。见 [Sites](https://casdoor.ai/docs/site/overview)。这是 IdP 上的一种入口，用户库和令牌仍在 Casdoor。应用已经会讲 OIDC 或 SAML 时，不必为了登录再套一层代理。

它不是业务系统的授权引擎。Casbin 权限可以回答「这个主体能不能对这个对象做这个动作」，应用或网关仍要执行放行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 Casdoor 签发身份是三件事。

它不替代企业目录。已有 AD / LDAP 时，常见做法是让目录继续管账号，用 Syncer 把用户导进来，登录时仍向 LDAP 核口令。见 LDAP 概览。要让只会讲 LDAP 的应用来查 Casdoor 里的用户，走的是 LDAP 服务器，不是 Syncer。见 LDAP server。

它也不是托管服务。数据库、反向代理、证书、升级和备份都在你这边。官方把 all-in-one Docker 镜像写成评估用，数据在容器里，容器没了数据也没了，不用于生产。见 README 的 Try it in 30 seconds。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整 IAM：自有用户库、管理面、OIDC 与 SAML 下游。差别在运行时和授权怎么写。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。Casdoor 用 Organization 装用户和应用，权限用 Casbin 模型，见上文 Permissions。Keycloak 以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布；Casdoor 开源部分同样是 Apache 2.0，`ee` 目录另算。已经有 Keycloak 运维经验、应用全部能走标准 OIDC / SAML 时，不必为了换一种控制台再引入 Casdoor。官方自己也维护了对照页，见 [Casdoor vs. alternatives](https://casdoor.ai/docs/comparison/overview)；本书不按那张表排名。

和 [Authentik](/docs/implementation/authentik-deep-dive/) 比，两者都是可自建的完整 IdP。Authentik 用 Flow 和 Stage 编排登录，用 Outpost 把 LDAP、RADIUS、Proxy 跑在目标网络里。Casdoor 把组织、应用、登录页和 Provider 放进同一套网页控制台，权限走 Casbin。Authentik 开源核心是 MIT，企业目录另算。已经按 Flow 运维 Authentik、应用全部能走标准协议时，不必为了 Casbin 再换一台 IdP，除非你确实要把授权模型写成 Casbin。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。oauth2-proxy 不存用户、不管密码、不签发令牌。Pomerium 把认证和授权做进反向代理，IdP 另外部署。Casdoor 是那台 IdP。已经有 Keycloak、Authentik 或 Casdoor 当 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关，不要把 Casdoor 本身当成反代。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。

## 何时用

需要自建身份服务器、要自己管用户库、应用能走 OIDC / SAML / CAS，并且希望权限用 Casbin 模型来写时，再评估 Casdoor。还有只会讲 LDAP 或 RADIUS、必须由身份服务器直接应答的系统时，也可以评估。这些是 IdP 的协议面，核心仍是用户库和令牌。

应用全部能走标准 OIDC / SAML、团队已经在运维 Keycloak，并且不需要 Casbin 这套权限模型时，先看 Keycloak。登录流要按应用拆成不同的 Stage 组合，或要把 LDAP、RADIUS、代理认证放到 Outpost 里跑时，先看 Authentik。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班时，自建不是默认答案。

`ee/` 里的能力不在 Apache 2.0 开源部分里。选型时先核对你要的是开源版还是企业版，不要把两套许可当成同一件事。

## 本页停在哪

本页只回答 Casdoor 干什么、不干什么，以及和 Keycloak、Authentik、oauth2-proxy、Pomerium 的边界。安装、接应用和权限配置以官方文档为准，见 [What is Casdoor](https://casdoor.ai/docs/overview) 和 [Connect an application to Casdoor](https://casdoor.ai/docs/how-to-connect/overview)。可复现的 OIDC 登录、失败路径和回滚见 [Casdoor 签发 OIDC 身份后，应用仍要核对组织与回调](/docs/solution-blogs/casdoor-oidc-login/)。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Authentik 的定位见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。
