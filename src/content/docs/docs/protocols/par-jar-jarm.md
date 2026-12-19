---
title: "PAR 改授权请求投递，JAR 签请求，JARM 封装响应"
description: "PAR 改变授权请求怎么送达，JAR 把请求参数放进签名并可加密的 Request Object，JARM 把授权响应参数装进 JWT。本页划清三者各自改什么、不改什么。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 33
---

PAR 改的是授权请求怎么送到授权服务器。JAR 把授权请求参数放进签名、并可选加密的 Request Object。JARM 改的是授权响应怎么返回：响应参数装进 JWT。三者可以叠在同一次授权里，但各自只动一段消息。

[RFC 6749](https://www.rfc-editor.org/rfc/rfc6749)（2012 年 10 月，Standards Track）的授权请求，通常把 `response_type`、`client_id`、`redirect_uri`、`scope`、`state` 放进浏览器跳转的 query。授权成功后，`code` 和 `state` 再经 redirect 回到客户端。授权码流程和 PKCE 见 [OAuth 2.0 授权码流程与 PKCE](/docs/protocols/oauth2-authorization-code-pkce/)。OpenID Connect 在这之上加了认证，见 [OpenID Connect](/docs/protocols/openid-connect/)。

[RFC 9126](https://www.rfc-editor.org/rfc/rfc9126.html) 标题是 *OAuth 2.0 Pushed Authorization Requests*，2021 年 9 月发布，Standards Track。[RFC 9101](https://www.rfc-editor.org/rfc/rfc9101.html) 标题是 *The OAuth 2.0 Authorization Framework: JWT-Secured Authorization Request (JAR)*，2021 年 8 月发布，Standards Track。JARM 不是 RFC。OpenID Foundation 把 *JWT Secured Authorization Response Mode for OAuth 2.0 (JARM)* 列在 Final Specifications；当前文本是 2025 年 8 月的 incorporating errata set 1，见 [oauth-v2-jarm.html](https://openid.net/specs/oauth-v2-jarm.html)。2022 年 11 月的 Final 文本仍在 [oauth-v2-jarm-final.html](https://openid.net/specs/oauth-v2-jarm-final.html)。

Keycloak 上怎么开 PAR、报错怎么分、哪些客户端会断，见 [Keycloak PAR 实战](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)。本页不写产品配置。

## PAR 只改授权请求的投递方式

RFC 9126 给授权服务器加了一个 PAR 端点。客户端用 HTTPS `POST`，以 `application/x-www-form-urlencoded` 把授权请求参数直接推到这个端点。端点 URL 必须是 `https`。客户端认证规则和 token 端点一样。推送成功后，服务器返回 `201`，正文里有 `request_uri` 和 `expires_in`。浏览器随后只带 `client_id` 和这个 `request_uri` 去授权端点。

RFC 9126 §1.1 的例子里，普通授权请求是：

```
GET /authorize?response_type=code
 &client_id=CLIENT1234&state=duk681S8n00GsJpe7n9boxdzen
 &redirect_uri=https%3A%2F%2Fclient.example.org%2Fcb HTTP/1.1
Host: as.example.com
```

改成 PAR 之后，客户端先直接 POST 到 PAR 端点，再让浏览器发：

```
GET /authorize?client_id=CLIENT1234
 &request_uri=urn%3Aexample%3Abwc4JK-ESC0w8acc191e-Y1LTC2 HTTP/1.1
Host: as.example.com
```

`request_uri` 必须绑定到推送该请求的客户端，并且要有密码学强随机部分。客户端必须只用一次；服务器 SHOULD 按一次性处理，但 MAY 容忍用户刷新浏览器带来的重复请求。过期的 `request_uri` 必须拒绝。PAR 请求里 MUST NOT 带 `request_uri`。

授权服务器可以在用户看到登录页之前就校验 `redirect_uri`、scope 和客户端身份。这是投递方式变了之后的结果：参数先走客户端到授权服务器的直连，不再先经浏览器。

PAR 本身不签名授权请求。RFC 9126 写明：需要密码学上可确认的不可否认时，要把 RFC 9101 的 Request Object 和 PAR 一起用。PAR 端点 MAY 接受 `request` 参数；不带 `request` 的普通表单参数，仍然是合法 PAR。

PAR 也不替代 PKCE。RFC 9126 §7.5 写的是 `request_uri` 互换：攻击者可以把一次授权里的 `request_uri` 换到另一次请求里。规范要求客户端 SHOULD 使用 PKCE、唯一的 `state`，或 OIDC 的 `nonce`。PKCE 管的是授权码被截获之后能不能兑换；PAR 管的是授权请求参数怎么送出去。两段攻击面不同。

元数据里，`pushed_authorization_request_endpoint` 表示可以用 PAR。`require_pushed_authorization_requests` 为 true 时，服务器或该客户端只接受 PAR。省略时默认 false。

## JAR 把请求参数放进 Request Object

RFC 9101 的 Request Object 是一个 JWT。Claims Set 里是 JSON 编码的授权请求参数。它必须是 JWS 签名，或者先签名再用 JWE 加密。只加密、不签名，不是这份 RFC 允许的形态。

客户端可以用 `request` 按值传递，也可以用 `request_uri` 按引用传递。两者不得同时出现。授权请求里的 `client_id` 必须和 Request Object 里的 `client_id` 一致。支持 JAR 的授权服务器 MUST 只使用 Request Object 里的参数，即使 query 里还有同名参数。

RFC 9101 §4 给出的 Claims 例子：

```json
{
 "iss": "s6BhdRkqt3",
 "aud": "https://server.example.com",
 "response_type": "code id_token",
 "client_id": "s6BhdRkqt3",
 "redirect_uri": "https://client.example.org/cb",
 "scope": "openid",
 "state": "af0ifjsldkj",
 "nonce": "n-0S6_WzA2Mj",
 "max_age": 86400
}
```

按值传递时，这个 JWT 仍然走浏览器 URL：

```
GET /authz?client_id=s6BhdRkqt3&request=eyJhbG..AlMGzw HTTP/1.1
Host: server.example.com
```

签名能让授权服务器核对参数有没有被改、是谁签的。参数本身还在 URL 里。要让参数离开浏览器地址栏，部署还得用 `request_uri`，或者用 PAR 把 Request Object 推到后通道。即使走了 `request_uri`，若对象里有敏感参数，RFC 9101 §11.2.1 仍建议用 JWE 加密。

JAR 不改授权响应。RFC 9101 §7 写明：授权服务器响应仍按 RFC 6749 §4 创建和发送。

如果客户端和服务器没有锁定到必须使用 JAR，攻击者可以退回 RFC 6749 的普通 query 请求，绕开 Request Object。RFC 9101 §10.5 用 `require_signed_request_object` 堵这条降级路。默认值是 false。

OpenID Connect Core 1.0（Final，incorporating errata set 2，2023-12-15）第 6 节已经有 `request` 和 `request_uri`。依赖方 / RP 可以把认证请求交给身份提供方 / IdP。OIDC Core 允许 Request Object 不签名（`alg` 为 `none`），也允许只加密不签名。RFC 9101 把 OAuth 这一层收成必须签名。两份文本不要混用。

## JARM 把授权响应装进 JWT

JARM 定义的是授权响应的编码方式。客户端请求用 JWT 传回授权响应参数。签名提供完整性、发送方认证、受众限制，并帮助发现 mix-up。加密是可选的，用来保护响应参数的值。它可以和任何 response type 一起用。

JWT 里必须有 `iss`、`aud`、`exp`，以及该 response type 的响应参数，错误响应也一样。`aud` 是客户端的 `client_id`。规范建议 JWT 最长 10 分钟。响应 JWT 要么只签名，要么先签名再加密。`alg` 为 `none` 必须拒绝。

规范给出的 `code` 成功响应 Claims：

```json
{
   "iss":"https://accounts.example.com",
   "aud":"s6BhdRkqt3",
   "exp":1311281970,
   "code":"PyyFaux2o7Q0YfXBU32jhw.5FXSQpvr8akv9CeRDSd0QA",
   "state":"S8NJ7uqk5fY4EjNvP_G_FtyJu6pUsvH9jsYni9dMAJw"
}
```

`response_mode` 决定这个 JWT 怎么送到客户端：

| `response_mode` | JWT 怎么到客户端 |
|-----------------|-------------------|
| `query.jwt` | 放进 redirect URI 的 query，参数名是 `response` |
| `fragment.jwt` | 放进 redirect URI 的 fragment |
| `form_post.jwt` | 用 HTML form POST 到 `redirect_uri` |
| `jwt` | 按 response type 选默认编码：`code` 用 `query.jwt`；`token` 以及 Multiple Response Types 里除 `none` 以外的类型用 `fragment.jwt` |

`query.jwt` 不得和带 `token` 或 `id_token` 的 response type 一起用，除非响应 JWT 已加密。否则令牌会漏进 URL。

客户端必须先核对 `iss`、`aud`、`exp` 和签名，全部通过之后才能处理 `code` 这类授权参数。

JARM 不保护授权请求。它不定义 PAR 端点，也不定义 Request Object。规范 §5.4 写明：即使响应加了密，仍然需要 PKCE 这类机制。加密响应不取消授权码被截获后的兑换风险。

## 三者怎么叠在一次授权里

一次授权可以同时用三者，也可以只用其中一项。

客户端先用 PAR 把授权请求推到授权服务器。这步可以推普通表单参数，也可以按 RFC 9126 §3 推一个 JAR Request Object。若推的是 Request Object，签名和加密规则跟 RFC 9101；除客户端认证参数和 `request` 之外，授权请求参数必须出现在 JWT Claims 里。服务器返回 `request_uri` 之后，浏览器只带 `client_id` 和 `request_uri`。用户完成登录和授权之后，若客户端要求了 JARM，授权服务器把 `code`、`state` 等响应参数放进 JWT，再按 `response_mode` 送回客户端。

只开 PAR：请求参数可以离开浏览器 URL，但请求没有客户端签名，响应仍可以是普通 `code` + `state`。只开 JAR 并按值传 `request`：请求有签名，参数仍在 URL 里。只开 JARM：响应有签名，请求仍可以是 RFC 6749 的 query。

三者都不替代 PKCE。也都不替代 token 端点上的客户端认证。

## 何时不用

下面这些场景，不该把 PAR、JAR、JARM 当成答案。

- 只需要防授权码被截获后兑换。用 PKCE，见 [OAuth 2.0 授权码流程与 PKCE](/docs/protocols/oauth2-authorization-code-pkce/)。
- 客户端库不会走 PAR 端点。服务器单方面强制 PAR，这些客户端会在授权端点失败。哪些 Keycloak 集成方还不支持，见 [Keycloak PAR 实战](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)。
- 需要的是响应侧的完整性和受众限制。那是 JARM，不是再签一次请求。
- 需要的是请求参数离开浏览器 URL。只把 JAR 按值放进 `request`，参数还在 URL 里。
- 没有前端授权请求的流程，例如 client credentials。PAR、JAR、JARM 都不参与。

## 参考规范

- [RFC 6749 The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)
- [RFC 9101 JWT-Secured Authorization Request (JAR)](https://www.rfc-editor.org/rfc/rfc9101.html)
- [RFC 9126 OAuth 2.0 Pushed Authorization Requests](https://www.rfc-editor.org/rfc/rfc9126.html)
- [JWT Secured Authorization Response Mode for OAuth 2.0 (JARM)](https://openid.net/specs/oauth-v2-jarm.html)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [RFC 7636 PKCE](https://www.rfc-editor.org/rfc/rfc7636)
- [OpenID Foundation specifications](https://openid.net/developers/specs/)

## 本页停在哪

本页停在 PAR、JAR、JARM 各自改哪一段消息，以及三者怎么组合、各自不做什么。本页不写 Keycloak 开关、报错串和回滚。下一页读 [Keycloak PAR 实战](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)。
