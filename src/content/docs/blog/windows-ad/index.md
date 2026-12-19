---
title: "测试 Windows AD 装完要核对 LDAP 与 LDAPS"
description: "在实验用 Windows Server 上安装 AD DS 并提升为新林域控后，用 389 和 636 端口确认 LDAP 与 LDAPS 真的在听。本页只服务测试环境，不写生产林设计。"
date: 2020-12-14T23:54:37+08:00
lastmod: 2026-12-19T00:00:00+08:00
tags: ["active-directory", "auth"]
---

角色装上不等于目录已经能给 Keycloak 用。提升完成并重启之后，先确认 389 能搜到测试用户，再确认 636 上有证书。636 连不上时，不要把 Keycloak 的 Connection URL 改成 `ldaps://` 碰运气。

本页只搭测试林。截图来自 Windows Server 2012 R2，域名是 `iam.local`。更新的 Server Manager 菜单文字会不一样，要做的仍是：加角色、提升为新林、重启、建用户、核对 LDAP / LDAPS。下面的 PowerShell 和端口检查没有在本机跑过，因为当前环境没有 Windows Server。

协议本身见 [LDAP 与目录服务 — IAM 身份源集成、Active Directory 对接与目录同步](/docs/protocols/ldap-directory-services/)。Keycloak 怎么接这个目录，见 [Keycloak LDAP / Active Directory 用户联邦 — 配置、同步与排错](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

## 前置

准备一台独立的 Windows Server 实验机，本地 Administrator 能登录。先定好 DNS 域名，例如 `iam.local`，NetBIOS 名用第一段 `IAM`。不要用这台机器当生产域控，也不要把实验林加入现有生产林。

静态 IP 和本机 DNS 指向自己。先决条件检查里如果提示找不到权威 DNS，后面提升会失败。

## 安装角色并提升为新林

图形界面：服务器管理器 → 添加角色和功能 → 基于角色或基于功能的安装 → 勾选 **Active Directory 域服务** → 添加功能 → 安装。角色装完还没结束，右上角通知里要继续把这台机器提升为域控制器。

![服务器管理器仪表板，下一步是添加角色和功能](./ad-001.png)

![勾选 Active Directory 域服务](./ad-005.png)

提升时选 **添加新林**，根域名填你规划的名字。截图里是 `iam.local`。

![部署配置选择添加新林，根域名为 iam.local](./ad-008.png)

林功能级别选这台实验机支持的最高级别。NetBIOS 名确认是 `IAM`。路径保持默认即可。先决条件检查通过后再安装。检查结果里出现警告不一定失败，但 DNS 和静态 IP 的警告要先处理。

![先决条件检查通过后才能点安装](./ad-013.png)

安装结束会要求重启。没提示也手动重启。重启后用域账号登录，例如 `IAM\Administrator`。

也可以用 PowerShell。下面命令未在本页环境执行：

```powershell
Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools
Install-ADDSForest -DomainName "iam.local" -DomainNetbiosName "IAM" -InstallDns
```

`Install-ADDSForest` 会要求设置目录服务还原模式（DSRM）密码。这个密码只留在实验机，不要写进仓库。官方步骤见 [Install Active Directory Domain Services](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/install-active-directory-domain-services--level-100-)。

角色装上但还没提升时，389 不会按域控的方式回答。服务器管理器里能看到 AD DS，并不等于 `Get-ADDomain` 能返回 `iam.local`。

## 建一个测试用户

打开 **Active Directory 用户和计算机**，在 `Users` 下建用户，例如 `testuser`。给它设一个只用于实验的密码，并取消“用户下次登录时须更改密码”，否则后面的绑定测试会失败。

![管理工具里的 Active Directory 用户和计算机](./ad-014.png)

同时建一个只读服务账号，例如 `svc_keycloak`，给后面的 Keycloak 联邦用。不要拿域管理员去做日常 Bind。

## 核对 LDAP 389

在域控或一台能解析 `iam.local` 的实验机上执行。命令未跑：

```powershell
Get-ADDomain | Select-Object DNSRoot, NetBIOSName, DomainMode
Resolve-DnsName iam.local
Test-NetConnection -ComputerName localhost -Port 389
```

成功时，`DNSRoot` 是 `iam.local`，389 端口连通。然后搜测试用户：

```powershell
Get-ADUser -Identity testuser -Properties mail,Enabled
```

从 Linux 或 Keycloak 所在机器，用服务账号搜。密码换成实验机上的值：

```bash
ldapsearch -x -H ldap://dc.iam.local:389 \
  -D "CN=svc_keycloak,CN=Users,DC=iam,DC=local" \
  -w "local-demo-pass" \
  -b "CN=Users,DC=iam,DC=local" \
  "(sAMAccountName=testuser)" sAMAccountName
```

搜得到 `sAMAccountName: testuser`，说明这个测试林已经能被 LDAP 客户端读取。`ldap_bind: Invalid credentials (49)` 是 Bind DN 或密码错了。`Can't contact LDAP server (-1)` 是 389 没在听，或主机名解析不到域控。

## 启用并核对 LDAPS 636

AD DS 没有单独的“打开 LDAPS”开关。域控本地计算机的个人证书存储里有一张合格证书后，LDAP 服务才会在 636 接受 SSL。证书要求见 Microsoft 的 [Enable LDAP over SSL](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/enable-ldap-over-ssl-3rd-certification-authority)：

- 在本地计算机的 Personal 存储，或 NTDS 存储
- 带匹配的私钥
- Enhanced Key Usage 含 Server Authentication `1.3.6.1.5.5.7.3.1`
- 主题 CN 或 SAN 含域控 FQDN，例如 `dc.iam.local`

实验林可以装 Active Directory Certificate Services，给域控发一张计算机证书。生产不要用实验 CA。装好后在域控上检查 636。命令未跑：

```powershell
Test-NetConnection -ComputerName localhost -Port 636
```

从客户端看证书主机名：

```bash
openssl s_client -connect dc.iam.local:636 -verify_hostname dc.iam.local </dev/null
```

636 不通时，先看域控有没有合格证书，不要先改 Keycloak。证书主机名和你连接用的名字不一致，后面会出现 `SSLHandshakeException`。排错步骤见 [Troubleshoot LDAP over SSL](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/ldap-over-ssl-connection-issues)。

测试环境可以暂时用 `ldap://` 验证用户搜得到，但 Keycloak 联邦页写明生产要用 `ldaps://`。本页停在测试林能被 389 / 636 核对，不写生产证书链。

## 失败时怎么判断

- 添加角色成功，但 `Get-ADDomain` 失败：还没提升，或提升后没重启。
- 提升向导的先决条件检查失败：先修静态 IP 和 DNS，不要反复点安装。
- 389 通、用户搜不到：用户不在 `CN=Users,DC=iam,DC=local`，或 `sAMAccountName` 不是你搜的那个。
- 389 通、636 不通：还没有合格的 LDAPS 证书。
- 截图里的域名是 `iam.local`。你如果改成别的域名，后面所有 DN 都要跟着改，不要混用两套名字。

## 本页停在哪

本页停在测试用 Windows AD 的安装、一个测试用户，以及 LDAP 389 / LDAPS 636 的核对。不写生产林、站点复制和组策略。下一页读 [Keycloak LDAP / Active Directory 用户联邦 — 配置、同步与排错](/docs/solution-blogs/keycloak-ldap-ad-federation/)。
