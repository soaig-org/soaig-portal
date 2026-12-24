// An OpenID Connect provider for the development stack: whoever asks is who they
// say. It keeps nothing: the code holds what the person typed.
import { createSign, generateKeyPairSync } from "node:crypto";
import { createServer } from "node:http";

const ISSUER = "http://localhost:9000";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const decode = (text) => JSON.parse(Buffer.from(text, "base64url"));

function sign(claims) {
  const content = `${encode({ alg: "RS256", kid: "1" })}.${encode(claims)}`;
  return `${content}.${createSign("RSA-SHA256").update(content).sign(privateKey, "base64url")}`;
}

function identityToken(code) {
  const { name, groups, nonce, client } = decode(code);
  const now = Math.floor(Date.now() / 1000);
  const claims = { sub: name, preferred_username: name, email: name, groups: groups.split(/[\s,]+/), nonce };
  return sign({ iss: ISSUER, aud: client, iat: now, exp: now + 60, ...claims });
}

const PAGE = `<!doctype html><html lang="en"><title>Identity provider</title><h1>Who are you?</h1>
<form action="/answer"><input type="hidden" name="request">
<p><label>Name <input name="name" required></label>
<p><label>Groups <input name="groups"></label>
<p><button>Continue</button></form>
<script>document.forms[0].request.value = location.search</script></html>`;

const pages = {
  "/.well-known/openid-configuration": () => ({
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/authorize`,
    token_endpoint: `${ISSUER}/token`,
    jwks_uri: `${ISSUER}/keys`,
    id_token_signing_alg_values_supported: ["RS256"],
  }),
  "/keys": () => ({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "1", alg: "RS256", use: "sig" }] }),
  "/authorize": () => PAGE,
  "/answer"(form) {
    const request = new URLSearchParams(form.get("request"));
    const person = { name: form.get("name"), groups: form.get("groups") };
    const code = encode({ ...person, nonce: request.get("nonce"), client: request.get("client_id") });
    return new URL(
      `${request.get("redirect_uri")}?${new URLSearchParams({ code, state: request.get("state") })}`,
    );
  },
  "/token": (form) => ({
    access_token: "unused",
    token_type: "Bearer",
    id_token: identityToken(form.get("code")),
  }),
};

createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, ISSUER);
  const body = Buffer.concat(await Array.fromAsync(request)).toString();
  const answer = pages[pathname]?.(body ? new URLSearchParams(body) : searchParams);
  if (answer === undefined) response.writeHead(404).end();
  else if (answer instanceof URL) response.writeHead(302, { Location: answer.href }).end();
  else if (typeof answer === "string") response.writeHead(200, { "Content-Type": "text/html" }).end(answer);
  else response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(answer));
}).listen(9000);
