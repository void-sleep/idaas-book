---
title: "SSF 传递安全事件，CAEP 不代替会话吊销"
description: "OpenID SSF 在 Transmitter 和 Receiver 之间传递 SET 安全事件；CAEP 是其上的连续访问评估事件配置。本页划清它和会话吊销、RFC 7009 令牌吊销、零信任持续评估以及微软 CAE 的边界。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 32
---

OpenID Shared Signals Framework（SSF）让协作的两方交换安全信号和事件。Continuous Access Evaluation Profile（CAEP）是这个框架上的一组事件类型，用来把会话、凭据、设备合规、风险等级的变化告诉对方。收到事件之后，接收方自己决定要不要收窄访问。

规范页把三份文本列在 Final Specifications：[SSF 1.0](https://openid.net/specs/openid-sharedsignals-framework-1_0-final.html)、[CAEP 1.0](https://openid.net/specs/openid-caep-1_0-final.html)、[RISC 1.0](https://openid.net/specs/openid-risc-1_0-final.html)。见 [Shared Signals 规范页](https://openid.net/wg/sharedsignals/specifications/)。三份 Final 文本的发布日期都是 2025-08-29。

会话和 Token 怎么创建、刷新、吊销，见 [IAM 会话管理](/docs/advanced-topics/iam-session-management/)。登录后持续看访问条件，见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。

## SSF 是什么

SSF 1.0 的摘要写明：它让协作对等方分享信号和事件，并支撑 RISC 和 CAEP 这类应用。规范定义的是事件怎么装进 Security Event Token（SET）、主体怎么标识、Transmitter 配置怎么发现，以及 Event Stream 怎么管理。

发事件的一方叫 Transmitter，收事件的一方叫 Receiver。身份提供方 / IdP 可以当 Transmitter，依赖方 / RP 可以当 Receiver。规范没有把这两个角色绑死在 IdP 和 RP 上。主体可以是人、机器主体、设备、租户、组织单元或组。

SET 是 [RFC 8417](https://www.rfc-editor.org/rfc/rfc8417) 定义的 JWT。RFC 8417 是 2018 年 7 月的 Standards Track。它把 SET 写成签发方对某个主体的事实陈述，并写明安全事件不是命令。收到 SET 的一方验证、解释，再决定自己做什么。

RFC 8417 要求 SET 带 `iss`、`iat`、`jti`；`aud` 是 RECOMMENDED；`exp` 不推荐使用。SSF 在此之上加了更硬的限制：

- SET 必须显式标类型。
- 顶层不得出现 JWT 的 `sub`。主体写在 `sub_id`。
- 不得使用 `exp`。
- `events` 里通常只放一个事件。

`sub_id` 可以是简单主体，也可以是 `format` 为 `complex` 的组合主体，例如同时带上用户和设备。主体标识格式见 [RFC 9493](https://www.rfc-editor.org/rfc/rfc9493)。SSF 另外定义了 `jwt_id`、`saml_assertion_id`、`ip-addresses`。

事件怎么送到对方，SSF 只规定两种 HTTP 方法：

| 交付方法 | `method` | 规范 |
|----------|----------|------|
| Push | `urn:ietf:rfc:8935` | [RFC 8935](https://www.rfc-editor.org/rfc/rfc8935)，Transmitter 向 Receiver 的 `endpoint_url` 做 HTTP POST |
| Poll | `urn:ietf:rfc:8936` | [RFC 8936](https://www.rfc-editor.org/rfc/rfc8936)，Receiver 向 Transmitter 的 `endpoint_url` 轮询 |

支持发现的 Transmitter，把配置文档放在 Issuer 对应的 `/.well-known/ssf-configuration`。Issuer 带路径时，把这段 well-known 插在 host 和 path 之间。旧 RISC Transmitter 可以继续用 `/risc-configuration`。管理 API 用来创建流、查状态、加减主体、触发验证事件。规范写明：实现管理 API 是 OPTIONAL，但是 RECOMMENDED。

## CAEP 是什么

CAEP 1.0 的摘要写明：它定义一组符合 SSF 的事件类型。Transmitter 用这些事件持续更新对方；Receiver 可以据此收窄对共享用户、设备、会话和应用的访问。

CAEP 事件类型的基础 URI 是 `https://schemas.openid.net/secevent/caep/event-type/`。Final 文本定义了这些类型：

| 事件 | URI 后缀 | 规范在说什么 |
|------|----------|----------------|
| Session Revoked | `session-revoked` | 主体指向的会话已被吊销 |
| Token Claims Change | `token-claims-change` | 某个令牌里的声明变了 |
| Credential Change | `credential-change` | 凭据被创建、更新、吊销或删除 |
| Assurance Level Change | `assurance-level-change` | 登录后认证方法或保证等级变了 |
| Device Compliance Change | `device-compliance-change` | 设备合规状态在 `compliant` 和 `not-compliant` 之间变化 |
| Session Established | `session-established` | Transmitter 为该主体建了新会话 |
| Session Presented | `session-presented` | Transmitter 在某一时刻观察到该会话仍在 |
| Risk Level Change | `risk-level-change` | 主体的风险等级变成 `LOW`、`MEDIUM` 或 `HIGH` |

`credential-change` 的 `credential_type` 包括 `password`、`fido2-platform`、`fido2-roaming` 等。通行密钥 / Passkey 若作为 FIDO2 凭据登记或删除，可以落在这个事件里。事件本身不登记通行密钥，也不替代 WebAuthn。

CAEP 规定事件里可以带 `event_timestamp`、`initiating_entity`、`reason_admin`、`reason_user`。它不规定 Receiver 收到 `session-revoked` 之后必须立即清掉本地会话。SSF 写明：每次部署可以自己定义事件处理行为，从只作信息输入，到强制执行。

## 和 RISC 的边界

RISC（Risk Incident Sharing and Coordination）也是 SSF 上的事件配置。它的事件面向账户风险协同：账户禁用、账户删除、凭据泄露、标识符变更、恢复信息变化等。基础 URI 是 `https://schemas.openid.net/secevent/risc/event-type/`。

RISC Final 文本把 `sessions-revoked` 标为已弃用。新实现必须改用 CAEP 的 `session-revoked`。账户被禁用和会话被吊销也不是同一件事：前者是 RISC 的 `account-disabled`，后者是 CAEP 的 `session-revoked`。

CAEP Interoperability Profile 在规范页上仍是 Implementer's Draft。本页不把它当成 Final。

## 一条 `session-revoked` 怎么走

下面这份 SET 载荷来自 CAEP 1.0 的示例。它声明：这个不透明会话标识已经被吊销。

```json
{
    "iss": "https://idp.example.com/123456789/",
    "jti": "24c63fb56e5a2d77a6b512616ca9fa24",
    "iat": 1615305159,
    "aud": "https://sp.example.com/caep",
    "txn": "8675309",
    "sub_id": {
        "format": "opaque",
        "id": "dMTlD|1600802906337.16|16008.16"
    },
    "events": {
        "https://schemas.openid.net/secevent/caep/event-type/session-revoked": {
            "event_timestamp": 1615304991
        }
    }
}
```

这份事件只说明会话已被吊销。Receiver 验过签名、`iss`、`aud` 之后，才能决定要不要清掉自己的本地会话。已经签出去、仍在 `exp` 内的 JWT Access Token，不会因为这份 SET 自动失效。本地验签也不会自动看到这条事件，见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。

## 和会话吊销的边界

会话吊销是在持有会话的那一方把会话状态改成无效。用户登出、管理员在控制台里 Revoke、改密后按策略清掉 Session，都是这件事。怎么做，见 [IAM 会话管理](/docs/advanced-topics/iam-session-management/)。

CAEP 的 `session-revoked` 是在会话已经被吊销之后，把这个事实告诉其他 Receiver。发出这条事件，不等于对方的应用会话已经消失。对方没有订阅、没有处理，或者处理失败，本地会话还在。

OIDC Back-Channel Logout 也会通知应用清会话。它是登出协议，不是 SSF Event Stream。RFC 8417 用 Logout Token 当 SET 例子，那份例子带顶层 `sub`。SSF SET 不得带顶层 `sub`。单点登出怎么传播，见 [单点登录](/docs/core-capabilities/sso-single-sign-on/)。

## 和令牌吊销的边界

[RFC 7009](https://www.rfc-editor.org/rfc/rfc7009) 是 2013 年 8 月的 Standards Track。它给授权服务器加了一个吊销端点：客户端用 HTTPS POST 提交 `token`，服务器把这枚令牌作废；若吊销的是 Refresh Token，服务器 SHOULD 同时作废同一授权下的 Access Token。这是客户端主动说「这枚令牌不再需要」。

SSF / CAEP 不提供这个端点，也不替代它。一条 `session-revoked` 或 `credential-change` 事件，不会自动调用 RFC 7009。授权服务器要不要在收到风险信号后再去吊销令牌，是部署策略。资源服务器若只在本地验 JWT Access Token 的签名，通常要等到过期，或者另走 Introspection，才能看到吊销结果。

## 和持续访问评估、微软 CAE 的边界

持续访问评估是一种做法：登录之后，还要根据会话、设备、网络、风险变化重新判断还能不能继续访问。零信任把这件事写成持续验证，见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。这种做法可以用短 Token、Introspection、策略引擎或事件通知来落地。它不等于已经实现了 SSF。

CAEP 是 OpenID 为这种做法准备的事件配置。它规定事件类型和字段，不规定评估算法，也不规定收到事件后必须拒绝访问。

微软产品文档把自己的能力叫做 continuous access evaluation（CAE），并写明它基于 OpenID CAEP。见 [Microsoft Entra continuous access evaluation](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation)。CAE 是产品名，CAEP 是 OpenID 配置名。SSO 页里的「连续访问评估（CAE）」指的是登录后继续看访问条件，见 [单点登录](/docs/core-capabilities/sso-single-sign-on/)。那一节不是在定义 OpenID CAEP。

授权决策怎么问，见 [AuthZEN](/docs/protocols/authzen/)。AuthZEN 让 PEP 向 PDP 问一次允许还是拒绝。CAEP 事件可以成为这次询问的输入，但事件本身不是授权决策。

## 何时不用

下面这些场景，不该把 SSF / CAEP 当成答案。

- 只需要在本地销毁一个会话，没有第二方需要知道。直接做会话吊销。
- 客户端要作废自己持有的 Access Token 或 Refresh Token。走 RFC 7009。
- 应用要在登出时收到通知。先看 OIDC Back-Channel Logout，不要把登出协议和 SSF 混成一套。
- 对方不能验 SET、不能处理事件，或者双方没有可信的事件流。发事件不会改变对方的访问。
- 需要的是一次授权决策。那是 AuthZEN 或本地策略，不是事件总线。

Keycloak 把 SSF Transmitter 标成 experimental，并写明不要用于生产。见 [Keycloak Shared Signals Framework](https://www.keycloak.org/securing-apps/ssf-support)。本页不写它的部署步骤。

## 参考规范

- [OpenID Shared Signals Framework Specification 1.0](https://openid.net/specs/openid-sharedsignals-framework-1_0-final.html)
- [OpenID Continuous Access Evaluation Profile 1.0](https://openid.net/specs/openid-caep-1_0-final.html)
- [OpenID RISC Profile Specification 1.0](https://openid.net/specs/openid-risc-1_0-final.html)
- [Shared Signals Specifications](https://openid.net/wg/sharedsignals/specifications/)
- [RFC 8417 Security Event Token (SET)](https://www.rfc-editor.org/rfc/rfc8417)
- [RFC 9493 Subject Identifiers for Security Event Tokens](https://www.rfc-editor.org/rfc/rfc9493)
- [RFC 8935 Push-Based SET Delivery Using HTTP](https://www.rfc-editor.org/rfc/rfc8935)
- [RFC 8936 Poll-Based SET Delivery Using HTTP](https://www.rfc-editor.org/rfc/rfc8936)
- [RFC 7009 OAuth 2.0 Token Revocation](https://www.rfc-editor.org/rfc/rfc7009)
- [RFC 8615 Well-Known URIs](https://www.rfc-editor.org/rfc/rfc8615)

## 本页停在哪

本页停在 SSF 的事件传递模型、CAEP 事件类型，以及它们和会话吊销、RFC 7009 令牌吊销、持续访问评估、微软 CAE 的边界。本页不写某一家 Transmitter 的配置。下一页读 [IAM 会话管理](/docs/advanced-topics/iam-session-management/)。
