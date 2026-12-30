<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/soaig-org/.github/main/assets/soaig-logo-dark.svg">
    <img src="https://raw.githubusercontent.com/soaig-org/.github/main/assets/soaig-logo.svg" width="120" alt="Soaig">
  </picture>
</p>

# soaig-portal

[![Product: Soaig](https://img.shields.io/badge/product-Soaig-1B1F3B)](https://soaig.org)
[![CI](https://github.com/soaig-org/soaig-portal/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/soaig-org/soaig-portal/actions/workflows/ci.yml?query=branch%3Amain)
[![TypeScript coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fsoaig-org%2Fsoaig-portal%2Fbadges%2FTypeScript.json)](https://github.com/soaig-org/soaig-portal/actions/workflows/badges.yml)

Admin portal of [Soaig](https://soaig.org), the minimalist and open source API Gateway + APP Gateway + AI Gateway + WAF. It shows the gateways and their traffic as it happens, and it edits their configuration.

[Documentation](https://soaig.org/docs/) · [Roadmap](https://soaig.org/roadmap/) · [Discord](https://discord.gg/WNWESv4jex) · [All repositories](https://github.com/soaig-org)

> [!WARNING]
> Soaig is not ready for production before version 1.0. The versions until then are there to try it. The [control plane](https://github.com/soaig-org/soaig-core) includes the portal.

## What it does

- **Fleet**: the requests per second, the errors and the state of each gateway, read again every 5 seconds. Each workspace has its line too: its services in trouble, its requests, its errors and its active consumers.
- **Configuration**: services, routes, upstreams, consumers, API keys and plugins, in each workspace. The forms come from the JSON Schemas of the control plane, so a new plugin has its form without a change here. A switch turns a plugin off and keeps its settings.
- **The same in code**: the button "Code" of each form shows the YAML and the `curl` command that do the same thing. A whole workspace can be exported, edited, reviewed and applied as one file.
- **AI agents**: give the OpenAPI document of a service, choose the operations, and the gateway offers them as MCP tools. A tool can have an interface, that chat applications with MCP Apps show in the conversation. The page then shows how to connect an agent.
- **Infrastructure**: a map of the control plane, the clusters and their gateways, the workspaces and their services, and the active consumers. Each service shows OK or its last HTTP error.
- **Token budgets**: the tokens that each consumer used of its budget, the closest to their limit first.
- **Costs**: what the calls of a month cost by consumer, service, route or workspace, with an estimate for the end of the month and an export as CSV. The menu shows it once a call has a price.
- **Clusters**: the gateways of each project, and the workspaces that they receive.
- **Marketplace**: install a plugin on every gateway, change its version or remove it, without a restart. A warning tells when it comes from a third party. Everyone can look at the plugins, only an administrator installs one.
- **System settings**: the active settings of the control plane and of each gateway, what differs from the defaults, and a button that copies them all as JSON. The secrets are never shown. Only for administrators.
- **Managers**: who to ask about each workspace, with a button that opens an email to them. An administrator chooses them among the users.
- **Accounts**: users with a role in each workspace, their personal tokens, and the audit log, which shows who changed what, field by field. People can also sign in with an OpenID Connect provider, with the rights of their groups. A viewer sees no button that the control plane would refuse.
- **For everyone**: English and French, light and dark, keyboard (`Ctrl K` or `⌘K` goes anywhere), phone.

The portal is a pure client of the [Admin API](https://github.com/soaig-org/soaig-core/blob/main/api/openapi.yaml): it has no access of its own, and everything it does can be done without it. The first sign in uses the administrator token, to create the users. The browser tab forgets the session when it is closed.

## Develop

You need Node.js 22 or later, and Docker.

```bash
npm install       # also installs the Git hooks
tools/stack.sh    # starts a control plane and a gateway with the official plugins
npm run dev       # http://localhost:8002/portal/
```

The token to sign in is `SOAIG_ADMIN_TOKEN` in the `.env` file that `tools/stack.sh` creates. `tools/stack.sh down --volumes` removes everything. Do it once if PostgreSQL says that its data comes from an older version: this stack only holds test data.

To use another control plane, run `SOAIG_ADMIN_URL=https://… npm run dev`.

| Command | What it does |
| --- | --- |
| `npm run fix` | Formats and lints the code with [Biome](https://biomejs.dev) |
| `npm test` | Unit tests, with their coverage |
| `npm run build && npm run e2e` | Tests the built portal in a browser, on the real control plane and gateway |

The hooks check the format and the secrets of each commit ([gitleaks](https://github.com/gitleaks/gitleaks) if it is installed), its message, and the types and unit tests before a push. The structure of the code and its rules are in [`AGENTS.md`](AGENTS.md).

To contribute, read the [guide](https://github.com/soaig-org/.github/blob/main/CONTRIBUTING.md). To report a vulnerability, follow the [security policy](https://github.com/soaig-org/.github/blob/main/SECURITY.md).

## License

[Apache 2.0](LICENSE). The build writes the licenses of the libraries and fonts of the portal in `licenses.md`. Those of the whole project are in [`THIRD_PARTY.md`](https://github.com/soaig-org/soaig-core/blob/main/THIRD_PARTY.md), in soaig-core.
