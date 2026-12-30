import type { NewServerCertificate, NewServerRenewal } from "../api/types";

interface Sample {
  label: string;
  code: string;
}

/** How a server uses the file of its certificate. Without a key in it, the one of the server. */
export function certificateSamples(issued: NewServerCertificate): [Sample, ...Sample[]] {
  const { service, host, private_key } = issued;
  const file = `/etc/soaig/${service}.pem`;
  const key = private_key ? file : `/etc/soaig/${service}.key`;
  return [
    {
      label: "nginx",
      code: `server {
    listen 443 ssl;
    server_name ${host};
    ssl_certificate     ${file};
    ssl_certificate_key ${key};
}
`,
    },
    { label: "Caddy", code: `${host} {\n    tls ${file} ${key}\n}\n` },
  ];
}

/** How the usual clients of ACME ask for the certificates of a service. */
export function renewalSamples(renewal: NewServerRenewal, host: string): [Sample, ...Sample[]] {
  const { key_id, secret, service } = renewal;
  const directory = directoryOf(renewal);
  return [
    {
      label: "nginx",
      code: `# With the module ngx_http_acme_module.
# /etc/soaig/${service}.secret holds the secret, alone.
resolver 127.0.0.53; # Your DNS server.
acme_issuer soaig {
    uri ${directory};
    external_account_key ${key_id} /etc/soaig/${service}.secret;
    ssl_trusted_certificate /etc/soaig/ca.crt;
    state_path /var/cache/nginx/acme-soaig;
    accept_terms_of_service;
}
acme_shared_zone zone=ngx_acme_shared:1M;

server {
    listen 443 ssl;
    server_name ${host};
    acme_certificate soaig;
    ssl_certificate       $acme_certificate;
    ssl_certificate_key   $acme_certificate_key;
    ssl_certificate_cache max=2;
}
`,
    },
    {
      label: "Caddy",
      code: `${host} {
    tls {
        issuer acme {
            dir ${directory}
            trusted_roots /etc/soaig/ca.crt
            eab ${key_id} ${secret}
        }
    }
}
`,
    },
    {
      label: "Certbot",
      code: `export REQUESTS_CA_BUNDLE=/etc/soaig/ca.crt
certbot certonly --standalone --non-interactive --agree-tos \\
  --register-unsafely-without-email \\
  --server ${directory} \\
  --eab-kid ${key_id} \\
  --eab-hmac-key ${secret} \\
  --domain ${host}
`,
    },
  ];
}

/** The clients of ACME only speak HTTPS: the address of a page in HTTP is not the one that they need. */
export const isOnHttps = () => window.location.protocol === "https:";

export function directoryOf({ directory }: NewServerRenewal): string {
  return `https://${isOnHttps() ? window.location.host : "CONTROL_PLANE"}${directory}`;
}
