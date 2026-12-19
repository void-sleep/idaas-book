---
title: "零信任 IAM 架构 — 身份驱动的持续安全验证体系"
description: "本页讲零信任架构：NIST SP 800-207 的 PE、PA、PEP 各停在哪，以及 IdP、网关、应用为何不能互相替代。按信号加验和密钥会话防护分别在其他页。"
date: 2024-05-05T00:00:00+08:00
sidebar:
  order: 55
---


本页讲零信任架构：身份作为访问决策输入，以及 NIST SP 800-207 里 PE、PA、PEP 的位置。读完应能判断：Keycloak 签发令牌，不是 PEP。密钥、令牌、会话和攻击面见[安全实践](/docs/advanced-topics/security-best-practices/)。按当前信号决定放行、拦截或加验见[条件访问](/docs/advanced-topics/iam-conditional-access/)。入口网关干什么、不干什么见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。工作负载身份见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。

## 从城堡到零信任

### 传统安全模型：城堡与护城河

```
                      防火墙
           ┌───────────────────────┐
           │     内网（安全）       │
           │  [应用] [数据库] [文件] │
  ┌───┐   │                       │
  │员工│──→│  VPN 接入              │
  └───┘   └───────────────────────┘
                      ×
                 外网 = 不安全

问题：
- 一旦进入内网，几乎可以为所欲为
- VPN 凭据泄露 = 整个网络沦陷
- 边界越来越模糊（SaaS、远程办公、多云）
```

### 零信任核心原则

> "永远不信任，始终验证"（Never Trust, Always Verify）
>
> （这一口号源自 John Kindervag / Forrester 2010 的零信任早期表述；NIST SP 800-207 将其具化为：不基于网络位置给予隐式信任、显式验证、最小权限、假设已沦陷等原则。）

零信任不是一种产品，而是一种安全架构理念。在 IAM（身份与访问管理）体系中，零信任将"身份"提升为安全决策的核心依据——这与传统 IAM 以"认证通过后放行"的模式有根本区别。这里的参考模型依据 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)；IAM 架构的整体设计思路可参考 [IAM 架构设计指南](/docs/advanced-topics/iam-architecture-design/)。

| 传统安全 | 零信任安全 |
|---------|-----------|
| 信任但验证 | 从不信任，始终验证 |
| 基于位置（内网=安全） | 基于身份和上下文 |
| 一次性认证 | 持续评估 |
| 网络分段 | 微隔离 |
| 边界防御 | 假设边界已被攻破 |

## 身份：零信任 IAM 的基石

在零信任架构中，身份取代 IP 地址成为新的安全边界。IAM 系统不再是"登录后就完成任务"的旁路组件，而是持续参与每一次访问决策的核心引擎：

```
传统访问决策：                    零信任访问决策：

请求来自 10.0.0.5？             请求者是谁？
↓ Yes → 允许                     ↓ 张三，工程师，Android设备
                                状态：通过 MFA，设备合规
                                ↓ 访问策略：允许读取，拒绝写入
                                ↓ 允许
```

### 身份驱动的零信任决策流

```mermaid
graph TD
    A["用户请求访问资源"] --> B{"策略引擎<br/>PE / PA"}
    B --> C["评估维度"]
    C --> D["用户身份<br/> Who"]
    C --> E["设备状态<br/> What Device"]
    C --> F["认证强度<br/> How Auth"]
    C --> G["访问上下文<br/> Context"]
    C --> H["资源敏感度<br/> What"]
    C --> I["行为分析<br/> Behavior"]
    C --> J["威胁情报<br/> Threat Intel"]
    D & E & F & G & H & I & J --> K{"访问决策"}
    K -->|"允许"| L["放行请求"]
    K -->|"MFA 升级"| M["触发 MFA 或条件访问"]
    K -->|"拒绝"| N["阻断 + 审计告警"]
    L --> O["PEP 执行<br/>策略执行点"]
```

图里的评估维度只说明零信任决策会吃哪些输入。信号怎么组合成放行、拦截或加验，见[条件访问](/docs/advanced-topics/iam-conditional-access/)。设备信号从哪来、IAM 用什么，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。

## 零信任的核心技术支柱

### JWT 不是“持续验证”：令牌校验的取舍

零信任架构里最容易被混淆的一点是：**资源服务器验证 JWT 签名，只能证明令牌由可信签发方签发且仍在 `exp` 内；它不会自动知道用户会话是否刚被注销，也不会重新评估设备风险。** 因此，“每次请求验签”不等于“每次请求都向 IAM 重新询问”。

| 做法 | 能解决什么 | 代价与边界 |
|------|------------|------------|
| 本地校验 JWT 签名、`iss`、`aud`、`exp` | 低延迟、IdP 短暂不可用时仍可验 token | 吊销和权限变更通常要等 token 过期 |
| 调用 Token Introspection | 可读取当前 token 的 `active` 状态，适合高风险操作 | 增加 IAM 依赖、延迟和容量压力；必须设计超时和降级策略 |
| 短有效期 JWT + 风险事件触发撤销 | 在性能与撤销速度之间折中 | 需要事件分发、缓存失效和可观测性，不能只改 token TTL |

实践上，可以把普通读请求交给本地验签，把转账、改权限、导出数据等高风险操作交给 introspection 或独立策略引擎二次决策。若使用 introspection，资源服务器应设置明确的超时和“拒绝优先”策略，避免 IAM 故障被错误地当成允许访问。Keycloak 的 introspection 配置示例见 [OAuth 2.0 Token Introspection 实战指南](/docs/solution-blogs/oauth2-token-introspection-guide/)。令牌有效期、刷新轮换和 DPoP 绑定见[安全实践](/docs/advanced-topics/security-best-practices/)。

### 支柱一：强身份认证

零信任把强认证当成访问决策的输入，而不是登录页上的一次性动作。管理员和敏感操作的 MFA 基线见[安全实践](/docs/advanced-topics/security-best-practices/)；按风险调整认证强度见[条件访问](/docs/advanced-topics/iam-conditional-access/)。

### 支柱二：最小权限访问

- 默认拒绝
- 即时访问（JIT）：需要时临时授予，用完即回收
- 权限定期审查
- 网络微隔离（应用间也做认证）

权限模型的选择直接影响零信任的落地效果，RBAC、ABAC、ReBAC 各有适用场景，详见 [IAM 授权模型对比](/docs/advanced-topics/authorization-models/)。

「应用间也做认证」还需要补一步：让 token 逐跳收窄。一个 `aud` 覆盖全网的 access token 在微隔离下等于没有隔离——任何一跳拿到它就能访问所有下游。更贴近最小权限的做法是在每跳用 token exchange 换取一个只含当前目标受众、只带必要 scope 的新令牌（RFC 8693），并注意 access token 换手后没有撤销链、必须靠短 TTL 收敛（Keycloak 的落地细节与限制见 [Keycloak Token Exchange 实战](/docs/solution-blogs/keycloak-token-exchange/)）。

### 支柱三：持续验证

零信任不把登录成功当成后续请求的通行证。会话和令牌怎么刷新、吊销，见 [IAM 会话管理](/docs/advanced-topics/iam-session-management/)；风险变化时要不要加验或吊销，见[条件访问](/docs/advanced-topics/iam-conditional-access/)。

### 支柱四：加密无处不在

- 数据在任何地方都加密（传输中、存储中、使用中）
- mTLS 用于服务间通信
- 密钥管理和轮换自动化

## 零信任 IAM 架构参考模型

### NIST SP 800-207 架构模型

NIST SP 800-207（2020-08）定义的零信任架构（ZTA）核心逻辑组件为 **PE / PA / PEP**。NIST 用的是 PE/PA/PEP，不是 XACML 的 PDP/PEP/PIP；概念相通，术语不要混用。AuthZEN 也用 PDP/PEP，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。出版物原文与 DOI 见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。

```mermaid
graph TD
    subgraph "数据源层"
        IDS["身份与凭证<br/>管理系统<br/>IAM / PAM"]
        CDM["持续诊断与缓解<br/>CDM"]
        TI["威胁情报"]
        LOG["活动日志"]
        COMP["企业合规"]
    end

    subgraph "策略决策层"
        PE["PE 策略引擎<br/>Policy Engine<br/>基于信任算法决策"]
        PA["PA 策略管理器<br/>Policy Administrator<br/>下发允许/拒绝/会话令牌"]
    end

    subgraph "策略执行层"
        PEP["PEP 策略执行点<br/>Policy Enforcement Point<br/>位于资源前后，执行决策"]
    end

    subgraph "受保护资源"
        APP["应用/API"]
        DATA["数据"]
    end

    IDS & CDM & TI & LOG & COMP -->|"trust algorithm<br/>信任算法输入"| PE
    PE -->|"决策"| PA
    PA -->|"允许/拒绝/令牌"| PEP
    PEP -->|"执行"| APP
    PEP -->|"执行"| DATA
```

- **PE**（Policy Engine，策略引擎）：对给定主体是否授予资源访问做出最终决定。它用企业策略，以及 CDM、威胁情报等外部输入，送进信任算法，以授予、拒绝或撤销访问。PE 做出并记录决定（批准或拒绝），由 PA 执行。
- **PA**（Policy Administrator，策略管理器）：通过对相关 PEP 发命令，建立和/或拆除主体与资源之间的通信路径。它会生成客户端访问企业资源所用的会话特定认证令牌或凭证。会话获授权且请求已认证时，PA 配置 PEP 让会话开始；会话被拒绝或先前批准被撤回时，PA 通知 PEP 关闭连接。
- **PEP**（Policy Enforcement Point，策略执行点）：启用、监视并最终终止主体与企业资源之间的连接。PEP 与 PA 通信，转发请求和/或接收策略更新。它可以是客户端代理、资源前网关，或充当通信路径守门人的单一门户。
- **数据源**：给 PE 提供输入和策略规则。NIST 列出 CDM、行业合规、威胁情报、网络与系统活动日志、数据访问策略、企业 PKI、ID 管理系统、SIEM。ID 管理系统负责创建、存储和管理企业用户账户与身份记录。

以上四条按 NIST SP 800-207 第 3 节的组件描述压缩，不是另写一套定义。图中的 IAM / PAM 只表示身份与特权访问可作为策略输入。PAM 控制特权账号和特权会话，定义见 [PAM 管特权账号和特权会话，不是最小权限本身](/docs/core-capabilities/privileged-access/)。它不是零信任的别名。

### PE、PA、PEP 与 IdP、网关、应用各停在哪

NIST 把这些组件写成逻辑组件：一个资产可以承担多个逻辑角色，一个逻辑组件也可以由多台系统组成。下面把常见软件放到这些停点上。这是架构落位，NIST 没有给 Keycloak、Pomerium 或某个应用点名。

PE 根据策略和数据源授予、拒绝或撤销访问，并记录决定。第 3.4 节把控制面写成用来判断、授予或拒绝资源访问，并建立通信路径；应用和业务数据走数据面。第 3.4.1 节进一步写明：策略引擎、策略管理器和 PEP 在与数据面逻辑分离的控制面上通信。按这个划分，PE 停在决定，不站在请求路径上丢包。

PA 拿到 PE 的决定后，指挥 PEP 打开或关闭路径，并可签发会话凭证。路径开闭仍由 PEP 执行。

PEP 启用、监视并终止主体与资源之间的连接。它执行访问。用户账户和身份记录在 ID 管理系统，不在 PEP。

身份提供方（Identity Provider，IdP）认证人、签发令牌。Keycloak 这类身份服务器可以给 PE 提供身份记录。NIST 第 3.3 节把主体库写成请求者是谁，并写明这些主体和属性应编码存放在 ID 管理系统和策略库中。签发令牌发生在登录和令牌端点。资源请求要过的是 PEP 启用或终止的那条连接。Keycloak 签发令牌，所以它不是 PEP。同一判断也写在 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)：网关放行、应用鉴权，和 Keycloak 签发令牌是三件事。

Pomerium、oauth2-proxy 和反向代理认证可以在 HTTP 入口当 PEP。NIST 把资源前控制访问的网关组件写成 PEP 的一种形态。请求先到它们，它们决定这次 HTTP 请求能不能进。它们自己不是 IdP。见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。

应用或资源服务器在网关放行之后，仍要授权业务动作。网关放行只说明这次请求过了入口。订单能不能改，仍由应用判断。入口网关页也写了同一边界。

### Google BeyondCorp

BeyondCorp 是 Google 把企业应用从特权内网搬到互联网上的做法。Rory Ward 与 Betsy Beyer 在 2014 年 12 月的 *;login:* 文章 [BeyondCorp: A New Approach to Enterprise Security](https://www.usenix.org/publications/login/dec14/ward) 里写明：边界一旦被突破，攻击者就能相对容易地进入公司的特权内网；Google 的做法是去掉对特权内网的要求，把企业应用迁到互联网。同一篇还写明：内部网络应被当成和公共互联网一样危险，并按这个假设来建企业应用。

访问不再按用户所在网络给隐式信任。论文写明：访问只取决于设备凭证和用户凭证，不管用户在企业办公网、家庭网络，还是酒店或咖啡店。对企业资源的访问要完成认证、授权，并基于设备状态和用户凭证加密。员工可以从任意网络工作，不必再靠传统 VPN 进入特权网络。

Barclay Osborn、Justin McWilliams、Betsy Beyer 与 Max Saltonstall 在 2016 年春季的 *;login:* 文章 [BeyondCorp: Design to Deployment at Google](https://storage.googleapis.com/gweb-research2023-media/pubtools/pdf/44860.pdf) 里把同一原则写成：BeyondCorp 不按用户的物理位置或来源网络给服务开门；访问策略依据设备、设备状态及其关联用户。内部网络和外部网络都被当成完全不可信。

请求先到面向互联网的 Access Proxy。2014 年论文写明：Google 的企业应用通过这个代理同时暴露给外部和内部客户端，并在客户端与应用之间强制加密。代理按应用配置，做访问控制检查，检查通过后再把请求交给后端。应用域名在公共 DNS 里用 CNAME 指向这个代理。Access Proxy 在访问路径上执行决策，对应本页前面的 PEP。

代理里的 Access Control Engine 按每次请求做服务级授权。输入包括用户、用户所属组、设备证书、设备清单里的设备信息，以及推断出的用户和设备信任等级。任一检查失败就拒绝。用户身份来自用户库、组库和外部化的 SSO；SSO 校验主凭证和第二因素，签发短时令牌。设备要先出现在设备清单里，才能拿到设备证书；证书用来标识设备，本身不单独授予访问权。设备信号从哪来、IAM 用什么，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。

Google 没有一次切完。2014 年论文写的迁移是分阶段的：应用先同时从特权网络和 VPN 可达，再让外部和非特权网络走 Access Proxy，最后特权网络也改走代理。能判断的是：先让应用经过执行点，再收缩 VPN。

### 云原生零信任

Kubernetes 里，零信任要回答的是三处位置，不是一张 Ingress → Mesh → Pod 的箭头图。

入口网关是面向用户请求的一个 PEP。浏览器或外部客户端的 HTTP 请求先到 Ingress 或 API 网关；网关核对调用方，再决定是否把请求转进集群。没有登录页的 HTTP 应用，可以在这一层放网关。网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。

集群内部，工作负载之间的身份靠双向 TLS（mTLS）出示，不靠 Pod IP。服务网格可以在 sidecar 或节点代理上终止 mTLS。服务间 mTLS 认证持钥对端，以及它和工作负载身份、SPIFFE、SPIRE、Istio 的边界，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。工作负载怎么命名、怎么取回可验证身份，见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。非人客户端和人的登录不是同一份身份，见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。证书证明对端持有对应私钥，加密保护内容；证书不是会话，加密也不是认证。见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。

mTLS 核对完对端是谁之后，还要另做授权：这个工作负载能不能调用这条路径、这个方法。授权策略是单独的决策，不因为通道已经加密就自动允许。本页只写这三处位置。

## IAM 与零信任的交汇

IDaaS / IAM 是零信任架构中的核心"身份系统"。以下是 IAM 各能力在零信任各环节中的映射：

```mermaid
graph LR
    subgraph "IAM 能力层"
        MFA_CAP["MFA / FIDO2<br/>Passkey"]
        ATTR["用户属性<br/>组 / 角色"]
        DEVICE["设备注册<br/>设备信任"]
        RISK["风险评分<br/>上下文感知"]
        CAE["持续访问评估<br/>Token 吊销"]
        AUDIT["认证审计<br/>访问日志"]
        SESSION["会话管理<br/>Token 生命周期"]
    end

    subgraph "零信任层"
        STRONG["强认证"]
        IDENTITY["身份属性"]
        DEV_TRUST["设备信任"]
        ADAPTIVE["自适应策略"]
        CONTINUOUS["持续验证"]
        COMPLIANCE["审计合规"]
        LIFECYCLE["会话生命周期"]
    end

    MFA_CAP --> STRONG
    ATTR --> IDENTITY
    DEVICE --> DEV_TRUST
    RISK --> ADAPTIVE
    CAE --> CONTINUOUS
    AUDIT --> COMPLIANCE
    SESSION --> LIFECYCLE
```

| 零信任需求 | IDaaS / IAM 提供的能力 | 典型实现 |
|-----------|----------------------|---------|
| 强认证 | MFA、FIDO2、Passkey | Keycloak WebAuthn / 自定义 SPI |
| 身份属性 | 用户属性、组、角色 | LDAP Federation / SCIM 同步 |
| 设备信任 | 设备注册、设备属性 | Keycloak Device Representation |
| 自适应策略 | 风险评分、上下文感知 | Keycloak Authenticator SPI / 参见 [IAM 条件访问策略设计](/docs/advanced-topics/iam-conditional-access/) |
| 持续验证 | CAE、Token 吊销 | Session 管理 / Token Introspection |
| 审计追踪 | 认证审计、访问日志 | Event Listener SPI / SIEM 对接 |

## 实施路线图

先判断缺的是哪一块，再决定下一步。月份区间帮不上忙。

应用已经能走 OIDC 或 SAML 时，先立住 IdP、MFA，以及这些应用的 SSO。人怎么登录、怎么保持会话，见 [IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/)。MFA 要求至少两类因素，见 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。

应用没有登录页、又必须从浏览器访问时，才在入口放网关 PEP。网关只拦 HTTP 入口，不替代 IdP。见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。

登录和入口立住之后，再收短令牌有效期，并留下认证与访问审计。密钥、令牌、会话怎么防护，见[安全实践](/docs/advanced-topics/security-best-practices/)。

登录、入口、短令牌和审计都立住之后，再把设备信号接进决策。按当前信号决定放行、拦截或加验，见[条件访问](/docs/advanced-topics/iam-conditional-access/)。设备信号从哪来，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。

人的访问路径能核对之后，再给工作负载签发身份，让服务间调用不再只看源 IP。见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/) 和 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。

判断顺序是：先有可验证的人和应用登录，再补没有登录页的入口，再缩短令牌并留下审计，然后才是设备信号、条件访问和工作负载身份。缺前一步时，后一步没有可执行的输入。

## 常见误区

1. **买一个"零信任产品"就实现了零信任**：零信任是架构理念，不是单一产品。IAM 系统是零信任的核心组件，但零信任还需要网络、端点、数据等多个层面的配合。
2. **实现零信任就不需要边界安全**：纵深防御仍有价值，零信任是增强而非替代。
3. **零信任 = 取消 VPN**：VPN 可以被零信任方案替代，但这是结果而非定义。接入方式换成 ZTNA，也不等于零信任已经落地，见 [ZTNA 换的是接入路径，不是零信任本身](/docs/advanced-topics/ztna-vpn-boundary/)。
4. **零信任会让用户体验变差**：好的实现通过 SSO + 自适应 MFA 实际上改善了体验。
5. **小型企业不需要零信任**：小型企业也是攻击目标，MFA + 最小权限应该普遍采用。
6. **IAM 系统部署完就等于零信任**：IAM 提供了零信任的"身份层"，但还需要 PE、PA、PEP 的集成和持续验证机制的落地。

## IAM 零信任 FAQ

**Q1: 零信任 IAM 架构和传统 IAM 架构的核心区别是什么？**

传统 IAM 把登录成功当成后续访问的默认通行证。零信任把身份当成每次访问决策的输入，PE、PA、PEP 在访问路径上持续参与。信号怎么组合成放行、拦截或加验，见[条件访问](/docs/advanced-topics/iam-conditional-access/)。详细架构设计参见 [IAM 架构设计指南](/docs/advanced-topics/iam-architecture-design/)。

**Q2: 企业 IAM 系统如何落地零信任的持续验证？**

核心机制是缩短信任评估周期。传统模式下 Token 有效期可能设 8 小时，零信任模式下应按资源风险分层：
- 普通读请求使用短生命周期 Access Token，并在资源服务本地校验 `iss`、`aud`、签名和权限；不要把本地 JWT 验签描述成即时吊销
- 高风险操作按需调用 Token Introspection，或要求客户端重新认证；为回源设置超时、缓存和明确的失败策略
- 资源服务发现认证强度不足时，使用 RFC 9470 的 `insufficient_user_authentication` challenge，并通过 `acr_values` 或 `max_age` 表达所需认证强度/新鲜度
- 集成登录地点跳跃、异常设备、暴力破解等风险信号，触发 Step-Up MFA 或会话吊销
- 通过 IAM 审计日志 + SIEM 做行为基线分析，异常时自动干预

### Step-Up 不是重新登录按钮

入口代理只能证明“有一个有效会话”，不能替后端证明该会话满足转账、改密或导出数据所需的认证强度。资源服务应先判断业务风险，再决定是否挑战；认证服务完成升级后，资源服务还要验证新令牌中的 `acr`/`amr`（具体 claim 以 IdP 实际配置为准）。

RFC 9470 定义了资源服务向客户端返回认证不足挑战的协议语义：`acr_values` 表达认证等级，`max_age` 表达认证事件的新鲜度。它不会替应用选择 MFA 方法。对浏览器应用，客户端收到挑战后应带着原始 `redirect_uri` 和状态重新发起授权流程；对 API 客户端，则应明确记录无法完成 Step-Up 时的拒绝结果。

> **实践检查**：普通查询走本地验签；高风险写操作在认证时间过旧或 `acr` 不足时得到 401 challenge，而不是由代理直接返回 403。先测清楚，再决定哪些路由值得付出 Introspection 的网络开销。

参考：[RFC 9470 OAuth 2.0 Step-Up Authentication Challenge Protocol](https://www.rfc-editor.org/rfc/rfc9470)、[Keycloak Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/)。风险信号怎么组合成加验，见[条件访问](/docs/advanced-topics/iam-conditional-access/)。入口网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。

**Q3: 零信任 IAM 架构中 Keycloak 能扮演什么角色？**

Keycloak 认证人、签发 OIDC / SAML 令牌，并把用户、组、角色提供给决策侧。NIST SP 800-207 把 ID 管理系统列为策略引擎的数据源。签发令牌不是在资源路径上启用或终止连接，所以 Keycloak 不是 PEP。判断步骤见上文「PE、PA、PEP 与 IdP、网关、应用各停在哪」。HTTP 入口上的执行点可以是网关，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。

**Q4: 零信任 IAM 和等保 2.0 的关系是什么？**

等保 2.0 对身份鉴别、访问控制、安全审计的要求与零信任 IAM 高度契合。例如等保三级要求"采用两种或两种以上组合的鉴别技术"（对应零信任的 MFA）、"对主体、客体进行安全标记"（对应身份属性驱动决策）、"对系统资源访问的申请和授予应进行持续跟踪和监控"（对应持续验证与审计）。将 IAM 系统从"合规需要的认证模块"提升为"零信任架构的核心引擎"，是满足等保要求同时提升安全实质的有效路径。详见 [IAM 等保合规指南](/docs/advanced-topics/iam-compliance-dengbao/)。

**Q5: 中小企业如何以最低成本启动零信任 IAM？**

不需要一次性购买全部组件。先把 IdP、MFA 和关键应用的 OIDC SSO 立住；没有登录页的 HTTP 应用，再在入口放网关。入口网关干什么、不干什么，见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。密钥、令牌和会话的防护清单见[安全实践](/docs/advanced-topics/security-best-practices/)。按信号加验见[条件访问](/docs/advanced-topics/iam-conditional-access/)。

## 小结

身份是零信任架构的核心。"不再通过 IP 地址信任一个设备或用户，而是通过强身份认证、最小权限访问、持续验证来确保每一次访问的安全"——这就是从边界安全到身份驱动安全的范式转变。IDaaS 和 IAM 是实现这一转变的关键基础设施：IAM 系统从"认证登录的工具"升级为"每次访问决策的核心输入"。零信任的实施是一场马拉松，不是短跑，但每一步前进都在提升整体安全水位。

## 本页停在哪

本页停在零信任架构，以及 PE、PA、PEP 与 IdP、网关、应用各自停在哪。密钥和会话防护见[安全实践](/docs/advanced-topics/security-best-practices/)，按信号加验见[条件访问](/docs/advanced-topics/iam-conditional-access/)，入口网关见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/)。下一页读 [IAM 架构设计指南 — 从单体到零信任的演进](/docs/advanced-topics/iam-architecture-design/)。
