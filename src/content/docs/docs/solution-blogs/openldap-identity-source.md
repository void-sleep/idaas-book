---
title: "OpenLDAP 作为身份源时，先核对 bind、搜索权限和证书名"
description: "用 OpenLDAP 2.4.57 容器写入用户并做 bind 与搜索，核对 ldapwhoami 成功，并记录匿名搜索失败、错误口令、用户无法自搜、默认 CA 过期和证书名不匹配的失败与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 88
---

OpenLDAP 在这里只做身份源：目录里有用户条目，客户端用某个 DN 和口令做 bind，bind 成功才说明这组凭据被目录接受。后面的 Dex、Keycloak 或其他登录服务，都是拿这套 bind 结果去签发自己的会话或令牌。匿名搜不到人、用户自己搜不到目录、LDAPS 证书名对不上时，上游登录也会跟着失败。

写作环境里跑过一次最小路径：Docker 24.0.6、`osixia/openldap:1.5.0`（digest `sha256:18742e9c449c9c1afe129d3f2f3ee15fb34cc43e5f940a20f3399728f41d7c28`）。容器内 `slapd -VV` 显示 `OpenLDAP: slapd 2.4.57+dfsg-1~bpo10+1`。LDAP 协议边界见 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/)。把这个目录接到 Dex，见 [用 Dex 把 OpenLDAP 接到 Kubernetes OIDC](/docs/solution-blogs/dex-identity-federation/)。接到 Keycloak，见 [Keycloak LDAP / Active Directory 用户联邦](/docs/solution-blogs/keycloak-ldap-ad-federation/)。OpenLDAP 干什么、不干什么，见 [OpenLDAP 用 slapd 存目录，本身不是身份服务器](/docs/implementation/openldap-deep-dive/)。

这张镜像的默认 CA 在 2026-12-20 已经过期。本次 `openssl verify` 报 `certificate has expired`。明文 `389` 仍能 bind。生产身份源要换仍有效的证书，并且走 LDAPS 或 StartTLS。

## 场景

你准备把现有目录当成登录用的身份源。在改 Dex 或 Keycloak 之前，先在本机确认三件事：测试用户能 bind，用来搜索的账号能看到这个用户，TLS 证书能被客户端核对。

跑完这条路径，你应该能看到：

1. `ldapwhoami` 用 `uid=demo-user,ou=People,dc=example,dc=org` 和正确口令，返回该 DN。
2. 管理员 DN 能搜到这个用户和 `cn=app-users` 的 `member`。
3. 口令错、DN 写错、用户不存在时，bind 都失败。匿名客户端和该用户自己去搜 `ou=People`，本次都得到 `No such object`。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 要把 OpenLDAP 当成上游身份源，先单独核对目录 | 要写复制、多主、生产备份或完整 schema 设计 |
| 要分清 bind 失败和搜索失败 | 目录已经核对过，只差 Dex 或 Keycloak 配置 |
| 要一条可回滚的本机演示 | 要用这份笔记替代 LDAP 协议页 |

## 最小配置

管理员口令和用户口令在运行时生成。不要把 Dex 笔记里的 `admin` / `foo` 留到别的环境。

```bash
mkdir openldap-idsrc-demo && cd openldap-idsrc-demo
umask 077
ADMIN_PASS="Adm$(openssl rand -hex 8)"
USER_PASS="Usr$(openssl rand -hex 8)"
printf 'ADMIN_PASS=%s\nUSER_PASS=%s\n' "$ADMIN_PASS" "$USER_PASS" > runtime.env

docker run -d --name openldap-idsrc-demo \
  -e LDAP_ORGANISATION="Example Org" \
  -e LDAP_DOMAIN="example.org" \
  -e LDAP_ADMIN_PASSWORD="$ADMIN_PASS" \
  -p 1389:389 \
  osixia/openldap:1.5.0
```

等管理员能读到根条目再继续。本次匿名搜索 `dc=example,dc=org` 返回 `result: 32 No such object`；换成 `cn=admin,dc=example,dc=org` 后才能看到根条目。根 DN 的 `namingContexts` 仍可用匿名读到，本次是 `dc=example,dc=org`。

```bash
docker exec openldap-idsrc-demo ldapsearch -x -H ldap://localhost:389 \
  -D cn=admin,dc=example,dc=org -w "$ADMIN_PASS" \
  -b dc=example,dc=org -s base dn
```

写入用户和组。`posixAccount` 和 `shadowAccount` 是这份 inetOrgPerson 示例一起带上的对象类。

```text
dn: ou=People,dc=example,dc=org
objectClass: organizationalUnit
ou: People

dn: ou=Groups,dc=example,dc=org
objectClass: organizationalUnit
ou: Groups

dn: uid=demo-user,ou=People,dc=example,dc=org
objectClass: inetOrgPerson
objectClass: posixAccount
objectClass: shadowAccount
uid: demo-user
sn: User
givenName: Demo
cn: Demo User
displayName: Demo User
mail: demo-user@example.com
uidNumber: 10000
gidNumber: 10000
homeDirectory: /home/demo-user
userPassword: <runtime user password>

dn: cn=app-users,ou=Groups,dc=example,dc=org
objectClass: groupOfNames
cn: app-users
member: uid=demo-user,ou=People,dc=example,dc=org
```

```bash
docker cp seed.ldif openldap-idsrc-demo:/tmp/seed.ldif
docker exec openldap-idsrc-demo ldapadd -x -H ldap://localhost:389 \
  -D cn=admin,dc=example,dc=org -w "$ADMIN_PASS" -f /tmp/seed.ldif
```

本次四条都 `adding new entry`。

## 验证

```bash
docker exec openldap-idsrc-demo ldapwhoami -x -H ldap://localhost:389 \
  -D uid=demo-user,ou=People,dc=example,dc=org -w "$USER_PASS"
```

本次返回 `dn:uid=demo-user,ou=People,dc=example,dc=org`。

```bash
docker exec openldap-idsrc-demo ldapsearch -x -H ldap://localhost:389 \
  -D cn=admin,dc=example,dc=org -w "$ADMIN_PASS" \
  -b ou=People,dc=example,dc=org '(uid=demo-user)' uid mail userPassword

docker exec openldap-idsrc-demo ldapsearch -x -H ldap://localhost:389 \
  -D cn=admin,dc=example,dc=org -w "$ADMIN_PASS" \
  -b ou=Groups,dc=example,dc=org '(cn=app-users)' member
```

本次管理员能看到 `uid`、`mail` 和 `userPassword`。组条目的 `member` 是 `uid=demo-user,ou=People,dc=example,dc=org`。身份源客户端如果要把组带给下游，搜索账号必须能读到这些属性。

同一用户 bind 成功后，再搜自己：

```bash
docker exec openldap-idsrc-demo ldapsearch -x -H ldap://localhost:389 \
  -D uid=demo-user,ou=People,dc=example,dc=org -w "$USER_PASS" \
  -b ou=People,dc=example,dc=org '(uid=demo-user)' uid mail
```

本次仍是 `result: 32 No such object`。这个用户能登录目录，不能当搜索账号。Dex、Keycloak 一类客户端要另配有搜索权限的 bind DN。

明文 `389` 只适合本机演示。要核对 TLS，证书的主题或 SAN 必须覆盖客户端实际核对的名字。本次另起一个容器，挂上新做的 CA 和服务器证书后：

- 证书 CN 是 `localhost`、SAN 含 `localhost` 时，容器内 `ldaps://localhost:636` 失败，调试输出是 `TLS: hostname (<容器主机名>) does not match common name in certificate (localhost).`
- 把容器主机名写进 SAN 之后，同一条 `ldaps://localhost:636` 和 `ldap://localhost:389 -ZZ` 都返回了 `demo-user` 的 DN。

默认镜像自己生成的证书，SAN 是容器 ID。客户端如果按 `localhost` 或业务域名去连，名字会对不上。默认 CA 过期时，即使用对了名字，校验也会失败。

bind 成功只说明目录接受这组 DN 和口令。这个人登录之后能看哪些应用，还要下游系统自己判。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| 匿名搜索根条目或 `ou=People` 得到 `result: 32 No such object` | 这张镜像的默认 ACL 不让匿名读这些条目。根 DN 看起来像不存在 | 用有权限的 DN bind 后再搜。不要据此判断目录没起来 |
| `ldap_bind: Invalid credentials (49)` | 口令错、用户 DN 写错、或用户不存在。本次三种情况都是 49 | 先用管理员搜索确认 DN，再单独试口令。不要从 49 区分这三种原因 |
| `ldap_bind: Server is unwilling to perform (53)`，`unauthenticated bind (DN with no password) disallowed` | DN 写了，口令是空的 | 空口令不会被当成匿名 bind 成功 |
| 用户 `ldapwhoami` 成功，同一用户搜索自己仍是 `32` | 该用户没有搜索 `ou=People` 的权限 | 给身份源客户端单独的搜索账号，不要复用终端用户 DN |
| `ldaps://localhost:636` 报 `Can't contact LDAP server (-1)`，调试里是 `peer cert untrusted or revoked` | 默认 CA 过期。本次 `openssl verify` 是 `certificate has expired` | 换仍有效的 CA 和服务器证书。不要在生产关掉证书校验来绕过去 |
| 自定义证书 CN 为 `localhost`，LDAPS 仍失败，调试里是 hostname 与证书名不匹配 | 容器内客户端按容器主机名核对证书 | SAN 要覆盖客户端实际使用的名字，包括容器主机名或对外域名 |
| 容器挂载证书时启动失败，日志 `chown: ... Read-only file system` | 证书文件用只读方式挂进这张镜像，启动脚本还要改属主 | 这张镜像需要能改这些文件的属主，或改用它文档里的证书接入方式 |

管理员搜索能看到 `userPassword`。演示时不要把这个属性打进共享日志。

## 回滚

```bash
docker rm -f openldap-idsrc-demo
# 若另起了 TLS 容器，一并删掉
docker rm -f openldap-idsrc-tls
# 本次随后本机 1389 不再提供刚才的目录

rm -rf runtime.env seed.ldif
```

若 Dex 或 Keycloak 已经指向这个目录，把它们的 LDAP 地址改回原来的身份源，或先停用对应的用户联邦 / connector。确认测试用户不能再靠这个演示目录 bind。演示用的 `example.org`、运行时口令和本机端口不要带进生产。

下一步：目录 bind 和搜索都通过之后，再按 Dex 或 Keycloak 的笔记接 OIDC。LDAP 和 Kerberos 的职责边界见 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/)。
