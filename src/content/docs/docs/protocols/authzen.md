---
title: "AuthZEN 用标准接口询问授权决策"
description: "OpenID AuthZEN Authorization API 让 PEP 向 PDP 询问一次授权决策。RBAC、ABAC、ReBAC 是授权模型；OPA 是策略引擎。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 31
---

AuthZEN 是 OpenID Foundation 的工作组。它的 Authorization API 1.0 规定策略执行点（PEP）如何向策略决策点（PDP）询问一次授权决策。规范文本见 [Authorization API 1.0](https://openid.net/specs/authorization-api-1_0.html)。工作组规范页写明：这份文档已于 2026 年 1 月批准为 OpenID Final Specification。见 [AuthZEN 规范页](https://openid.net/wg/authzen/specifications/)。OpenID Foundation 于 2026-01-12 发布批准公告，见 [Authorization API 1.0 Final Specification Approved](https://openid.net/authorization-api-1-0-final-specification-approved/)。正式文本的日期是 2026-01-11。

工作组页写明：AuthZEN 的目标是 PDP 与 PEP 之间的通信格式，工作范围不包括再定义一套授权架构或运行时策略语言。见 [AuthZEN Working Group](https://openid.net/wg/authzen/)。

权限怎么建模，见 [IAM RBAC、ABAC、ReBAC 授权模型](/docs/advanced-topics/authorization-models/)。认证和授权的区别见 [认证与授权](/docs/fundamentals/authentication-vs-authorization/)。

## AuthZEN 是什么

规范摘要写明：Authorization API 让 PDP 和 PEP 交换授权请求和决策，双方不需要知道对方内部怎么实现。API 由 PDP 提供，由 PEP 调用。

规范把实现这份 API 的服务叫做 PDP。PDP 的策略语言、架构和状态管理超出这份规范的范围。调用这份 API 的客户端叫做 PEP。调用方也可以用 Search API 查「这个主体能对哪些资源做这个动作」，不只用于执行单次放行。

信息模型有五个对象：

- Subject：被询问的用户或机器主体。必须有 `type` 和 `id`。
- Resource：访问目标。同样必须有 `type` 和 `id`。
- Action：打算做的操作。必须有 `name`。
- Context：可选的环境属性，例如时间。
- Decision：评估结果。`decision` 是布尔值。`true` 表示允许；`false` 表示拒绝，PEP 不得放行。

规范给出的单次评估请求例子：

```json
{
  "subject": {
    "type": "user",
    "id": "alice@example.com"
  },
  "resource": {
    "type": "account",
    "id": "123"
  },
  "action": {
    "name": "can_read",
    "properties": {
      "method": "GET"
    }
  },
  "context": {
    "time": "1985-10-26T01:22-07:00"
  }
}
```

对应的最小响应是 `{"decision": true}` 或 `{"decision": false}`。响应还可以带 `context`，例如拒绝原因。`context` 的字段含义由实现自定，不在这份规范里。

Access Evaluations 把多次评估放进一次请求。Search API 返回在给定条件下会被允许的主体、资源或动作列表，用来发现可授权对象，而不是核对单次访问。

HTTPS JSON 绑定是合规 PDP 必须实现的传输。默认路径如下：

| 接口 | 默认路径 |
|------|----------|
| Access Evaluation | `/access/v1/evaluation` |
| Access Evaluations | `/access/v1/evaluations` |
| Subject Search | `/access/v1/search/subject` |
| Resource Search | `/access/v1/search/resource` |
| Action Search | `/access/v1/search/action` |

PDP 元数据发布在 `/.well-known/authzen-configuration`。请求用 HTTPS `POST`，`Content-Type` 为 `application/json`。

拒绝和接口失败要分开看。规范写明：评估成功但结果是拒绝时，HTTP 状态码是 `200`，正文是 `{ "decision": false }`。`401` 表示 PEP 没有正确向 PDP 认证，例如缺少或用错了 `Authorization` 头。这不是授权决策本身。

Authorization API 自身的认证不在这份规范范围内。规范建议支持 OAuth 2.0。PDP 与 PEP 之间的连接必须按所选传输加密，HTTPS 场景下用 TLS。

## AuthZEN 不是什么

下面这些事，Authorization API 1.0 没有答案，或者明确留给实现。

| 问题 | AuthZEN 做到哪 | 不做什么 |
|------|----------------|----------|
| 这次访问允不允许 | PEP 把 Subject、Action、Resource、Context 交给 PDP，收回 `decision` | 不规定 PDP 内部怎么算出这个结果 |
| 权限怎么建模 | 请求里可以带主体、资源、动作和环境属性 | 不定义 RBAC、ABAC、ReBAC |
| 策略怎么写 | 不管策略语言 | 不替代 OPA、Rego、Cedar 或其他引擎 |
| 人的登录 | 可以把已认证主体放进 Subject | 不替代 OIDC、SAML 或会话 |
| 调用 API 的一方是谁 | 建议用 OAuth 2.0 等方式保护接口 | 不规定具体认证方案 |
| 拒绝之后怎么办 | Final 规范只要求返回 `decision` | 义务、访问申请审批是另外的工作组草案 |

工作组规范页目前还列出 COAZ Framework 1.0、COAZ-MCP Binding 1.0、Access Request and Approval Profile 1.0、Obligations Profile 1.0。这些是 Working Group Drafts，不是 Authorization API 1.0 Final。本页只写 Final 的 Authorization API。

## 和 RBAC、ABAC、ReBAC 的边界

RBAC、ABAC、ReBAC 是授权模型。它们回答权限按什么结构来表达：角色、属性，还是关系。对比和选型见 [授权模型](/docs/advanced-topics/authorization-models/)。

AuthZEN 是询问决策的 API。PEP 问的是：这个主体、这个动作、这个资源，在这个上下文里，允许还是拒绝。规范举例包括「Alice 能否查看文档 123」。这句问话可以由 RBAC 角色、ABAC 属性或 ReBAC 关系在 PDP 内部算出来。询问格式不随模型改变。

规范引用 XACML 和 NIST SP 800-162 里的 PDP、PEP 名词。这只说明决策点和执行点的分工。AuthZEN 没有把 XACML 改写成另一套授权模型。

选了 RBAC，不等于已经有 AuthZEN。接了 AuthZEN，也不等于已经选定授权模型。模型决定权限数据怎么存；AuthZEN 决定应用怎么问。

## 和 OPA 的边界

OPA（Open Policy Agent）是策略引擎。它用策略语言评估输入，并返回结果。授权模型页把 OPA 写在 ABAC / PBAC 的实现侧，见 [授权模型里的 OPA](/docs/advanced-topics/authorization-models/#opaopen-policy-agent)。

AuthZEN 是标准 API。它规定询问和回答的 JSON，以及 HTTPS 默认路径。它不规定 PDP 内部用什么语言写策略。

一个 PDP 可以用 OPA 做评估，再对外提供 AuthZEN 接口。也可以用别的引擎。应用只要按 AuthZEN 询问，就不必绑定某一家 PDP 的内部 API。反过来，部署了 OPA，并不自动等于已经实现 Authorization API 1.0。要看它是否按规范提供评估和搜索接口。

规范关键词包含 OPA。工作组把 OPA 列为可能的 PDP 实现之一。AuthZEN 规定的是询问接口，OPA 仍是引擎。

## 和 OAuth 2.0、零信任的关系

OAuth 2.0 用授权模式签发和约束令牌，见 [OAuth 2.0](/docs/protocols/oauth2-deep-dive/)。访问令牌里的 scope 或角色，是授权服务器在签发时写进去的权限信息。AuthZEN 是运行时向 PDP 再问一次：这个主体现在能不能对这个资源做这个动作。工作组页写明，常见做法是认证后把权限塞进 OAuth 2.0 bearer token；AuthZEN 要处理的是更细、更动态的授权。

零信任里的 PE、PA、PEP，以及会话持续评估，仍在 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。AuthZEN 可以作为 PEP 向 PDP 询问的接口。它不替代零信任架构本身。

## 参考规范

- [Authorization API 1.0](https://openid.net/specs/authorization-api-1_0.html)
- [AuthZEN Specifications](https://openid.net/wg/authzen/specifications/)
- [AuthZEN Working Group](https://openid.net/wg/authzen/)
- [Authorization API 1.0 Final Specification Approved](https://openid.net/authorization-api-1-0-final-specification-approved/)
- [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749)
- [RFC 8615](https://www.rfc-editor.org/rfc/rfc8615)

## 本页停在哪

本页停在 AuthZEN Authorization API 的询问模型、HTTPS 默认路径，以及它和 RBAC、ABAC、ReBAC、OPA 的边界。本页不写某一家 PDP 的配置，也不展开 OPA 的部署和策略语言。下一页读 [IAM RBAC、ABAC、ReBAC 授权模型](/docs/advanced-topics/authorization-models/)。
