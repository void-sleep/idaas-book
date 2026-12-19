---
title: "网关放行不等于授权，也不等于 Step-Up 已完成"
description: "网关当 PEP 放行 HTTP 请求后，应用仍要判断这个主体能不能改订单、导出数据或调用管理接口。有效网关会话也不证明认证强度或新鲜度已经满足。本页写这些失败路径和下一步该核对哪几页。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 66
---

网关当策略执行点（Policy Enforcement Point，PEP）放行一次 HTTP 请求，只说明这次请求过了入口。网关返回 200，应用仍要判断这个主体能不能改订单、导出数据或调用管理接口。有效网关会话只证明当前有会话，不证明这次会话满足资源要求的认证上下文 `acr` 或认证新鲜度 `max_age`。

NIST SP 800-207（2020 年 8 月）第 3 节把 PEP 写成：“This system is responsible for enabling, monitoring, and eventually terminating connections between a subject and an enterprise resource.” 同一段还写明，PEP 可以拆成客户端代理和资源侧组件，后者例如 “gateway component in front of resource that controls access”。见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。网关可以当 PEP。它启用或终止的是主体到资源的连接。

同一出版物第 2 节写明：企业不应依赖隐含信任，即主体达到某个基础认证水平（例如登录一台资产）之后，后续资源请求都被当成同样有效。第 2 节还写明：“The PDP/PEP cannot apply additional policies beyond its location in the flow of traffic.” 网关停在自己所在的那一跳。过了这一跳，后面的策略它执行不到。

PE、PA、PEP 与 IdP、网关、应用各停在哪，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。Pomerium 和 oauth2-proxy 干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。RFC 9470 的挑战边界见 [RFC 9470 用认证不足挑战要求更强或更新的认证](/docs/advanced-topics/rfc9470-step-up/)。本页只写网关当 PEP 时的失败路径。

## 放行只证明请求过了入口

Pomerium 向身份提供方（Identity Provider，IdP）确认身份，再按路由策略决定这次请求能不能进。oauth2-proxy 核对有没有有效会话，再决定放不放行。两者都可以站在 HTTP 入口当 PEP。

入口放行回答的是：这次请求有没有通过网关当时评估的条件。条件可能是有会话、邮箱域名、组，或某条路由策略。它没有回答：这个主体对这张订单有没有写权限；这次导出是不是该被拒绝；这次管理接口调用是不是还要更强或更新的认证。

网关返回 200，只说明入口这一跳允许请求继续走。应用若把这个 200 当成业务允许，后面的授权就没有人做。

## 应用仍要授权业务动作

订单能不能改、数据能不能导出、管理接口能不能调，是应用自己的授权。Pomerium 定位页写过：策略可以决定这次请求能不能进某条路由；订单能不能改，仍由应用自己判断。oauth2-proxy 定位页写过同一边界：入口放行只说明这次请求带着有效会话，或者通过了邮箱、域名、组这类限制。

一条路由策略可以允许某个组访问 `/orders/`。同一个主体进了这条路径，仍可能不能改别人的订单，也可能不能导出全部客户。路由放行和动作授权不是同一次判断。

下面这段只用来核对边界。主机名是示例，本书没有跑过：

```bash
# 未登录：网关应拦截，而不是把 200 交给应用
curl -sI https://app.example.com/orders/123

# 已有网关会话：即使入口返回 200，应用仍应拒绝无权主体的写操作
curl -sI -X PATCH https://app.example.com/orders/123
```

入口对 `GET /orders/123` 放行，只证明这次读请求过了网关。`PATCH` 同一资源时，应用还要按当前主体和这张订单再判一次。

## 有效会话不等于 Step-Up 已完成

网关会话还在，只说明这个浏览器或客户端当前持有一份网关认可的会话。资源若要求更强的认证上下文，或要求认证事件不能太旧，这份会话并没有自动满足。

RFC 9470 把这件事写成认证不足挑战：资源服务器发现当前访问令牌对应的认证事件不够强，或者不够新，就返回 `insufficient_user_authentication`。`acr_values` 要认证上下文，`max_age` 要认证新鲜度。挑战怎么发、客户端怎么接，见 [RFC 9470 用认证不足挑战要求更强或更新的认证](/docs/advanced-topics/rfc9470-step-up/)。本页不重写那份协议。

网关放行不是这条挑战。入口可能根本没看 `acr` 或 `auth_time`。即使看了，也只能按自己那一跳的策略执行。导出数据、改权限、调管理接口这类动作，仍要由资源服务器或应用判断当前认证够不够。按当前信号决定放行、拦截或加验，见 [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/)。

## 从这两条跟出来的失败

上游盲信未签名身份头。oauth2-proxy 可以把邮箱、用户名、组写进 HTTP 头，方案笔记里常见的是 `X-Auth-Request-Email` 这类头。Pomerium 给上游的是可验签的 `X-Pomerium-Jwt-Assertion`；`X-Pomerium-Claim-Email` 这类未签名头，只在上游只接受网关流量、并且入口已清掉客户端同名头时才能用。应用若直接信未签名头，客户端或旁路流量可以自己声明身份。入口必须覆盖或清掉客户端同名头，后端也只应接受来自入口的流量。可复现的验签和头信任边界，见 [Pomerium Core 代理认证实战：Keycloak + JWT 验签保护内部应用](/docs/solution-blogs/pomerium-core-keycloak-proxy-auth/) 和 [IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)。

网关会话还在，令牌或会话已吊销，应用没有再核。网关 Cookie 未过期，只说明入口还认这份会话。IdP 侧的会话或访问令牌可能已经被吊销。应用若只看网关放行，不再核对令牌或会话是否仍有效，吊销就停在入口之外。会话和令牌怎么刷新、吊销，见 [IAM 会话管理与 Token 生命周期 — SSO 会话、Token 刷新与吊销机制](/docs/advanced-topics/iam-session-management/)。零信任页也写过：本地校验 JWT 签名，不等于每次请求都向 IAM 重新询问。

路由策略允许路径，应用策略仍应拒绝动作。网关可以按路径、域名或组放行。应用里的动作可能更细：同一路径上的读和写、普通查询和导出、业务接口和管理接口。路由允许进 `/admin/`，不等于这个主体可以改权限或删数据。

IdP 登录成功，设备或 Step-Up 要求从未评估。人在 IdP 登录成功，只证明这个人过了认证。所用设备仍要单独核对，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。敏感动作若要求更强或更新的认证，登录成功也不等于这次动作已经完成 Step-Up。网关若只核对“有没有登录”，设备信号和认证强度就没有进入这次决策。

## 一次能判断的核对

1. 网关 200 之后，应用有没有按主体和动作再授权
2. 敏感动作有没有核对 `acr` 或 `max_age`，而不是只看网关会话还在
3. 上游是否验签身份，而不是盲信未签名头
4. 令牌或会话吊销后，应用还会不会再核
5. 路由放行和动作拒绝是否分开判断
6. IdP 登录之后，设备信号和 Step-Up 要求有没有评估

缺第 1 项，就会把网关放行当成业务授权。缺第 2 项，就会把有效会话当成 Step-Up 已完成。

## 下一步读哪

入口网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。零信任架构以及 PE、PA、PEP 的位置，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。按当前信号决定放行、拦截或加验，见 [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/)。可复现的对接和上游验签，见 [Pomerium Core 代理认证实战：Keycloak + JWT 验签保护内部应用](/docs/solution-blogs/pomerium-core-keycloak-proxy-auth/) 和 [IAM 网关：Keycloak + oauth2-proxy 集成指南](/docs/solution-blogs/keycloak-oauth2-proxy/)。

## 本页停在哪

本页写网关当 PEP 的失败路径：放行不等于授权，也不等于 Step-Up 已完成。下一页读 [RFC 9470 用认证不足挑战要求更强或更新的认证](/docs/advanced-topics/rfc9470-step-up/)。
