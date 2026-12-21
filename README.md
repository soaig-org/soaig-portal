<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/soaig-org/.github/main/assets/soaig-logo-dark.svg">
    <img src="https://raw.githubusercontent.com/soaig-org/.github/main/assets/soaig-logo.svg" width="120" alt="Soaig">
  </picture>
</p>

# soaig-portal

Admin portal of [Soaig](https://github.com/soaig-org), the open source API gateway.

**Not started yet.** The portal comes after the first version of the gateway. The work happens in [soaig-core](https://github.com/soaig-org/soaig-core) for now. Ideas are welcome on [Discord](https://discord.gg/WNWESv4jex).

What is decided:

- The portal is a pure client of the Admin API, whose contract is [`api/openapi.yaml`](https://github.com/soaig-org/soaig-core/blob/main/api/openapi.yaml). It has no privileged access.
- It is optional. The control plane serves its static files, and a setting turns it off.
- Plugin forms are generated from the JSON Schema of each plugin.

Licensed under the [Apache License 2.0](LICENSE).
