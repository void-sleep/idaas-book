---
title: "设备身份与设备信任核对设备，不是人的登录"
description: "设备身份回答这台设备是谁、是否出现在清单里。设备信任把受管状态、系统版本、补丁和越狱等观察结果交给 IAM 当访问输入。人登录成功不等于设备可信。IAM 不因此变成 MDM。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 40
---

设备身份回答这台设备是谁。设备信任把观察到的设备状态交给访问决策。人在身份提供方（Identity Provider，IdP）登录成功，只证明这个人过了认证；所用设备仍要单独核对。IAM 消费这些信号，并不因此变成移动设备管理（mobile device management，MDM）。

NIST 术语表把 non-person entity（NPE）写成：“An entity related to information technology with a digital identity that acts in cyberspace, but is not a human actor.” 它可以是组织、硬件对象（physical entities/devices）、软件对象或信息制品。见 [non-person entity (NPE)](https://csrc.nist.gov/glossary/term/non_person_entity)。本书把机器身份收在服务和工作负载上；设备身份的信号来源不同。

人怎么登录、怎么保持会话，见 [IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/)。至少两类因素见 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。服务和工作负载怎么证明自己是谁，见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。证书证明对端持有对应私钥，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。按当前信号决定放行、拦截或加验，见 [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/)。零信任架构以及 PE、PA、PEP 的位置，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。本页不写 MDM 产品部署。

## 设备信号从哪来

观察到的设备状态，和人的登录，是两份记录。BeyondCorp 2014 年的 *;login:* 文章把这两份记录写在同一次访问里：“The access proxy now has the device certificate, which identifies the device, and the SSO token, which identifies the user.” 见 [BeyondCorp: A New Approach to Enterprise Security](https://www.usenix.org/publications/login/dec14/ward)。SSO 令牌标识用户。设备证书标识设备。人登录成功，设备这一侧仍要另核。

设备清单是第一份来源。同一篇文章写明：BeyondCorp 使用“managed device”，即“a device that is procured and actively managed by the enterprise”；设备跟踪和采购围绕设备清单数据库转。NIST SP 800-207 把资产库写成信任算法的输入：“This is the database that contains the known status of each enterprise-owned (and possibly known nonenterprise/BYOD) asset (physical and virtual, to some extent). This is compared to the observable status of the asset making the request and can include OS version, software present, and its integrity, location (network location and geolocation), and patch level.” 见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。清单里没有这台设备，后面的核对就没有对象。

设备证书用来标识设备。BeyondCorp 写明：受管设备要能唯一标识，并对上清单里的记录；一种做法是给每台设备发设备证书。要拿到证书，设备必须“both present and correct in the Device Inventory Database”。同一段还写明：“While the certificate uniquely identifies the device, it does not single-handedly grant access privileges.” 证书在身份系统里证明什么，见密钥与证书页。本页只用它说明：持有设备证书，还没有获得访问。

系统版本、补丁、越狱或 root，是另一类观察。NIST SP 800-207 第 2.1 节写明：企业在评估资源请求时评估资产的安全态势；实现零信任架构的企业应建立持续诊断与缓解（continuous diagnostics and mitigation，CDM）或类似系统，监视设备和应用的状态。第 3 节把 CDM 系统写成给策略引擎提供资产信息，例如“whether it is running the appropriate patched operating system (OS)”。NIST SP 800-124 Rev. 2（2023 年 5 月）写明：“jailbreaking or rooting a device bypasses built-in restrictions on security, OS use, and other functions.” 同一出版物还写明，组织应假设所有移动设备都不可信，除非组织已经正确加固它们，并在设备访问企业应用或数据期间持续监视其安全。见 [NIST SP 800-124r2](https://doi.org/10.6028/NIST.SP.800-124r2)。

受管和未受管也是信号。NIST SP 800-207 写明：被发现已被破坏、有已知漏洞、或不受企业管理的资产，可以和处于最安全状态的企业资产区别对待，包括拒绝全部连接。个人持有的设备可以被允许访问部分资源，而不是全部。BeyondCorp 在 802.1x 上把未识别和未受管设备分到修复网或访客网。本页不写那套网络切换。

MDM、企业移动管理（enterprise mobility management，EMM）和统一终端管理（unified endpoint management，UEM）是产出这些信号的一类系统，不是 IAM。NIST 术语表把 MDM 写成：“The administration of mobile devices such as smartphones, tablets, computers, laptops, and desktop computers.” 见 [mobile device management (MDM)](https://csrc.nist.gov/glossary/term/mobile_device_management)。SP 800-124r2 写明：“EMM, which is sometimes referred to as UEM (unified endpoint management), is a solution used to deploy, configure, and actively manage mobile devices in an enterprise environment.” 它可以按系统版本、是否越狱或 root、品牌型号或管理客户端版本，限制或阻止访问企业服务。这些动作发生在设备管理侧。IAM 要用的，是它们报出来的状态。

代理或网关也可以观察到设备。NIST SP 800-207 把 PEP 写成可以是客户端上的代理，也可以是资源前的网关。它们处在请求路径上，能把看到的设备材料交给决策侧。观察到了，不等于决策已经做完。网关怎么当 PEP，见零信任页。ZTNA 和 VPN 的接入边界见 [ZTNA 换的是接入路径，不是零信任本身](/docs/advanced-topics/ztna-vpn-boundary/)。

## IAM 用设备信号做访问输入

IAM、IdP 和条件访问把设备信号当成访问决策的输入。NIST SP 800-207 第 2.1 节把资源访问写成由动态策略决定，输入包括“the observable state of client identity, application/service, and the requesting asset”。策略引擎用企业策略，以及 CDM、威胁情报等外部输入，送进信任算法，以授予、拒绝或撤销访问。设备状态是这些输入里的一项。PE、PA、PEP 各停在哪，见零信任页。本页不重讲那套架构。

人登录成功，不证明设备可信。BeyondCorp 的端到端例子里，访问代理先拿到设备证书，再把未识别的用户送到 SSO；SSO 校验主凭证和第二因素后签发短时令牌。授权检查还要确认设备是受管且状态正常，并且设备信任等级够用。任一项失败就拒绝。人的登录和设备核对要同时成立。

条件访问仍然拥有放行、拦截和加验。设备未注册、补丁落后、已越狱，可以成为那套策略里的信号。信号怎么组合成动作，见条件访问页。本页不写策略模型。

IAM 不因此变成 MDM。清单、配置、补丁推送、远程擦除，是设备管理系统的工作。IAM 读这些系统报出的状态，再决定这次访问能不能继续。没有设备信号，条件访问仍可以按用户、位置和认证强度做决策；有了设备信号，也不等于 MDM 已经被 IAM 替代。

## 一次能核对的设备信任要对上这些对象

1. 这台设备是谁：清单记录、设备证书，或其他能对上清单的标识
2. 它是否受管：企业采购并持续管理，还是未知或个人设备
3. 观察到的状态：系统版本、补丁、越狱或 root、已知漏洞
4. 信号从哪里来：清单、MDM/UEM、CDM，还是代理或网关当场看到的
5. 谁在消费：IAM、IdP 或条件访问，而不是把 IAM 改成设备管理控制台

缺第一项，就会把“有人登录过”当成“这台设备可信”。缺第四项，就会把过期的清单当成当前状态。

## 何时不用这页来解

你要解决的是员工怎么登录、会话何时过期，去读 SSO 和 [IAM 会话管理与 Token 生命周期](/docs/advanced-topics/iam-session-management/)。设备信任不是人的 SSO。

你要解决的是至少两类因素怎么组合，去读 MFA。设备状态可以成为加验的理由，它本身不是 MFA。

你要解决的是服务、工作负载或非人客户端如何证明自己是谁，去读机器身份页。SPIFFE 给运行中的进程签发可验证身份，见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。设备身份不是工作负载身份。

你要解决的是签名密钥、TLS 证书和加密密钥各自证明什么，去读密钥与证书页。设备证书可以标识设备，密钥管理不是设备信任。

你要解决的是按当前信号放行、拦截或加验，去读条件访问页。本页只交代设备信号从哪来、IAM 用什么。

你要解决的是每一次访问是否仍值得信任，以及 PE、PA、PEP 各停在哪，去读零信任页。设备信号可以给那套架构提供输入，不能单独实现零信任。接入方式是否改成 ZTNA、还是继续用 VPN，见 [ZTNA 换的是接入路径，不是零信任本身](/docs/advanced-topics/ztna-vpn-boundary/)。

## 本页停在哪

本页写设备身份和设备信任：信号从哪来、IAM 用什么、不管什么。下一页读 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。
