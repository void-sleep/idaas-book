---
title: "CAS 用服务票据做 Web SSO，不签发 ID Token"
description: "Apereo CAS 是开源 Web SSO 认证服务器：应用把浏览器送到它，它认证用户并签发服务票据。本页先写它干什么、不干什么，再写 CAS 协议停在哪，以及和 OIDC、SAML、Keycloak、Dex 的边界。"
date: 2024-04-02T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 42
---

Apereo CAS（Central Authentication Service）是一台可自建的 Web 单点登录认证服务器。应用把浏览器重定向到它；用户在它那里登录。走 CAS 协议时，应用拿到的是一次性服务票据，不是用户密码，也不是 ID Token。官方仓库把这件事写成：开源的 Web 单点登录和身份提供方，一次登录覆盖多个应用。见 [apereo/cas](https://github.com/apereo/cas)。

它以 [Apache License 2.0](https://github.com/apereo/cas/blob/master/LICENSE) 发布，由 [Apereo Foundation](https://www.apereo.org/programs/software/cas) 维护。许可证允许自建和改源码，不等于免运维。

截至 2026-12-19，GitHub 最新正式发行版是 [v8.0.5](https://github.com/apereo/cas/releases/tag/v8.0.5)，发布于 2026-12-17。同日还发了维护线 [v7.3.9](https://github.com/apereo/cas/releases/tag/v7.3.9)。各线的安全补丁期和寿命终止日期以官方 [Maintenance Policy](https://apereo.github.io/cas/developer/Maintenance-Policy.html) 为准：`8.0.x` 从 2027-01-17 起只接安全补丁，2027-07-17 结束维护；`7.3.x` 的维护结束日是 2026-12-31。该页写明项目不提供长期支持（LTS）。`8.0.x` 要求 JDK 25，见 [8.0.x Installation Requirements](https://apereo.github.io/cas/8.0.x/planning/Installation-Requirements.html)；`7.3.x` 要求 JDK 21，见 [7.3.x Installation Requirements](https://apereo.github.io/cas/7.3.x/planning/Installation-Requirements.html)。

## 它干什么

CAS 是独立进程。应用配置成信任这台服务器，用 CAS 协议、SAML、OAuth 2.0 或 OpenID Connect 跟它交互。浏览器应用把用户送到 CAS 的登录页；认证成功后，应用收到票据、断言或令牌，再自己决定这个人能看哪些业务数据。官方架构文档把服务器的主要责任写成：认证用户，并通过签发和校验票据，向已接入的应用授予访问。见 [CAS Architecture](https://apereo.github.io/cas/8.0.x/planning/Architecture.html)。

身份可以来自 CAS 配置的认证处理器：LDAP / Active Directory、数据库、X.509、SPNEGO 等，也可以委派给另一个 SAML、OIDC、OAuth 或 CAS 身份提供方。这些是它作为认证服务器的边界，不是功能清单。默认演示账号 `casuser` / `Mellon` 来自静态认证处理器，官方要求生产前删掉。见 [Configuring Authentication Components](https://apereo.github.io/cas/development/authentication/Configuring-Authentication-Components.html)。

哪些应用可以用这台 CAS，由服务注册表决定。协议规范强烈建议只放行已登记的服务 URL；开放给任意应用，会把重定向和票据签发暴露给未知站点。见 [CAS Protocol Specification 3.0.3](https://apereo.github.io/cas/development/protocol/CAS-Protocol-Specification.html)。

登录会话落在票据注册表。默认是单节点内存；多节点要换成节点间共享的存储。见 [Ticketing](https://apereo.github.io/cas/development/ticketing/Configuring-Ticketing-Components.html)。

## 它不干什么

CAS 不是业务系统的授权引擎。票据校验响应里可以带属性，最终「这个人能不能改这张订单」仍由应用或网关执行。它也不是零信任里的策略执行点（PEP）：网关放行、应用鉴权，和 CAS 签发票据是三件事。

它不替代企业目录。已有 AD / LDAP 时，常见做法是让目录继续管账号，CAS 做认证和协议桥。入职、离职、改组仍在目录或身份源完成。

它不是入口网关。浏览器访问一个没有登录页的内部站点时，拦请求、种会话 Cookie 的是 oauth2-proxy 或 Pomerium，不是 CAS。

它也不是托管服务。数据库或目录、反向代理、证书、升级和备份都在你这边。官方建议用 WAR Overlay 叠加自己的配置，不要为了部署去克隆整份源码。见 [Getting Started](https://apereo.github.io/cas/development/planning/Getting-Started.html) 和 [WAR Overlay](https://apereo.github.io/cas/development/installation/WAR-Overlay-Installation.html)。本页不写部署步骤。

CAS 软件和 CAS 协议不是同一件事。软件是这台服务器；协议是它的原生票据协议。应用也可以用 OIDC 或 SAML 跟同一台服务器说话，那时走的不是 CAS 协议。

## CAS 协议怎么走

CAS 协议是基于 HTTP 的票据协议，规范当前版本是 3.0.3（2017-12-01）。Apereo CAS Server 是官方参考实现。规范把它写成 Web 上的单点登录 / 单点登出协议：用户只向中心 CAS 服务器提交一次凭据，就能访问多个应用。见 [CAS Protocol](https://apereo.github.io/cas/development/protocol/CAS-Protocol.html) 和上文规范。

两个核心对象：

- Ticket Granting Ticket（TGT）代表用户在 CAS 上的 SSO 会话，由浏览器里的 Ticket Granting Cookie（TGC）指向。
- Service Ticket（ST）代表 CAS 允许某个应用以该用户身份访问，通常作为 URL 上的 `ticket` 参数传给应用。

第一次访问应用 A：

1. 应用把浏览器重定向到 CAS 的 `/login`，带上自己的 `service` URL。
2. 没有有效 TGC 时，CAS 要用户提交凭据。
3. 认证成功后，CAS 写入 TGC，并把浏览器带着 ST 送回应用。
4. 应用在后端把 ST 和自己的 `service` 一起送到 CAS 校验。校验成功，才得到用户标识；失败则拒绝。

之后访问应用 B：浏览器带着仍有效的 TGC 再到 `/login`。CAS 不再要密码，直接为 B 签发新的 ST。这就是单点登录。

ST 只对签发时的那个 `service` 有效，而且只能校验一次。规范建议未校验的 ST 不超过五分钟。应用不能把 ST 当成可重复使用的会话令牌。

`/login` 还有两个常用参数。`renew` 强制重新提交凭据，忽略已有 SSO 会话。`gateway` 不要求用户输入凭据：有会话就发 ST，没有就把浏览器送回应用且不带票据。两者不能同时设。

校验端点按协议版本分：

| 协议版本 | 校验端点 | 应用拿到什么 |
| --- | --- | --- |
| CAS 1.0 | `/validate` | 纯文本：成功时 `yes` 加用户名，失败时 `no` |
| CAS 2.0 | `/serviceValidate` | XML；可按请求要代理授予票据（PGT） |
| CAS 3.0 | `/p3/serviceValidate` | 在 2.0 之上返回用户属性；也可要求 JSON |

CAS 2.0 起还有代理认证：应用 A 校验 ST 时提供 HTTPS 的 `pgtUrl`，拿到 PGT，再向 `/proxy` 换代理票据（PT），让后端服务代表用户访问。后端用 `/proxyValidate` 或 `/p3/proxyValidate` 校验。`/serviceValidate` 不接受 PT。代理回调必须是可信的 HTTPS；回调失败时，整次票据校验失败。

`/logout` 销毁 TGC。若开启单点登出（SLO），CAS 会向本次会话里访问过的服务 URL 发送登出 POST。规范把这步写成尽力而为：某个应用没收到或没处理，CAS 仍继续。应用自己的会话不会因为用户点了 CAS 登出就自动消失，除非客户端实现了 SLO。

## 协议停在哪：CAS、OIDC、SAML

CAS 协议停在票据。应用不验签一份自包含的身份令牌，而是把不透明的 ST 送回 CAS，换回用户标识和属性。没有 ID Token，也没有 SAML 断言。

[OpenID Connect](/docs/protocols/openid-connect/) 停在 ID Token（JWT）和 UserInfo。应用验签 issuer、audience、过期时间和签名，不必为每次登录再向认证服务器做一次票据校验。OIDC 建在 OAuth 2.0 上，同时可以给出访问令牌和刷新令牌。CAS 协议没有这套令牌模型。

[SAML 2.0](/docs/protocols/saml2/) 停在签名 XML 断言。应用和身份提供方交换元数据，按绑定传送断言，应用验签后读取主体和属性。这是跨组织联邦和大量 SaaS 产品的常用接口。CAS 协议不交换 SAML 元数据，也不发断言。

同一台 Apereo CAS 服务器可以同时讲这三种语言。官方协议概览写明：新应用没有历史约束时，通常选 OIDC；应用已经带 CAS 客户端时用 CAS 协议；应用是提供 SAML2 单点登录的 SaaS 时用 SAML2。见 [Protocol Overview](https://apereo.github.io/cas/development/protocol/Protocol-Overview.html)。内部实现上，OIDC、OAuth、SAML 这些插件会把外部请求翻译成 CAS 自己的认证和票据流，再翻译回对应协议的响应。对应用来说，看到的仍是它选的那种协议。

所以「用了 CAS」不等于「走了 CAS 协议」。新接入的应用若已经会讲 OIDC，不必为了这台服务器改成票据校验。

## 和 Keycloak、Dex 差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，两者都是可自建的身份服务器，都能对外提供 OIDC、OAuth 2.0 和 SAML 2.0。差别在默认形态和原生协议。Keycloak 把用户库、管理控制台和多协议身份服务器放在同一个进程里，对外主路径是令牌和断言。CAS 的历史核心是 Web SSO 和 CAS 协议；用户从哪来，由认证处理器接到外部目录或其他源。CAS 还能讲 WS-Federation，见官方 [Protocol Overview](https://apereo.github.io/cas/development/protocol/Protocol-Overview.html)。Keycloak 当前管理指南把下游协议列为 OpenID Connect、OAuth 2.0 和 SAML，见 [Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/#keycloak-features-and-concepts)。已经有一批只会讲 CAS 协议的应用时，换成 Keycloak 要先改应用或加协议桥。

和 [Dex](/docs/implementation/dex-identity/) 比，Dex 是 OIDC 身份代理：它把上游身份转成下游可用的 OIDC，不接管用户库，下游协议只有 OIDC。CAS 是完整认证服务器，协议面更宽，配置面也更大。只需要把某个上游目录转成 OIDC、不想运维完整认证服务器时，先看 Dex，不要为了这件事引入 CAS。

开源身份软件怎么按职责选，看[开源 IAM 对比与选型](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。

## 何时用

已有应用只会讲 CAS 协议，或者现网已经跑着 CAS、服务注册和客户端库，再评估继续用 CAS。需要一台服务器同时接 CAS 协议应用和 OIDC / SAML 应用，且团队能运维 Java 服务、目录和反向代理时，也可以评估。

新项目的应用全部能走标准 OIDC / SAML，并且需要自建用户库和管理面时，先看 Keycloak。只需要把上游身份转成 OIDC 时，先看 Dex。应用不会走协议、只能在 HTTP 入口拦请求时，看网关，不要把 CAS 当成反向代理。

选版本时对照官方维护表和发行页，不要把已过维护期的线当成新部署的默认。

## 本页停在哪

本页只回答 CAS 干什么、不干什么，以及 CAS 协议与 OIDC、SAML、Keycloak、Dex 的边界。单点登录的能力模型见[单点登录](/docs/core-capabilities/sso-single-sign-on/)。协议怎么选，见 [IAM 认证协议选型](/docs/advanced-topics/iam-protocol-selection-guide/)。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。Dex 的定位见 [Dex 把上游身份转成 OIDC，不接管用户库](/docs/implementation/dex-identity/)。本书没有 CAS 的部署实战页；安装、服务注册和票据存储以官方文档为准。
