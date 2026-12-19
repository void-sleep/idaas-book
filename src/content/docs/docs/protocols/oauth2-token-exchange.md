---
title: "Token Exchange 用已有令牌换受众与 scope"
description: "RFC 8693 Token Exchange 用已有安全令牌换新令牌，通常改 audience 或 scope。delegation 保留 actor；它不替代授权码、PKCE、client credentials 或 refresh。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 34
---

Token Exchange 用一张已经持有的安全令牌，向授权服务器换一张新令牌。常见用法是改 `audience` 或 `scope`，让下游服务只接受给它用的那张令牌。它不是一次新的用户登录。

[RFC 8693](https://www.rfc-editor.org/rfc/rfc8693.html) 标题是 *OAuth 2.0 Token Exchange*，2020 年 1 月发布，Standards Track。摘要写明：这份规范定义一套基于 HTTP 和 JSON 的 Security Token Service（STS）协议，让客户端向 OAuth 2.0 授权服务器请求并取得安全令牌，包括带 impersonation 和 delegation 语义的令牌。

授权码流程和 PKCE 见 [OAuth 2.0 授权码流程与 PKCE](/docs/protocols/oauth2-authorization-code-pkce/)。各种 grant type 怎么选，见 [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)。Keycloak 上 V1 / V2 开关、报错串和回滚，见 [Keycloak Token Exchange 实战](/docs/solution-blogs/keycloak-token-exchange/)。本页不写产品配置。

## Token Exchange 是什么

RFC 8693 给 token 端点加了一个扩展 grant type。客户端用 HTTPS `POST`，以 `application/x-www-form-urlencoded` 提交请求。`grant_type` 必须是 `urn:ietf:params:oauth:grant-type:token-exchange`。

发起这次请求的一方，在这次交互里就是 client。RFC 8693 §1 写明：这不把用法限制在传统 OAuth 客户端。资源服务器也可以临时扮演 client，把自己收到的 access token 换成适合调用后端的新令牌。新令牌可以是受众更窄的 access token，也可以是另一种令牌。

请求里必须带两个参数：

- `subject_token`：代表「以谁的身份请求」的安全令牌。通常，这张令牌的 subject 也会成为新令牌的 subject。
- `subject_token_type`：标明 `subject_token` 的类型，值是 URI。

其余参数按需要带：

| 参数 | 规范要求 | 作用 |
|------|----------|------|
| `actor_token` | 可选 | 代表当前行动方的安全令牌。通常是被授权代表 subject 行事的那一方 |
| `actor_token_type` | 有 `actor_token` 时必须带；没有则不得带 | 标明 `actor_token` 的类型 |
| `requested_token_type` | 可选 | 希望换出的令牌类型。不写时，由授权服务器决定 |
| `resource` | 可选，可多值 | 目标服务的绝对 URI，通常是 https URL。不得带 fragment |
| `audience` | 可选，可多值 | 目标服务的逻辑名，例如 OAuth `client_id` |
| `scope` | 可选 | 空格分隔、区分大小写的权限列表 |

`resource` 和 `audience` 都在指目标服务：前者给位置，后者给双方都认得的名字。两者可以一起用。RFC 8693 §2.1.1 把这种请求的语义写成：客户端要一张带有所请求 scope、并且能在所有目标服务上使用的令牌。目标服务要得越多，请求越容易被拒。

令牌类型标识是 URI。RFC 8693 §3 定义了这些值：

- `urn:ietf:params:oauth:token-type:access_token`
- `urn:ietf:params:oauth:token-type:refresh_token`
- `urn:ietf:params:oauth:token-type:id_token`
- `urn:ietf:params:oauth:token-type:saml1`
- `urn:ietf:params:oauth:token-type:saml2`

`urn:ietf:params:oauth:token-type:jwt` 来自 JWT 规范，表示这张令牌本身是 JWT。access token 是授权决策，JWT 是格式。两者不是同一件事。

客户端认证沿用 OAuth 2.0 原有机制。允不允许不认证的客户端，是部署决定。RFC 8693 §2.1 写明：省掉客户端认证，拿到被窃令牌的人就能再换出别的令牌。

## Token Exchange 不是什么

它不发起一次新的用户登录。请求里没有授权码，也没有 PKCE。用户要先用授权码流程或其他登录方式拿到原始令牌，然后才谈得上换手。

它不是 client credentials。client credentials 用客户端自己的身份换令牌，请求里没有 `subject_token`。Token Exchange 的输入是一张已有令牌，通常还保留那张令牌的 subject。

它不是 token introspection。[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662) 问的是一张令牌是否有效、里面有什么。Token Exchange 签发一张新令牌。RFC 8693 把 `act` 和 `may_act` 也定义成 introspection 响应里的参数，那是为了表示委托关系，不是把换手改成查询。

它不是 refresh。refresh grant 用 refresh token 给同一客户端换新的 access token。Token Exchange 是另一个 grant type。RFC 8693 §2.2.1 写明：把一张临时凭据换成另一张临时凭据时，通常不会下发 refresh token。响应里可以出现 `refresh_token`，那也不把这次请求变成 refresh。

换手本身也不作废原令牌。RFC 8693 §2.1 写明：除非该令牌类型本身是一次性的，否则换手不影响 `subject_token` 和 `actor_token` 的有效性。输入令牌续期，也不会自动反映到输出令牌上。要不要传播吊销，规范留给实现和部署。

RFC 8693 §1 还把令牌自身的语法、语义、签名、加密，以及要不要 proof-of-possession，划到本规范之外。持有证明见 [OAuth 2.0 DPoP](/docs/protocols/oauth2-dpop/)。

## 响应里的新令牌放在 `access_token`

成功时，授权服务器返回 HTTP 200，正文是 JSON。必须有这些字段：

- `access_token`：新签发的安全令牌。名字是历史原因。RFC 8693 §2.2.1 写明：这张令牌不一定是 OAuth access token。
- `issued_token_type`：新令牌的类型 URI。
- `token_type`：怎么使用这张令牌。若新令牌不是、也不能当 access token 用，值是 `N_A`。

`expires_in` 是 RECOMMENDED。`scope` 在签发范围与请求一致时可以省略，否则必须返回。`refresh_token` 可选。

失败时，若请求本身无效，或 `subject_token` / `actor_token` 无效、或被策略拒绝，授权服务器 MUST 按 RFC 6749 §5.2 返回错误，并且 `error` MUST 是 `invalid_request`。若服务器不愿意或不能为 `resource` / `audience` 指定的目标签发令牌，SHOULD 使用 `invalid_target`。

RFC 8693 §2.3 的例子里，资源服务器把收到的 access token 换成调用后端的新令牌：

```
POST /as/token.oauth2 HTTP/1.1
Host: as.example.com
Authorization: Basic cnMwODpsb25nLXNlY3VyZS1yYW5kb20tc2VjcmV0
Content-Type: application/x-www-form-urlencoded

grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Atoken-exchange
&resource=https%3A%2F%2Fbackend.example.com%2Fapi
&subject_token=accVkjcJyb4BWCxGsndESCJQbdFMogUC5PbRDqceLTC
&subject_token_type=
 urn%3Aietf%3Aparams%3Aoauth%3Atoken-type%3Aaccess_token
```

对应的成功响应是：

```json
{
 "access_token":"eyJhbGciOiJFUzI1NiIsImtpZCI6IjllciJ9.eyJhdWQiOiJodHRwczovL2JhY2tlbmQuZXhhbXBsZS5jb20iLCJpc3MiOiJodHRwczovL2FzLmV4YW1wbGUuY29tIiwiZXhwIjoxNDQxOTE3NTkzLCJpYXQiOjE0NDE5MTc1MzMsInN1YiI6ImJkY0BleGFtcGxlLmNvbSIsInNjb3BlIjoiYXBpIn0.40y3ZgQedw6rxf59WlwHDD9jryFOr0_Wh3CGozQBihNBhnXEQgU85AI9x3KmsPottVMLPIWvmDCMy5-kdXjwhw",
 "issued_token_type":
     "urn:ietf:params:oauth:token-type:access_token",
 "token_type":"Bearer",
 "expires_in":60
}
```

这个例子里的新令牌恰好是 JWT，但客户端不需要知道这一点。`issued_token_type` 只声明它是 access token。

## impersonation 和 delegation 不是同一件事

RFC 8693 §1.1 把两种语义分开。

impersonation：主体 A 冒用主体 B。在这张令牌授予的权利范围内，接收方看到的就是 B。A 和 B 无法区分。身份系统里的某些成员可能知道正在冒用，但规范不要求接收方知道。

delegation：A 仍然有自己的身份。B 把部分权利委托给 A，动作是 A 代表 B 做的。接收方应该看得出当前 actor 是谁。

请求里只有 `subject_token`、没有 `actor_token` 时，RFC 8693 附录 A.1 写明：delegation 不可能发生。那个例子换出的令牌仍然以原 subject 为 `sub`，客户端因此能在目标服务上以该 subject 的身份行事。

要表示 delegation，请求通常同时带 `subject_token` 和 `actor_token`。前者是被代表的一方，后者是行动方。授权服务器可以签发同时包含双方信息的 composite token。签不签这种令牌，由服务器和策略决定。

JWT 里用 `act` 标出当前 actor。`act` 是 JSON 对象，里面是识别 actor 的 claims。多次委托可以嵌套 `act`：最外层是当前 actor，更深的是此前的 actor。做访问控制时，消费方 MUST 只看顶层 claims 和当前 actor；嵌套的旧 actor 只是历史记录。

`may_act` 声明某一方有权成为 actor，代表这张令牌的 subject 行事。授权服务器可以用 `subject_token` 里的 `may_act`，判断当前 client 或 `actor_token` 所指的一方，能不能做这次 delegation 或 impersonation。

RFC 8693 附录 A.2 的 delegation 例子里，签出的 JWT 是：

```json
{
  "aud":"urn:example:cooperation-context",
  "iss":"https://as.example.com",
  "exp":1441913610,
  "scope":"status feed",
  "sub":"user@example.net",
  "act":
  {
    "sub":"admin@example.net"
  }
}
```

`sub` 仍是被代表的用户。`act.sub` 是当前 actor。这就是 delegation 和 impersonation 在令牌里的差别：前者把 actor 留在令牌里。

主体直接代表自己行事时，两种语义都不适用。

## 何时不用

下面这些场景，不该把 Token Exchange 当成答案。

- 用户还没有登录，或需要重新取得用户授权。走授权码流程和 PKCE。
- 没有用户，服务只代表自己调用。用 client credentials。
- 只想知道一张令牌还有效没有。用 introspection，或本地验 JWT。
- 同一客户端的 access token 过期了，只想续一张。用 refresh token grant。
- 需要的是令牌绑定到持有者密钥。RFC 8693 不规定 proof-of-possession。
- 需要的是授权决策本身。Token Exchange 换的是令牌，不替代 [AuthZEN](/docs/protocols/authzen/) 这类授权询问。

## 参考规范

- [RFC 8693 OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html)
- [RFC 6749 The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)
- [RFC 7662 OAuth 2.0 Token Introspection](https://www.rfc-editor.org/rfc/rfc7662)
- [RFC 7519 JSON Web Token (JWT)](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 6750 Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)

## 本页停在哪

本页停在 RFC 8693 的换手模型、请求与响应参数，以及 impersonation 与 delegation 的区别。本页不写 Keycloak 的 V1 / V2 开关、报错串和回滚。下一页读 [Keycloak Token Exchange 实战](/docs/solution-blogs/keycloak-token-exchange/)。
