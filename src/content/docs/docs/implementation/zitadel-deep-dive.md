---
title: "Zitadel 用组织隔离租户，本身不是反代网关"
description: "Zitadel 是开源身份与访问管理平台，可自建也可走官方云。应用把登录交给它，租户按组织隔离，变更写入事件存储。本页只写它干什么、不干什么，以及和 Keycloak、Authentik、Casdoor 的边界。"
date: 2026-07-08T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 49
---

Zitadel 是一台可以自己部署、也可以走官方云的身份与访问管理（IAM）平台。官方文档把它写成开发者用的身份基础设施：应用把登录交给它，它提供单点登录、多因素认证和 Passkey，并用 OpenID Connect、OAuth 2.0、SAML 把已验证的身份交回应用。见 [ZITADEL Documentation](https://zitadel.com/docs/)。官方仓库和文档把产品名写成 ZITADEL；本书正文仍写 Zitadel。

仓库主体以 [AGPL-3.0](https://github.com/zitadel/zitadel/blob/main/LICENSE) 发布。官方许可政策把这份许可写成 AGPL-3.0-only；`proto/`、`apps/docs/` 另为 Apache 2.0，`apps/login/`、`packages/zitadel-client/`、`packages/zitadel-proto/` 另为 MIT。见 [LICENSING.md](https://github.com/zitadel/zitadel/blob/main/LICENSING.md)。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/zitadel/zitadel/releases) 为准。

## 它干什么

应用把浏览器送到 Zitadel。用户在它那里登录。认证成功后，应用收到令牌或断言，再自己决定这个人能看哪些业务数据。官方文档首页把这件事写成：不要自己搭登录系统，用 Zitadel 做登录、单点登录和授权。见上文 ZITADEL Documentation。

数据按层级装。Instance 是顶层：通常一个域名、一个签发方，品牌、登录策略、密码策略在这一层配。一个 Instance 里可以有多个 Organization。Organization 装用户和 Project，官方把它比作 SaaS 里的租户，或目录里的组织单元；一个组织的用户和数据与其他组织分开。Project 装一组相关应用的角色、授权和应用。见 [Instances](https://zitadel.com/docs/concepts/structure/instance)、[Organizations](https://zitadel.com/docs/guides/manage/console/organizations-overview) 和 [Organizations 结构说明](https://github.com/zitadel/zitadel/blob/main/apps/docs/content/concepts/structure/_org_description.mdx)。

服务提供方可以把自己 Project 里的角色授给另一个 Organization，让对方自己把这些角色分给自己的用户。见 [Granted Projects](https://zitadel.com/docs/concepts/structure/granted_projects)。这是 B2B 场景里的委托，不是另一台身份提供方（Identity Provider，IdP）。

变更写进只追加的事件存储。当前状态由事件算出来，审计记录和当前状态是同一份历史。见 [Event Store](https://zitadel.com/docs/concepts/eventstore/overview) 和 [Audit Trail](https://zitadel.com/docs/concepts/features/audit-trail)。软件结构用事件溯源和 CQRS；每个二进制带着接口、管理控制台和后台任务。见 [Software Architecture](https://zitadel.com/docs/concepts/architecture/software)。本页不展开命令、投影和查询视图怎么跑。

应用怎么跟 Zitadel 说话，由协议决定。新应用走 OpenID Connect / OAuth 2.0。只支持 SAML 的系统走 SAML。见 [Software Architecture](https://zitadel.com/docs/concepts/architecture/software) 里的 API 层。用户可以是 Zitadel 本地账号，也可以从外部 IdP 进来。LDAP / Active Directory 在官方文档里是一种身份提供方：登录时到 LDAP 绑定核对口令，再把属性映射进来。见 [LDAP](https://zitadel.com/docs/guides/integrate/identity-providers/ldap)。SCIM 2.0 服务端按组织接收用户供应。见 [SCIM v2.0](https://zitadel.com/docs/apis/scim2)。这些是它作为 IdP 的边界，不是功能清单。

自建时需要 PostgreSQL。官方部署概览把测试环境写成不需要太多资源，并要求准备一份 PostgreSQL。见 [Deploy ZITADEL](https://zitadel.com/docs/self-hosting/deploy/overview)。本页不写安装步骤。

## 它不干什么

Zitadel 不是业务系统的授权引擎。令牌里可以带角色，最终「这个人能不能改这张订单」仍由应用或网关执行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 Zitadel 签发身份是三件事。

它不替代企业目录。已有 AD / LDAP 时，常见做法是让目录继续管账号，把 LDAP 配成身份提供方，登录时仍向 LDAP 核口令。见上文 LDAP。

它不是独立的反代网关。官方自托管文档里的反向代理，写的是怎么把流量送到 Zitadel 自己，见 [Reverse Proxy](https://zitadel.com/docs/self-hosting/manage/reverseproxy/reverse_proxy)。应用自己不会走 OIDC / SAML、只能在 HTTP 入口拦请求时，要另外放一道登录门，例如 oauth2-proxy。Zitadel 仍是那台 IdP。应用已经会讲 OIDC 或 SAML 时，不必为了登录再套一层代理。

它也不只有自建这一条路。官方文档把交付分成 ZITADEL Cloud 和自托管。见上文 ZITADEL Documentation。自建时，PostgreSQL、反向代理、证书、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的完整 IAM：自有用户库、管理面、OIDC 与 SAML 下游。差别在租户怎么装、变更怎么记、许可证是什么。Keycloak 的配置按 Realm 隔离，扩展走 SPI，见 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)。Zitadel 用 Instance 装 Organization，用 Project Grant 把角色委托给对方组织，变更进事件存储。Keycloak 以 [Apache License 2.0](https://github.com/keycloak/keycloak/blob/main/LICENSE.txt) 发布；Zitadel 仓库主体是 AGPL-3.0。已经有 Keycloak 运维经验、应用全部能走标准 OIDC / SAML、并且不需要把租户做成 Organization 时，不必为了换一种事件存储再引入 Zitadel。

和 [Authentik](/docs/implementation/authentik-deep-dive/) 比，两者都是可自建的完整 IdP。Authentik 用 Flow 和 Stage 编排登录，用 Outpost 把 LDAP、RADIUS、Proxy 跑在目标网络里。Zitadel 用 Organization 隔离租户，用事件存储记变更。Authentik 开源核心是 MIT，企业目录另算。登录流要按应用拆成不同的 Stage 组合，或要把 LDAP、RADIUS、代理认证放到 Outpost 里跑时，先看 Authentik。

和 [Casdoor](/docs/implementation/casdoor-deep-dive/) 比，两者都是可自建的完整 IAM，也都用 Organization 装用户和应用。Casdoor 的权限用 Casbin 模型来写，开源部分是 Apache 2.0，`ee` 目录另算。Zitadel 的授权面是 Project 角色和 Project Grant，仓库主体是 AGPL-3.0。已经按 Casbin 运维 Casdoor、应用全部能走标准协议时，不必为了换一套组织模型再换一台 IdP。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。oauth2-proxy 不存用户、不管密码、不签发令牌。Pomerium 把认证和授权做进反向代理，IdP 另外部署。Zitadel 是那台 IdP。已经有 Keycloak、Authentik、Casdoor 或 Zitadel 当 IdP、只想给没有登录页的 HTTP 应用加一道门时，先看网关，不要把 Zitadel 本身当成反代。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。

## 何时用

需要身份服务器、应用能走 OIDC / SAML，并且租户要按 Organization 隔离、还要把 Project 角色委托给对方组织时，再评估 Zitadel。变更必须能按事件追溯时，也可以评估。交付可以是自建，也可以是官方云；选哪一条，看你能不能值班 PostgreSQL 和反向代理。

应用全部能走标准 OIDC / SAML、团队已经在运维 Keycloak，并且不需要 Organization 这套租户模型时，先看 Keycloak。登录流要按应用拆成不同的 Stage 组合，或要把 LDAP、RADIUS、代理认证放到 Outpost 里跑时，先看 Authentik。权限要用 Casbin 模型来写时，先看 Casdoor。只需要把上游身份转成 OIDC 时，先看 Dex。已经有 IdP、只缺入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班、也不走官方云时，自建不是默认答案。

AGPL-3.0 对通过网络对外提供服务的场景有约束。官方许可政策写明：合规由使用方自己判断；若触发义务又不打算开源自己的改动或应用，可以联系官方谈商业许可。见上文 LICENSING.md。选型时把这条单独看，不要和 Apache 2.0 的产品当成同一许可。

## 本页停在哪

本页只回答 Zitadel 干什么、不干什么，以及和 Keycloak、Authentik、Casdoor、oauth2-proxy、Pomerium 的边界。安装、接应用和组织配置以官方文档为准，见 [ZITADEL Documentation](https://zitadel.com/docs/) 和 [Quick Start](https://zitadel.com/docs/guides/start/quickstart)。本书还没有 Zitadel 的可复现方案页。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Authentik 的定位见 [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)。Casdoor 的定位见 [Casdoor 自己存用户并签发令牌，不是认证代理](/docs/implementation/casdoor-deep-dive/)。入口网关见 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/) 和 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [SuperTokens — 开发者友好的开源用户认证与会话管理](/docs/implementation/supertokens-deep-dive/)。
