# Soaig portal, instructions for coding agents

This repository holds the admin portal of [Soaig](https://github.com/soaig-org/soaig-core), the minimalist and open source API Gateway + APP Gateway + AI Gateway + WAF. It is a static application (React, TypeScript, Vite) that the control plane serves under `/portal/`, and a pure client of the Admin API. The contract is `api/openapi.yaml` in soaig-core.

## Structure

| Folder | Content |
| --- | --- |
| `src/api/` | Client of the Admin API, its types, the session |
| `src/app/` | Frame of the pages, router, sign in, command palette, theme |
| `src/fleet/` | Gateways, their traffic and its countries, the requests as they arrive, the tokens that let them join. `tools/world-map.mjs` writes `worldMap.ts` |
| `src/infrastructure/` | Map of what is deployed: its data, its layout, its drawing |
| `src/security/` | Attacks that the plugin `waf` found, the exceptions for the false ones, banned addresses and mode "under attack" |
| `src/quotas/` | What the consumers used of their tokens, from the plugin `token-budget` |
| `src/costs/` | What the calls of each month cost, from the plugin `pricing` |
| `src/publish/` | A first API in a few questions, then its key and its first call |
| `src/objects/` | Services, routes, upstreams, consumers, keys and plugins: lists and forms |
| `src/plugins/` | Plugins of an object or of a workspace and their order, path of a request through them |
| `src/forms/` | Form generated from a JSON Schema |
| `src/configuration/` | A whole workspace as one file, and what differs between two of them |
| `src/workspaces/` | Workspaces: list, plugins and limits of each one |
| `src/alerts/`, `src/statusPage/` | Who receives the problems by email, public status page of a workspace |
| `src/account/` | Who is signed in, their rights, password and tokens |
| `src/users/`, `src/groups/`, `src/audit/` | Users, groups of the identity provider and their rights, audit log |
| `src/signUp/` | Accounts that people create themselves: their forms, and who may do it |
| `src/secondFactor/` | Second factor: what the sign in asks after the password, the application of an account, the settings of the administrator |
| `src/certificates/` | Certificates of a workspace: its domains, its clients, and the servers behind its services |
| `src/clusters/` | Clusters of gateways and the workspaces that they serve |
| `src/marketplace/` | Plugins to install on the gateways, those that an update took away, their versions, and those that an administrator sends as files |
| `src/settings/` | Active settings of the control plane and of the gateways |
| `src/mcp/` | Services offered to AI agents, from their OpenAPI document |
| `src/i18n/` | Translations, `fr.schemas.ts` for the texts of the JSON Schemas |
| `src/ui/`, `src/styles/` | Shared components, styles. `site.css` holds what comes from soaig.org |
| `src/testing/` | Fake Admin API and helpers of the unit tests |
| `e2e/` | Tests in a browser, on a real control plane and gateway |
| `tools/` | Development stack with its identity provider, its mailbox and its marketplace, check of the commit messages |

## Commands

```bash
npm run dev                     # portal on http://localhost:8002/portal/
tools/stack.sh                  # control plane and gateway, in Docker
npm run fix                     # format and lint
npm run typecheck
npm test                        # unit tests and coverage
npm run build && npm run e2e    # needs the stack
```

## Rules of this repository

- The portal only uses the public Admin API. What it needs and does not find there is first added to the contract, in soaig-core.
- The tab only keeps half of the token of a session, a cookie holds the other one. Never store a whole token.
- A form never knows a plugin: everything comes from its JSON Schema. Its logo comes with its manifest and is only shown as an image. Only the French of the official plugins is written here, in `src/i18n/fr.plugins.ts`: a new one comes with its translation.
- The control plane serves the portal with a strict Content Security Policy: no inline script or `style` element, nothing loaded from another host.
- A text is written in English in `t("…")`, with its French translation in the same commit. The tests find the missing ones.
- Colors come from the variables in `src/styles/base.css`, which hold the light and the dark value. Violet and pink are lights, never the color of a text, except in code. They only shine in the dark theme: the light one is light everywhere, the menu, the charts and the code included. Only the sign in page is dark in both.
- Every screen works with the keyboard and passes the axe checks, in both themes.
- Coverage stays above 95%. Never lower a threshold, disable a rule or skip a test to pass.

## Rules of every Soaig repository

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/): `type: subject` or `type(scope): subject`, 72 characters at most. Types: feat, fix, docs, test, refactor, perf, build, ci, chore. One subject for each commit.
- **Branches**: `main` only changes through a pull request whose checks pass. Never force push to it.
- **One issue for each branch**: open an issue in the repository first, or take an open one, then name the branch `type/issue-description`, with the types of the commits, in lowercase: `feat/123-short-description`. A name given by a tool, such as `claude/…`, is not one: create the right branch before the first push. The pull request says `Closes #123`. A change in several repositories has an issue and a branch in each.
- **Hooks**: run `lefthook install` once. Do not bypass them with `--no-verify`.
- **Clean code**: small functions with one purpose, names that explain, no dead code. A comment says why, not what.
- **Tests** come with the code, and a bug fix comes with a test that fails without it.
- **Original work**: never start from the code, the schemas or the documentation of a competing product. Start from the need, from a standard or from the documentation of the tools that we use. A table or an algorithm that comes from a standard names it in a comment.
- **Minimalism**: prefer less code, and add a dependency only when there is no reasonable way without it.
- **Security**: never commit a secret, not even for tests. Certificates and development tokens are generated on the machine, and [gitleaks](https://github.com/gitleaks/gitleaks) checks every commit. GitHub Actions are pinned by commit SHA, with the smallest permissions.
- **Documentation** is in simple English, changes with the code, and never announces what does not exist or a number that was not measured.
- **License**: Apache 2.0. Do not add code under an incompatible one.
