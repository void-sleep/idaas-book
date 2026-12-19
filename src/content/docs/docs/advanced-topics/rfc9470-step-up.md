---
title: "RFC 9470 用认证不足挑战要求更强或更新的认证"
description: "资源服务器发现认证强度或新鲜度不够时，按 RFC 9470 用 Bearer 挑战返回 insufficient_user_authentication。acr_values 要认证上下文，max_age 要认证新鲜度。本页不写策略或网关。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 65
---

资源服务器发现当前访问令牌对应的认证事件不够强，或者不够新，就按 [RFC 9470](https://www.rfc-editor.org/rfc/rfc9470) 返回认证不足挑战。挑战里的错误码是 `insufficient_user_authentication`。`acr_values` 说明要哪种认证上下文，`max_age` 说明认证事件最多能有多旧。客户端拿到这些值之后，再向授权服务器要一张新令牌。

RFC 9470 标题是 *OAuth 2.0 Step Up Authentication Challenge Protocol*，2023 年 9 月发布，Standards Track。摘要写明：资源服务器可以告诉客户端，当前请求所带访问令牌对应的认证事件不满足它的认证要求，并进一步说明怎样才算满足。同一份文本也把客户端向授权服务器要求特定认证强度或新鲜度的做法写成规范。

按当前信号决定放行、拦截或加验，见 [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/)。零信任架构以及 PE、PA、PEP 各停在哪，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。`acr` 作为 OIDC Claim 怎么出现，见 [OpenID Connect — ID Token、UserInfo 端点与认证流程](/docs/protocols/openid-connect/)。本页只讲这条挑战边界。

## 挑战说的是认证事件不够

RFC 9470 第 1 节写明：这份文档在 [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) 已有的错误码上增加 `insufficient_user_authentication`。资源服务器用它告诉客户端：当前请求所带访问令牌对应的认证事件，不满足资源服务器的认证要求。

第 3 节把这个值定义为 `Bearer` 认证方案挑战里 `error` 参数的新值，并写明它也适用于同样使用 `error` 参数的其他 OAuth 认证方案，例如 [RFC 9449](https://www.rfc-editor.org/rfc/rfc9449) 里的方案。定义原文是：

> The authentication event associated with the access token presented with the request does not meet the authentication requirements of the protected resource.

同一节还写明：资源服务器怎么判断当前请求不满足认证要求，以及这些要求怎么表达、部署、发布，不在本文档范围内。

RFC 的例子用 HTTP 401 和 `WWW-Authenticate: Bearer`。要求更高认证等级时：

```
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer error="insufficient_user_authentication",
  error_description="A different authentication level is required",
  acr_values="myACR"
```

认证事件太旧时：

```
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer error="insufficient_user_authentication",
  error_description="More recent authentication is required",
  max_age="5"
```

第 3 节允许同一次挑战同时带 `acr_values` 和 `max_age`。若请求还缺少该资源所需的 scope，资源服务器也可以按 RFC 6750 带上 `scope`。

## `acr_values` 要的是认证上下文

RFC 9470 第 3 节把挑战里的 `acr_values` 写成：一串按优先级排列的认证上下文类引用（Authentication Context Class Reference）值，空格分隔。受保护资源要求访问令牌对应的认证事件满足其中一个值。它引用 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) 第 1.2 节：认证上下文说明认证怎么发生，例如用了哪种认证方法，或要满足哪一级保证。

OIDC Core 第 1.2 节把 Authentication Context Class Reference 定义为某个认证上下文类的标识符。第 3.1.2.1 节把授权请求里的 `acr_values` 定义为 OPTIONAL：客户端请求授权服务器处理这次认证请求时使用的 `acr` 值，按优先级排列。满足了的那个类，作为 ID Token 里的 `acr` Claim 返回。

RFC 9470 没有另造一套 `acr_values`。第 4 节写明：授权请求里的 `acr_values` 和 `max_age` 都是 OIDC Core 第 3.1.2.1 节定义的 OPTIONAL 参数。本文档不改 OIDC 对这两个参数的处理。

RFC 9470 第 2 节还写明：“authentication level” 和 “step up” 在这份规范里是比喻。它们不表示存在一套可互操作的绝对认证方法等级。资源服务器只是可能不接受某些认证方法；当前令牌来自它不接受的方法时，它要求从当前等级换到它能接受的等级。

## `max_age` 要的是认证事件有多新

RFC 9470 第 3 节把挑战里的 `max_age` 写成：距离上一次与该访问令牌相关的活跃认证事件，允许经过的秒数。活跃认证事件指用户响应认证提示、与授权服务器交互。这个值必须是非负整数。

OIDC Core 第 3.1.2.1 节把授权请求里的 `max_age` 定义为 Maximum Authentication Age：距离用户上次被 OP 主动认证，允许经过的秒数。若已经超过这个值，OP MUST 尝试主动重新认证用户。使用 `max_age` 时，返回的 ID Token MUST 带 `auth_time`。`max_age=0` 等价于 `prompt=login`。

两份文档用同一个参数名。挑战里的 `max_age` 由 RFC 9470 定义；授权请求里的 `max_age` 由 OIDC Core 定义。RFC 9470 第 1 节写明：客户端用挑战里的信息，把受保护资源指出的认证要求写进授权请求，做法是带上 OIDC 定义的 `acr_values` 或 `max_age`。

## 客户端收到挑战之后

RFC 9470 第 2 节假设：序列开始前，客户端已经为这个受保护资源拿到了访问令牌。规范写的步骤是：

1. 客户端带着访问令牌请求受保护资源。
2. 资源服务器判断这张令牌取得时的认证强度和/或新鲜度不够，拒绝请求，并用 `acr_values` 和 `max_age` 的组合说明要满足什么。
3. 客户端把用户代理导向授权服务器，授权请求里带上资源服务器刚才给出的 `acr_values` 和/或 `max_age`。
4. 所选授权类型需要的步骤走完，其中包括按这些值认证用户。授权服务器向客户端返回新的访问令牌。新令牌包含或引用这次认证事件的信息。
5. 客户端用新令牌重复第 1 步的请求。
6. 资源服务器确认新令牌取得时的认证满足要求，返回受保护资源。

第 4 节写明：收到带 `insufficient_user_authentication` 的挑战后，客户端 SHOULD 解析 `WWW-Authenticate` 里的 `acr_values` 和 `max_age`，若存在就用它们构造授权请求。这次请求经用户代理送到授权端点，以取得满足要求的新访问令牌。

RFC 给出的授权请求例子是：

```
https://as.example.net/authorize?client_id=s6BhdRkqt3
&response_type=code&scope=purchase&acr_values=myACR
```

以及：

```
https://as.example.net/authorize?client_id=s6BhdRkqt3
&response_type=code&scope=purchase&max_age=5
```

规范写到这里。它没有规定浏览器上出现哪一页、哪一个按钮，也没有规定用户看到哪种提示。第 8 节写明：具体部署能做到什么用户体验，取决于资源服务器和授权服务器各自的策略；约束这些策略不在本规范范围内。授权服务器可能要求用户使用多台设备，或使用满足特定安全要求的设备；这些“怎么满足某条要求”的细节，也不在本规范范围内。

第 2 节还写明：新令牌常常因为更高的认证等级取代旧令牌，但不一定如此。某次请求可能同时要求更高等级和更短有效期。规范不推荐具体的令牌缓存策略。客户端也不得靠查看访问令牌内容，来判断它对应的认证信息。

## 资源服务器怎么看到认证事件

第 2 节和第 6 节都要求资源服务器能评估取得这张访问令牌时发生的认证。本规范只写两种常见校验方式：访问令牌是 JWT，按 [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068) 校验；或者按 [RFC 7662](https://www.rfc-editor.org/rfc/rfc7662) 做 introspection。其他编码和校验方法可以由双方约定，但不在本文档范围内。

JWT 访问令牌用 `acr` 和 `auth_time` 传达这次用户认证的上下文和时间。这两个值在用户认证时确定，访问令牌续期不会改它们。introspection 响应里，RFC 9470 为同一目的定义了顶层成员 `acr` 和 `auth_time`。

第 5 节写明：遵守本规范的授权服务器，会在访问令牌里放入 `acr` 和 `auth_time`。OIDC 允许授权服务器自己决定怎么处理 ID Token 里的 `acr`；到了本规范的访问令牌，授权服务器 SHOULD 把请求的 `acr` 值当成成功完成请求的必要条件。认证满足要求时，这个值写进访问令牌；否则授权请求失败，并返回 [OpenID Connect Core Error Code unmet_authentication_requirements](https://openid.net/specs/openid-connect-unmet-authentication-requirements-1_0.html) 定义的 `unmet_authentication_requirements`。这样做，是为了避免客户端陷入循环：授权服务器不断返回资源服务器已经判定不满足要求的令牌。

第 7 节写明：授权服务器可以在 [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414) 元数据里带上 OpenID Connect Discovery 定义的 `acr_values_supported`，表示它会理解并遵守授权请求里的 `acr_values` 和 `max_age`。

## 这条挑战不是什么

它不是重新登录按钮。序列开始前，客户端已经有访问令牌。资源服务器拒绝的是这张令牌对应的认证事件不够，不是宣布用户从未登录。

它不选 MFA 方法。RFC 9470 传的是认证上下文类引用和认证事件新鲜度。用户要用哪一类因素，见 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。第 9 节写明：本文档 MUST NOT 被用来把 OAuth 定位成认证协议；认证怎么发生，仍由单独的认证层处理。

它不是条件访问策略设计。什么信号触发加验、策略怎么排优先级，见条件访问页。RFC 9470 第 3 节把资源服务器如何判断“不满足”划到范围外。

它不是网关放行。入口网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。网关放行也不等于 Step-Up 已完成，失败路径见 [网关放行不等于授权，也不等于 Step-Up 已完成](/docs/advanced-topics/gateway-pep-failure-paths/)。

它也不是零信任架构。零信任要身份、设备信号、PE / PA / PEP 和持续评估，见零信任页。

Keycloak 上按角色、IP 和场景做条件 OTP 与 Step-Up，见 [Keycloak 条件认证与 Step-Up 实战 — 按角色/IP/场景分级认证](/docs/solution-blogs/keycloak-conditional-step-up-auth/)。那篇是可复现配置，不替代本页的挑战边界。

## 参考规范

- [RFC 9470 OAuth 2.0 Step Up Authentication Challenge Protocol](https://www.rfc-editor.org/rfc/rfc9470)
- [RFC 6750 The OAuth 2.0 Authorization Framework: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [RFC 9068 JSON Web Token (JWT) Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068)
- [RFC 7662 OAuth 2.0 Token Introspection](https://www.rfc-editor.org/rfc/rfc7662)
- [OpenID Connect Core Error Code unmet_authentication_requirements](https://openid.net/specs/openid-connect-unmet-authentication-requirements-1_0.html)

## 本页停在哪

本页停在 RFC 9470 的认证不足挑战，以及 `acr_values`、`max_age` 各自表达什么。按信号决定要不要加验，见条件访问页。零信任架构见零信任页。下一页读 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。
