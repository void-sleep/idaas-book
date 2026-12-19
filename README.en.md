# IDaaS Book

A professional Chinese IDaaS / IAM book, from identity fundamentals and OAuth, OIDC, and SAML to SSO, authorization, security, and Zero Trust in production.

[Read online](https://idaas.xlabs.club) · [简体中文](./README.md)

[![Deploy](https://img.shields.io/github/actions/workflow/status/void-sleep/idaas-book/.github%2Fworkflows%2Fgh-pages.yml?label=deploy)](https://github.com/void-sleep/idaas-book/actions/workflows/gh-pages.yml)
[![License](https://img.shields.io/badge/License-CC%20BY--NC%204.0-blue)](https://creativecommons.org/licenses/by-nc/4.0/)

---

## What is this?

An identity system is more than a login page. Where accounts come from, how authentication differs from authorization, how systems share a session, where permission boundaries sit, and how audit and security hold up in production are separate problems.

The text starts with identity and access management fundamentals, then why OAuth, OIDC, SAML, and related protocols work the way they do, then SSO, multi-factor authentication, federation, audit, authorization models, security practice, and Zero Trust. Implementation is its own part and will keep expanding with the field. The book is not tied to a single product.

## Why this book

Material on identity is scattered across protocol documents, product manuals, and troubleshooting notes. This book gathers fundamentals, protocols, capabilities, and production practice into one readable line, so the field is easier to grasp.

The hard part of starting is the boundaries: authentication and authorization, OAuth and OIDC, SSO and federation. The text separates those questions and says where to begin.

In production the same problems return: choosing a path, configuring it, and diagnosing failures. Implementation, solution notes, and the blog record common approaches and failure paths, so readers can avoid the usual detours.

## What it covers

- [Guide](https://idaas.xlabs.club/docs/): sections and where to start.
- [Foundations](https://idaas.xlabs.club/docs/fundamentals/): IDaaS / IAM, authentication versus authorization, identity lifecycle.
- [Protocols](https://idaas.xlabs.club/docs/protocols/): OAuth 2.0 / 2.1, OIDC, SAML, LDAP, SCIM, JWT, and their security boundaries.
- [Capabilities](https://idaas.xlabs.club/docs/core-capabilities/): SSO, MFA and Passkey, federation, audit and compliance.
- [Implementation](https://idaas.xlabs.club/docs/implementation/): open-source options, selection, gateway and application integration, production deployment.
- [Keycloak](https://idaas.xlabs.club/docs/keycloak/): deployment, themes, Admin API, hardening, and troubleshooting.
- [Advanced](https://idaas.xlabs.club/docs/advanced-topics/): RBAC / ABAC / ReBAC, sessions, multi-tenancy, security practice, Zero Trust.
- [Solutions](https://idaas.xlabs.club/docs/solution-blogs/): reproducible configuration, verification, and rollback notes.
- [Glossary](https://idaas.xlabs.club/docs/glossary/): term lookup.
- [Blog](https://idaas.xlabs.club/blog/): short posts on troubleshooting and production issues.

## Contributing

Technical errors, outdated content, and reproducible notes are welcome.

[Issues](https://github.com/void-sleep/idaas-book/issues) · [Pull requests](https://github.com/void-sleep/idaas-book/pulls)

### Repository layout

```text
.
├── astro.config.mjs          # site and sidebar
├── public/                   # static files
├── src/
│   ├── assets/               # processed assets
│   ├── content/docs/         # source
│   │   ├── index.md          # home
│   │   ├── blog/             # blog
│   │   └── docs/             # chapters
│   ├── overrides/            # component overrides
│   ├── plugins/
│   └── styles/
└── README.md
```

### Build

The site deploys from `main`. Node.js 26 and pnpm.

```bash
pnpm install
pnpm run dev      # http://localhost:4321
pnpm run build    # dist/
```

## License

Content: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The site is built with [Astro](https://github.com/withastro/astro).
