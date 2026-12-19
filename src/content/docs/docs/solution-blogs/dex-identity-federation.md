---
title: "用 Dex 把 OpenLDAP 接到 Kubernetes OIDC"
description: "用 Dex v2.46.1 把 OpenLDAP 用户签成 OIDC 令牌：前置、配置、discovery 与登录验证，以及 issuer 路径、LDAP 明文端口和 redirect URI 失败路径。"
date: 2026-07-09T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
---

这条笔记把 OpenLDAP 里的用户，经 Dex 签成 OIDC ID Token。Kubernetes API Server 若信任同一个 issuer，就能用令牌里的用户名和 `groups` 做认证。Dex 干什么、不干什么，见 [Dex 把上游身份转成 OIDC，不接管用户库](/docs/implementation/dex-identity/)。上游已经是 Keycloak 时，走 [Dex + Keycloak 联合身份](/docs/solution-blogs/dex-keycloak-federation/)，不要在本页再配一层 LDAP。

下面命令在 2026-12-19 用 Docker 跑过：Dex `ghcr.io/dexidp/dex:v2.46.1`，OpenLDAP `osixia/openldap:1.5.0`。改 kube-apiserver、装 kubelogin、对真实集群执行 `kubectl` 的步骤没有跑，文中单独标明。

## 前置

- Docker，能拉上面两个镜像。
- 本机 `1389`、`5556` 空闲。
- 生产环境 LDAP 走 LDAPS（636）或 StartTLS。本实验为了先看到失败路径，LDAP 容器只开了明文 389，并且 Dex 配了 `insecureNoSSL: true`。官方写明：389 会把口令暴露在网上，这个开关以后可能直接删掉。见 [LDAP connector](https://dexidp.io/docs/connectors/ldap/)。
- Kubernetes 侧需要：API Server 能访问 Dex 的 HTTPS issuer；浏览器也能打开同一个 issuer。本机没有改任何集群。

## 起 OpenLDAP 并写入测试用户

```bash
docker network create idaas-dex-net

docker run -d --name idaas-dex-ldap --network idaas-dex-net \
  -e LDAP_ORGANISATION="Example Org" \
  -e LDAP_DOMAIN="example.org" \
  -e LDAP_ADMIN_PASSWORD="admin" \
  -p 1389:389 \
  osixia/openldap:1.5.0
```

等目录起来后写入用户和组。`userPassword: foo` 只用于本实验。

```ldif
dn: ou=People,dc=example,dc=org
objectClass: organizationalUnit
ou: People

dn: ou=Groups,dc=example,dc=org
objectClass: organizationalUnit
ou: Groups

dn: uid=janedoe,ou=People,dc=example,dc=org
objectClass: inetOrgPerson
objectClass: posixAccount
objectClass: shadowAccount
uid: janedoe
sn: Doe
givenName: Jane
cn: Jane Doe
displayName: Jane Doe
mail: janedoe@example.com
uidNumber: 10000
gidNumber: 10000
homeDirectory: /home/janedoe
userPassword: foo

dn: cn=k8s-users,ou=Groups,dc=example,dc=org
objectClass: groupOfNames
cn: k8s-users
member: uid=janedoe,ou=People,dc=example,dc=org
```

```bash
docker cp seed.ldif idaas-dex-ldap:/tmp/seed.ldif
docker exec idaas-dex-ldap ldapadd -x -H ldap://localhost:389 \
  -D cn=admin,dc=example,dc=org -w admin -f /tmp/seed.ldif

docker exec idaas-dex-ldap ldapwhoami -x -H ldap://localhost:389 \
  -D uid=janedoe,ou=People,dc=example,dc=org -w foo
```

本机这次 `ldapwhoami` 返回 `dn:uid=janedoe,ou=People,dc=example,dc=org`。用户绑不上，后面 Dex 登录也会失败，先修目录。

## 写 Dex 配置并启动

`issuer` 必须带路径 `/dex`，并和客户端、以及以后 kube-apiserver 里写的 URL 完全一致。容器之间用 Docker 网络名 `idaas-dex-ldap:389` 访问目录。

```yaml
issuer: http://127.0.0.1:5556/dex
storage:
  type: sqlite3
  config:
    file: /tmp/dex.db
web:
  http: 0.0.0.0:5556
connectors:
- type: ldap
  name: OpenLDAP
  id: ldap
  config:
    host: idaas-dex-ldap:389
    insecureNoSSL: true
    bindDN: cn=admin,dc=example,dc=org
    bindPW: admin
    usernamePrompt: Email Address
    userSearch:
      baseDN: ou=People,dc=example,dc=org
      filter: "(objectClass=person)"
      username: mail
      idAttr: DN
      emailAttr: mail
      nameAttr: cn
    groupSearch:
      baseDN: ou=Groups,dc=example,dc=org
      filter: "(objectClass=groupOfNames)"
      userMatchers:
      - userAttr: DN
        groupAttr: member
      nameAttr: cn
staticClients:
- id: kubernetes
  redirectURIs:
  - 'http://127.0.0.1:8000'
  name: Kubernetes
  secret: kubernetes-secret
oauth2:
  skipApprovalScreen: true
```

`bindPW` 写的是口令本身。口令里若有 `$`，官方要求改放到环境变量，再把变量名写进 `bindPW`。

```bash
docker run -d --name idaas-dex --network idaas-dex-net \
  -p 5556:5556 \
  -v "$PWD/config.yaml:/etc/dex/config.yaml:ro" \
  ghcr.io/dexidp/dex:v2.46.1 dex serve /etc/dex/config.yaml
```

日志里应出现 `dex_version=v2.46.1`、`config connector connector_id=ldap`，以及 `listening on ... 5556`。

生产环境把 `storage.type` 换成 `kubernetes`、PostgreSQL 或 MySQL，不要用 `memory`。issuer 改成 HTTPS。官方 Kubernetes 指南要求 API Server 信任 Dex 的证书，见 [Kubernetes Authentication Through Dex](https://dexidp.io/docs/guides/kubernetes/)。

## 验证 discovery 和登录

```bash
curl -sS http://127.0.0.1:5556/dex/.well-known/openid-configuration
curl -sS http://127.0.0.1:5556/dex/keys
```

本机 discovery 返回的 `issuer` 是 `http://127.0.0.1:5556/dex`，`scopes_supported` 含 `groups`，JWKS 里有 1 把 RSA 公钥。

浏览器打开：

```text
http://127.0.0.1:5556/dex/auth?client_id=kubernetes&redirect_uri=http://127.0.0.1:8000&response_type=code&scope=openid%20email%20groups%20profile&state=lab
```

用 `janedoe@example.com` / `foo` 登录。Dex 会 303 到 `http://127.0.0.1:8000?code=...&state=lab`。本机没有在 8000 起回调服务，所以浏览器最后会连接失败；地址栏里的 `code` 仍可用。

```bash
curl -sS -X POST http://127.0.0.1:5556/dex/token \
  -d 'grant_type=authorization_code' \
  -d 'code=粘贴上一步的 code' \
  -d 'redirect_uri=http://127.0.0.1:8000' \
  -d 'client_id=kubernetes' \
  -d 'client_secret=kubernetes-secret'
```

解开 ID Token 的 payload 后，本机看到：

```json
{
  "iss": "http://127.0.0.1:5556/dex",
  "aud": "kubernetes",
  "email": "janedoe@example.com",
  "name": "Jane Doe",
  "groups": ["k8s-users"]
}
```

Dex 日志对应一行 `login successful`，`groups=[k8s-users]`。没有 `groups` 时，先查 `groupSearch` 的 `baseDN`、`userMatchers`，以及登录请求有没有带 `groups` scope。

## Kubernetes 侧（未跑）

下面步骤没有在本机集群执行。kube-apiserver 仍可用旧的 OIDC 参数，issuer 必须等于 Dex discovery 里的值：

```text
--oidc-issuer-url=https://dex.example.com/dex
--oidc-client-id=kubernetes
--oidc-username-claim=email
--oidc-groups-claim=groups
--oidc-ca-file=/etc/kubernetes/pki/dex-ca.crt
```

Kubernetes 1.30 以后也可以改用 `AuthenticationConfiguration`。客户端不要再写已移除的 `auth-provider: oidc`。用 [kubelogin](https://github.com/int128/kubelogin) 做 exec 插件：

```yaml
users:
  - name: oidc
    user:
      exec:
        apiVersion: client.authentication.k8s.io/v1
        command: kubectl
        args:
          - oidc-login
          - get-token
          - --oidc-issuer-url=https://dex.example.com/dex
          - --oidc-client-id=kubernetes
```

kubelogin 的 `redirectURIs` 要包含它实际监听的本地地址，常见是 `http://localhost:8000` 和 `http://localhost:18000`。只写了实验里的 `http://127.0.0.1:8000` 时，换一种回调地址会失败。本机 `kubectl` 是 v1.38.0，没有安装 `kubectl oidc-login`。

RBAC 绑的是组名。若 API Server 加了 `--oidc-groups-prefix=oidc:`，Binding 里的组要写成 `oidc:k8s-users`。

## 失败路径

| 现象 | 本机看到的结果 | 处理 |
|------|----------------|------|
| discovery 少了 `/dex` | `GET /.well-known/openid-configuration` 返回 404 | issuer、curl、kube-apiserver 都带 `/dex` |
| 密码错 | 登录页 401，`Invalid Email Address and password.`；日志 `invalid password for user` | 先用 `ldapwhoami` 确认目录口令 |
| LDAP 仍走 389，但没写 `insecureNoSSL: true` | Dex 能启动，discovery 仍 200；登录 500，`Login error`；日志 `LDAP Result Code 200 "Network Error": EOF` | 改 LDAPS，或仅在隔离实验里打开该开关 |
| `redirect_uri` 未登记 | 400，`Unregistered redirect_uri.` | 与 `staticClients.redirectURIs` 逐字一致 |
| `client_id` 写错 | 400，`Invalid client_id provided.` | 对上 `staticClients.id` |
| 换 token 时 secret 错 | 401，`{"error":"invalid_client","error_description":"Invalid client credentials."}` | 对上 `staticClients.secret` |
| 用户能登录但 RBAC 仍 403 | 本页未在集群复现 | 查 ID Token 是否含 `groups`，以及 Binding 是否带了 groups prefix |

`email` claim 为空时，把 `--oidc-username-claim` 改成别的字段前，先确认 LDAP `emailAttr` 真能读到 `mail`。

## 回滚

实验环境：

```bash
docker rm -f idaas-dex idaas-dex-ldap
docker network rm idaas-dex-net
```

若已经改过 kube-apiserver：去掉 OIDC 参数或 `AuthenticationConfiguration` 里对应的 issuer，恢复原来的客户端证书或静态 kubeconfig。Dex 停掉后，旧的 exec 插件用户会立刻认证失败。回滚后用原来的凭据执行 `kubectl get pods`。这一步未在本机集群执行。

## 本页停在哪

本页只记录 OpenLDAP → Dex → OIDC 令牌的实验步骤、验证和失败路径。Dex 的定位见 [Dex 把上游身份转成 OIDC，不接管用户库](/docs/implementation/dex-identity/)。Keycloak 当上游见 [Dex + Keycloak 联合身份](/docs/solution-blogs/dex-keycloak-federation/)。单集群且用户已在 Keycloak 时，见 [Keycloak 直连 Kubernetes OIDC](/docs/solution-blogs/keycloak-kubernetes-rbac/)。
