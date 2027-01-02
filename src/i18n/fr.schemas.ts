/**
 * French for the texts of soaig-core: fields, descriptions and plugins. They come from its JSON Schemas at
 * run time. A text that changed there is shown in English until it is translated here again.
 */
export const frSchemas: Record<string, string> = {
  // Fields
  "Accept client id": "Accepter l’identifiant du client",
  "Alert at": "Seuil d’alerte",
  Algorithms: "Algorithmes",
  Aliases: "Alias",
  Allow: "Autoriser",
  Audiences: "Audiences",
  Authorities: "Autorités",
  Balancing: "Répartition",
  "Batch size": "Taille des lots",
  Body: "Corps",
  Budgets: "Budgets",
  By: "Compter par",
  "Cache write": "Écriture du cache",
  "Cached input": "Entrée lue du cache",
  "Client certificate": "Certificat client",
  Config: "Réglages",
  "Connect timeout": "Délai de connexion",
  "Consumer claim": "Claim du consumer",
  "Consumer required": "Consumer obligatoire",
  Credentials: "Identifiants",
  "Custom id": "Identifiant externe",
  Delay: "Délai",
  Deny: "Refuser",
  Echo: "Renvoyer",
  Enabled: "Activé",
  Endpoint: "Adresse du collecteur",
  "Expected output": "Sortie prévue",
  "Expires at": "Expiration",
  "Exposed headers": "En-têtes exposés",
  "Flush interval": "Intervalle d’envoi",
  Fallbacks: "Fournisseurs de secours",
  Format: "Format",
  Groups: "Groupes",
  "Header name": "Nom de l’en-tête",
  "Header names": "Noms des en-têtes",
  Headers: "En-têtes",
  "Health check": "Contrôle de santé",
  "Healthy after": "Rétablie après",
  "Hide credentials": "Masquer les identifiants",
  "Hide headers": "Masquer les en-têtes",
  Host: "Hôte",
  Hosts: "Hôtes",
  Input: "Entrée",
  Interval: "Intervalle",
  Issuer: "Émetteur",
  "Jwks uri": "Adresse JWKS",
  "Keep sessions": "Garder les sessions",
  Leeway: "Tolérance",
  Limit: "Limite",
  Limits: "Limites",
  "Max age": "Durée maximale",
  "Max body size": "Taille maximale du corps",
  "Max body bytes": "Taille maximale des corps",
  "Max bytes": "Taille maximale",
  Hide: "Masquer",
  "Max calls": "Nombre maximal d’appels",
  "Max repeats": "Nombre maximal de répétitions",
  "Max tokens": "Nombre maximal de tokens",
  Methods: "Méthodes",
  Notes: "Notes",
  Models: "Modèles",
  Origins: "Origines",
  Output: "Sortie",
  Path: "Chemin",
  "Path type": "Type de chemin",
  Paths: "Chemins",
  "Per consumer": "Par consumer",
  "Preserve host": "Conserver l’hôte",
  Port: "Port",
  Priority: "Priorité",
  Protocol: "Protocole",
  "Public key": "Clé publique",
  Query: "Paramètres d’URL",
  "Query name": "Nom du paramètre",
  "Query names": "Noms des paramètres",
  "Read timeout": "Délai de lecture",
  Remove: "Retirer",
  Resource: "Ressource",
  Retries: "Nouvelles tentatives",
  Route: "Route",
  "Sampling ratio": "Part échantillonnée",
  Scopes: "Scopes",
  Secret: "Secret",
  "Service name": "Nom du service",
  "Session header": "En-tête de session",
  "Session ttl": "Durée d’une session",
  Set: "Définir",
  Shared: "Partagé",
  Status: "Statut",
  "Stream usage": "Consommation des flux",
  "Strip path": "Retirer le chemin",
  Targets: "Cibles",
  Timeout: "Délai",
  Tokens: "Tokens",
  "Unhealthy after": "En panne après",
  Url: "Adresse",
  Weight: "Poids",
  Weights: "Poids",
  Window: "Fenêtre",
  "Write timeout": "Délai d’écriture",

  Schemes: "Schémas",

  // Descriptions of the objects
  "What people should know about this service, on several lines. Everyone who reads the workspace sees it, so write no secret there. The gateways never receive it.":
    "Ce qu’il faut savoir sur ce service, sur plusieurs lignes. Tous ceux qui lisent le workspace le voient : n’y écrivez aucun secret. Les gateways ne le reçoivent jamais.",
  "What people should know about this route, on several lines. Everyone who reads the workspace sees it, so write no secret there. The gateways never receive it.":
    "Ce qu’il faut savoir sur cette route, sur plusieurs lignes. Tous ceux qui lisent le workspace le voient : n’y écrivez aucun secret. Les gateways ne le reçoivent jamais.",
  "What people should know about this consumer, on several lines. Everyone who reads the workspace sees it, so write no secret there. The gateways never receive it.":
    "Ce qu’il faut savoir sur ce consumer, sur plusieurs lignes. Tous ceux qui lisent le workspace le voient : n’y écrivez aucun secret. Les gateways ne le reçoivent jamais.",
  "Unique name in the workspace. It never changes.": "Nom unique dans le workspace. Il ne change jamais.",
  "Host name of the API. It is also the Host header and the TLS name.":
    "Nom d’hôte de l’API. C’est aussi l’en-tête Host et le nom TLS.",
  // Since the gRPC services, in the version 0.4.0.
  "How the gateway calls the API. The ones that end in s use TLS. WebSocket works with http and https.":
    "Comment la gateway appelle l’API. Ceux qui se terminent par s utilisent TLS. WebSocket fonctionne avec http et https.",
  "Defaults to 80 for http and grpc, 443 for https and grpcs.":
    "Par défaut, 80 en http et grpc, 443 en https et grpcs.",
  "Prefix added to every request path. A gRPC service has none.":
    "Préfixe ajouté au chemin de chaque requête. Un service gRPC n’en a pas.",
  "Other attempts when the API cannot be reached, does not answer in time or answers 502, 503 or 504. A POST, a PATCH or a gRPC call that was already sent is never repeated.":
    "Autres tentatives quand l’API est injoignable, ne répond pas à temps ou répond 502, 503 ou 504. Un POST, un PATCH ou un appel gRPC déjà envoyé n’est jamais répété.",
  "Also accepts the certificates that the control plane created for the servers of the workspace. The public authorities are then not accepted. With https.":
    "Accepte aussi les certificats que le control plane a créés pour les serveurs du workspace. Les autorités publiques ne sont alors plus acceptées. Avec https.",
  "Workspace authority": "Autorité du workspace",
  "Largest request body, in bytes. Without it, SOAIG_MAX_BODY_SIZE of the gateway applies. SOAIG_BODY_SIZE_CEILING applies in any case. Not for gRPC, whose servers limit the size of the messages.":
    "Plus grand corps de requête, en octets. Sans lui, SOAIG_MAX_BODY_SIZE de la gateway s’applique. SOAIG_BODY_SIZE_CEILING s’applique dans tous les cas. Sans objet pour gRPC, dont les serveurs limitent la taille des messages.",
  "Milliseconds without any byte of the answer, for each attempt. Raise it for the gRPC streams and the WebSocket connections that stay silent.":
    "Millisecondes sans aucun octet de la réponse, pour chaque tentative. À augmenter pour les flux gRPC et les connexions WebSocket qui restent silencieux.",
  "Path prefixes, matched on segment boundaries. For gRPC, /package.Service or /package.Service/Method.":
    "Préfixes de chemin, comparés segment par segment. Pour gRPC, /package.Service ou /package.Service/Methode.",
  "Remove the matched prefix before calling the service. No effect on gRPC, whose paths name the methods.":
    "Retirer le préfixe trouvé avant d’appeler le service. Sans effet sur gRPC, dont les chemins nomment les méthodes.",
  "With grpc and grpcs, the targets must offer the service grpc.health.v1.Health of gRPC.":
    "Avec grpc et grpcs, les cibles doivent offrir le service grpc.health.v1.Health de gRPC.",
  "Any status below 400 is a success. Not used for gRPC.":
    "Tout statut inférieur à 400 est un succès. Pas utilisé pour gRPC.",
  "Defaults to 80 for http and 443 for https.": "Par défaut, 80 en http et 443 en https.",
  "Prefix added to every request path.": "Préfixe ajouté au chemin de chaque requête.",
  "Upstream that provides the addresses. Without it, requests go to host.":
    "Upstream qui fournit les adresses. Sans lui, les requêtes vont vers l’hôte.",
  "Other attempts after a connection failure.": "Autres tentatives après un échec de connexion.",
  "Milliseconds.": "En millisecondes.",
  "Other attempts when the API cannot be reached, does not answer in time or answers 502, 503 or 504. A POST or a PATCH that was already sent is never repeated.":
    "Autres tentatives quand l’API est injoignable, ne répond pas à temps ou répond 502, 503 ou 504. Un POST ou un PATCH déjà envoyé n’est jamais répété.",
  "Milliseconds to connect, for each attempt.": "Millisecondes pour se connecter, à chaque tentative.",
  "Milliseconds between two writes of the request, for each attempt.":
    "Millisecondes entre deux écritures de la requête, à chaque tentative.",
  "Milliseconds without any byte of the answer, for each attempt.":
    "Millisecondes sans aucun octet de la réponse, à chaque tentative.",
  "Replaces the retries of the service.": "Remplace les tentatives du service.",
  "Milliseconds. Replaces the connect_timeout of the service.":
    "En millisecondes. Remplace le connect_timeout du service.",
  "Milliseconds. Replaces the write_timeout of the service.":
    "En millisecondes. Remplace le write_timeout du service.",
  "Milliseconds. Replaces the read_timeout of the service.":
    "En millisecondes. Remplace le read_timeout du service.",
  "Largest request body, in bytes. Without it, SOAIG_MAX_BODY_SIZE of the gateway applies. SOAIG_BODY_SIZE_CEILING applies in any case.":
    "Taille maximale du corps des requêtes, en octets. Sans elle, SOAIG_MAX_BODY_SIZE de la gateway s’applique. SOAIG_BODY_SIZE_CEILING s’applique dans tous les cas.",
  "Consumer that owns the key.": "Consumer à qui appartient la clé.",
  "Service that receives the requests.": "Service qui reçoit les requêtes.",
  "When false, the gateways refuse its requests with a 503. The route keeps its place: no other route takes them.":
    "Si désactivé, les gateways refusent ses requêtes avec un 503. La route garde sa place : aucune autre route ne les prend.",
  "When false, the gateways refuse the requests of all its routes with a 503.":
    "Si désactivé, les gateways refusent les requêtes de toutes ses routes avec un 503.",
  "Exact hosts, or *.example.com.": "Hôtes exacts, ou *.example.com.",
  "Exact hosts, or *.example.com. Without any, the hosts of the workspace.":
    "Hôtes exacts, ou *.example.com. Sans aucun, ceux du workspace.",
  "Path prefixes, matched on segment boundaries.": "Préfixes de chemin, comparés segment par segment.",
  "With exact, a request must have one of the paths, and nothing after it.":
    "Avec exact, une requête doit avoir un des chemins, sans rien après.",
  "Accepted values for each header.": "Valeurs acceptées pour chaque en-tête.",
  "Chooses between routes with the same host and path. The highest wins.":
    "Départage les routes de même hôte et de même chemin. La plus haute l’emporte.",
  "Remove the matched prefix before calling the service.":
    "Retire le préfixe reconnu avant d’appeler le service.",
  "Send the Host header of the client.": "Transmet l’en-tête Host du client.",
  "Share of the traffic. 0 drains the target.": "Part du trafic. 0 vide la cible.",
  "With in_turn, each target gets its share of the requests. With least_requests, a request goes to the target that has the fewest in progress for its weight, which suits streams, WebSocket and requests of very different lengths. Each gateway only counts its own requests.":
    "Avec in_turn, chaque cible reçoit sa part des requêtes. Avec least_requests, une requête va à la cible qui en a le moins en cours pour son poids, ce qui convient aux flux, à WebSocket et aux requêtes de durées très différentes. Chaque gateway ne compte que ses propres requêtes.",
  "Sends the requests of a browser to the same target, with a cookie (sticky sessions). When this target fails, another one takes the session. A target of weight 0 keeps its sessions and gets no new one.":
    "Envoie les requêtes d’un navigateur à la même cible, avec un cookie (sessions collantes). Quand cette cible échoue, une autre prend la session. Une cible de poids 0 garde ses sessions et n’en reçoit pas de nouvelle.",
  "Requests sent by each gateway to its targets. A target that fails them gets no traffic. When all of them fail, they all get traffic again.":
    "Requêtes envoyées par chaque gateway à ses cibles. Une cible qui échoue ne reçoit plus de trafic. Quand toutes échouent, elles en reçoivent toutes à nouveau.",
  "Name for the Host header and the certificate. By default, the host of the target. With https, when every service of the upstream names its own authorities, the host of the first of them by name.":
    "Nom pour l’en-tête Host et le certificat. Par défaut, l’hôte de la cible. Avec https, quand tous les services de l’upstream nomment leurs propres autorités, l’hôte du premier d’entre eux par nom.",
  "Any status below 400 is a success.": "Tout statut inférieur à 400 est un succès.",
  "Seconds between two checks.": "Secondes entre deux contrôles.",
  "Seconds to connect, then to wait for the answer.":
    "Secondes pour se connecter, puis pour attendre la réponse.",
  "Successes in a row before a target gets traffic again.":
    "Succès de suite avant qu’une cible reçoive à nouveau du trafic.",
  "Failures in a row before a target loses its traffic.":
    "Échecs de suite avant qu’une cible perde son trafic.",
  "Identifier of the consumer in your own systems, unique in the workspace. The jwt plugin finds consumers by it.":
    "Identifiant du consumer dans vos systèmes, unique dans le workspace. Le plugin jwt s’en sert pour retrouver les consumers.",
  "Changes when the plugin runs: the highest number is first. Without it, the one of the plugin applies.":
    "Change le moment où le plugin s’exécute : le plus grand nombre passe en premier. Sans valeur, celui du plugin s’applique.",
  "Limits the plugin to a service.": "Limite le plugin à un service.",
  "Limits the plugin to a route.": "Limite le plugin à une route.",
  "Limits the plugin to a consumer. Can be combined with a service or a route.":
    "Limite le plugin à un consumer. Se combine avec un service ou une route.",

  "HTTP methods that the route accepts. Without any, all of them.":
    "Méthodes HTTP que la route accepte. Sans aucune, toutes.",
  "How the client must call, for instance `http` for a route that redirects to HTTPS. Without any, both.":
    "Comment le client doit appeler, par exemple `http` pour une route qui redirige vers HTTPS. Sans aucun, les deux.",

  // Plugins
  AI: "IA",
  authentication: "authentification",
  authorization: "autorisation",
  observability: "observabilité",
  security: "sécurité",
  traffic: "trafic",
  transformation: "transformation",
  other: "autres",
  "Allows or denies consumers according to their groups.":
    "Autorise ou refuse les consumers selon leurs groupes.",
  "Adds an identifier to follow a request across services.":
    "Ajoute un identifiant pour suivre une requête d’un service à l’autre.",
  "Lets browsers call an API from another origin.":
    "Permet aux navigateurs d’appeler une API depuis une autre origine.",
  "Sends an entry for each request to an HTTP server, in batches.":
    "Envoie une entrée par requête à un serveur HTTP, par lots.",
  "Allows or denies clients according to their address.":
    "Autorise ou refuse les clients selon leur adresse.",
  "Identifies the consumer from a signed token, such as those of an OpenID Connect provider.":
    "Identifie le consumer par un jeton signé, comme ceux d’un fournisseur OpenID Connect.",
  "Identifies the consumer from an API key.": "Identifie le consumer par une clé d’API.",
  "Sends traces to an OpenTelemetry collector.": "Envoie des traces à un collecteur OpenTelemetry.",
  "Exposes request metrics to Prometheus.": "Expose les métriques des requêtes à Prometheus.",
  "Limits requests per second, minute, hour or day.":
    "Limite les requêtes par seconde, minute, heure ou jour.",
  "Refuses requests whose body is too large.": "Refuse les requêtes dont le corps est trop volumineux.",
  "Changes the headers and the query of requests.": "Modifie les en-têtes et les paramètres des requêtes.",
  "Changes the headers of responses.": "Modifie les en-têtes des réponses.",

  // Settings of the plugins
  "Header that carries the identifier, in the request and in the response.":
    "En-tête qui porte l’identifiant, dans la requête et dans la réponse.",
  "Methods that scripts may use.": "Méthodes que les scripts peuvent utiliser.",
  "HTTP method of the operation.": "Méthode HTTP de l’opération.",
  "Status of the response.": "Statut de la réponse.",
  "Length of the window, which slides.": "Durée de la fenêtre, qui est glissante.",
  "Requests allowed in the window.": "Requêtes autorisées dans la fenêtre.",
  "Parameters of the URL.": "Paramètres de l’URL.",
  "Tokens allowed in the window.": "Tokens autorisés dans la fenêtre.",
  "Input that no cache holds.": "Entrée absente du cache.",
  "Output of the model.": "Sortie du modèle.",
  "Address that receives the entries, as a JSON array in a POST request.":
    "Adresse qui reçoit les entrées, en tableau JSON dans une requête POST.",
  "Headers to send, such as Authorization.": "En-têtes à envoyer, comme Authorization.",
  "Largest number of entries sent together.": "Nombre maximal d’entrées envoyées ensemble.",
  "Seconds to wait for more entries before sending.": "Secondes d’attente d’autres entrées avant l’envoi.",
  "Add a consumer label. Each consumer creates new series: avoid it with thousands of consumers.":
    "Ajoute un label consumer. Chaque consumer crée de nouvelles séries : à éviter avec des milliers de consumers.",
  "Header names ignore case.": "Les noms d’en-tête ignorent la casse.",
  "Headers to remove.": "En-têtes à retirer.",
  "Headers to add or replace.": "En-têtes à ajouter ou à remplacer.",
  "Certificate that the gateway shows to the API, for mutual TLS: the name of a client certificate of the workspace, or of a secret of the gateway that holds the certificate and its key in PEM. With https and grpcs.":
    "Certificat que la gateway présente à l’API, pour le TLS mutuel (mTLS) : le nom d’un certificat du workspace destiné aux services, ou d’un secret de la gateway qui contient le certificat et sa clé en PEM. Avec https et grpcs.",
  "Who signs the certificate of the API, when it is not a public authority: their certificates in PEM, up to the root. The public authorities are then not accepted. With https.":
    "Qui signe le certificat de l’API, quand ce n’est pas une autorité publique : leurs certificats en PEM, jusqu’à la racine. Les autorités publiques ne sont alors plus acceptées. Avec https.",
  "Largest request body, in bytes. The limit of the service, max_body_size, applies in any case.":
    "Taille maximale du corps des requêtes, en octets. La limite du service, max_body_size, s’applique de toute façon.",
  "Headers that may carry the key, in order.": "En-têtes qui peuvent porter la clé, dans l’ordre.",
  "Query parameters that may carry the key. Off by default, because URLs end up in logs.":
    "Paramètres d’URL qui peuvent porter la clé. Désactivé par défaut, car les URL finissent dans les journaux.",
  "Remove the key before calling the upstream.": "Retire la clé avant d’appeler l’upstream.",
  "Expected value of the iss claim.": "Valeur attendue du claim iss.",
  "Address of the public keys of the issuer, a JSON Web Key Set.":
    "Adresse des clés publiques de l’émetteur, un JSON Web Key Set.",
  "Public key of the issuer in PEM format, when it has no key set.":
    "Clé publique de l’émetteur au format PEM, quand il n’a pas de JWKS.",
  "Accepted signatures. Shared secrets are not supported.":
    "Signatures acceptées. Les secrets partagés ne sont pas pris en charge.",
  "The aud claim must hold one of these values. Set it when the issuer serves several APIs.":
    "Le claim aud doit contenir l’une de ces valeurs. À remplir quand l’émetteur sert plusieurs API.",
  "Public address that people connect to, such as https://mcp.example.com/orders/mcp. The applications that sign people in with OAuth, such as ChatGPT and Claude, then find the issuer by themselves. Without audiences, the aud claim must hold this address.":
    "Adresse publique à laquelle les personnes se connectent, comme https://mcp.example.com/orders/mcp. Les applications qui connectent les personnes par OAuth, comme ChatGPT et Claude, trouvent alors l’émetteur toutes seules. Sans audiences, le claim aud doit contenir cette adresse.",
  "Scopes that these applications ask the issuer for. The gateway does not check them.":
    "Scopes que ces applications demandent à l’émetteur. La gateway ne les vérifie pas.",
  "Claim compared with the custom_id of the consumers.": "Claim comparé au custom_id des consumers.",
  "Refuse valid tokens that match no consumer.":
    "Refuse les jetons valides qui ne correspondent à aucun consumer.",
  "Seconds of clock difference to accept.": "Écart d’horloge accepté, en secondes.",
  "Remove the token before calling the upstream.": "Retire le jeton avant d’appeler l’upstream.",
  "OTLP/HTTP address for traces, such as http://collector:4318/v1/traces.":
    "Adresse OTLP/HTTP des traces, comme http://collector:4318/v1/traces.",
  "Name of the gateway in the traces.": "Nom de la gateway dans les traces.",
  "Share of the traces to record. A trace started by the client keeps its own decision.":
    "Part des traces à enregistrer. Une trace commencée par le client garde sa propre décision.",
  "Only these addresses may pass, such as 192.0.2.7 or 10.0.0.0/8.":
    "Seules ces adresses peuvent passer, comme 192.0.2.7 ou 10.0.0.0/8.",
  "These addresses are refused, even if they are allowed above.":
    "Ces adresses sont refusées, même si elles sont autorisées au-dessus.",
  "Keep the identifier sent by the client when it is well formed.":
    "Garde l’identifiant envoyé par le client quand il est bien formé.",
  "Send the identifier back to the client.": "Renvoie l’identifiant au client.",
  "Every limit applies: 10 per second and 10,000 per day, for instance.":
    "Toutes les limites s’appliquent : 10 par seconde et 10 000 par jour, par exemple.",
  "What is counted. Requests without consumer or without the header are counted per IP address.":
    "Ce qui est compté. Les requêtes sans consumer ou sans l’en-tête sont comptées par adresse IP.",
  "Header to count by, when `by` is `header`.":
    "En-tête par lequel compter, quand le compte se fait par `header`.",
  "Count the requests of all gateways together, through the Redis of SOAIG_REDIS_URL. Without it, or while it is down, each gateway counts alone. The limit can be passed by the requests of a quarter of a second.":
    "Compte ensemble les requêtes de toutes les gateways, avec le Redis de SOAIG_REDIS_URL. Sans lui, ou quand il est en panne, chaque gateway compte seule. La limite peut être dépassée des requêtes d’un quart de seconde.",
  "Do not send the RateLimit headers.": "N’envoie pas les en-têtes RateLimit.",
  "Only consumers in one of these groups may pass.":
    "Seuls les consumers de l’un de ces groupes peuvent passer.",
  "Consumers in one of these groups are refused, even if they are allowed above.":
    "Les consumers de l’un de ces groupes sont refusés, même s’ils sont autorisés au-dessus.",
  "Headers to add or replace. The gateway writes some of them itself, such as Host and X-Forwarded-For: those are refused.":
    "En-têtes à ajouter ou à remplacer. La gateway écrit elle-même certains d’entre eux, comme Host et X-Forwarded-For : ceux-là sont refusés.",
  "Parameters to remove.": "Paramètres à retirer.",
  "Parameters to add or replace.": "Paramètres à ajouter ou à remplacer.",
  "Allowed origins, such as https://app.example.com, or * for any.":
    "Origines autorisées, comme https://app.example.com, ou * pour toutes.",
  "Allowed request headers. By default, the headers that the browser asks for.":
    "En-têtes de requête autorisés. Par défaut, ceux que le navigateur demande.",
  "Response headers that scripts may read.": "En-têtes de réponse que les scripts peuvent lire.",
  "Allow cookies and authorization. Not allowed together with the * origin.":
    "Autorise les cookies et l’authentification. Incompatible avec l’origine *.",
  "Seconds a browser may cache the preflight answer.":
    "Secondes pendant lesquelles un navigateur peut garder la réponse de pré-vérification.",
  "Answers with a fixed response, without calling the service.":
    "Répond toujours la même chose, sans appeler le service.",
  "Response headers. With a body, Content-Type is application/json unless it is set here.":
    "En-têtes de la réponse. Avec un corps, Content-Type vaut application/json s’il n’est pas donné ici.",
  "Text of the response, sent as it is and ended by a line break.":
    "Texte de la réponse, envoyé tel quel et terminé par un saut de ligne.",
  "Milliseconds to wait before the answer, to imitate a slow service.":
    "Millisecondes d’attente avant la réponse, pour imiter un service lent.",

  // redirect
  "Sends the clients to another scheme, host or port.":
    "Envoie les clients vers un autre schéma, un autre hôte ou un autre port.",
  "Scheme of the new address. Without it, the one of the request. A request that is already at the new address goes on to the service.":
    "Schéma de la nouvelle adresse. Sans lui, celui de la requête. Une requête déjà à la nouvelle adresse continue vers le service.",
  "Host of the new address. Without it, the one of the request.":
    "Hôte de la nouvelle adresse. Sans lui, celui de la requête.",
  "Port of the new address. Without it, the usual one when the scheme changes, otherwise the one of the request.":
    "Port de la nouvelle adresse. Sans lui, le port habituel quand le schéma change, sinon celui de la requête.",
  "Status of the answer. Browsers remember `301` and `308` for a long time. With `307` and `308`, the client keeps its method and its body.":
    "Statut de la réponse. Les navigateurs retiennent longtemps `301` et `308`. Avec `307` et `308`, le client garde sa méthode et son corps.",
  "Values to add to the ones that the request has, separated by commas. Without any, the header is created.":
    "Valeurs à ajouter à celles de la requête, séparées par des virgules. Sans valeur dans la requête, l’en-tête est créé.",

  // Fluent Bit
  "Sends each request and its response, with headers and bodies, to Fluent Bit.":
    "Envoie chaque requête et sa réponse, avec en-têtes et corps, à Fluent Bit.",
  "Address of the HTTP input of Fluent Bit, such as http://fluent-bit:9880/soaig. The path becomes the tag.":
    "Adresse de l’entrée HTTP de Fluent Bit, comme http://fluent-bit:9880/soaig. Le chemin devient le tag.",
  Include: "Contenu",
  "What each entry holds, in addition to the summary of the request: its time, address, path, status, duration, route and consumer.":
    "Ce que contient chaque entrée, en plus du résumé de la requête : date, adresse, chemin, statut, durée, route et consumer.",
  "Request headers": "En-têtes de la requête",
  "Query parameters": "Paramètres d’URL",
  "Request body": "Corps de la requête",
  "Response headers": "En-têtes de la réponse",
  "Response body": "Corps de la réponse",
  "Longest part of each body to send, in bytes. The rest is cut. 0 sends no body.":
    "Plus longue partie de chaque corps à envoyer, en octets. Le reste est coupé. Avec 0, aucun corps n’est envoyé.",
  "Headers and query parameters whose value is hidden, in addition to the usual ones: Authorization, Proxy-Authorization, Cookie, Set-Cookie, X-API-Key, access_token, api_key, apikey and token.":
    "En-têtes et paramètres d’URL dont la valeur est masquée, en plus des habituels : Authorization, Proxy-Authorization, Cookie, Set-Cookie, X-API-Key, access_token, api_key, apikey et token.",
  "Headers and query parameters whose value is hidden, in addition to the usual ones, such as Authorization, Cookie, X-API-Key or access_token, and to the ones where `key-auth` and `upstream-auth` find or put a secret.":
    "En-têtes et paramètres d’URL dont la valeur est masquée, en plus des habituels, comme Authorization, Cookie, X-API-Key ou access_token, et de ceux où `key-auth` et `upstream-auth` trouvent ou placent un secret.",

  // MCP
  "Base path": "Chemin de base",
  Instructions: "Instructions",
  "Allowed origins": "Origines autorisées",
  "Max response size": "Taille maximale des réponses",
  Tools: "Outils",
  Description: "Description",
  Method: "Méthode",
  "Input schema": "Schéma des arguments",
  "Offers the operations of an API as tools for AI agents, over MCP.":
    "Offre les opérations d’une API comme outils aux agents IA, par MCP.",
  "Where agents connect, after the path of the route: /orders/mcp for the route /orders.":
    "Là où les agents se connectent, après le chemin de la route : /orders/mcp pour la route /orders.",
  "Path of the service that comes before the path of every tool.":
    "Chemin du service, placé avant le chemin de chaque outil.",
  "Advice for the agents on how to use the tools.": "Conseils aux agents sur l’usage des outils.",
  "Websites whose pages may connect, such as https://app.example.com. The others are refused. Agents that do not run in a browser are not concerned.":
    "Sites web dont les pages peuvent se connecter, comme https://app.example.com. Les autres sont refusés. Les agents qui ne tournent pas dans un navigateur ne sont pas concernés.",
  "Largest answer of the service that a tool returns, in bytes. The gateway keeps it in memory.":
    "Plus grande réponse du service qu’un outil renvoie, en octets. La gateway la garde en mémoire.",
  "Operations of the API that agents may call. `soaigctl tools` and the portal write them from an OpenAPI document.":
    "Opérations de l’API que les agents peuvent appeler. `soaigctl tools` et le portail les écrivent à partir d’un document OpenAPI.",
  "Unique name. When two tools share one, the first is used.":
    "Nom unique. Si deux outils ont le même, le premier est utilisé.",
  "Agents only see the enabled tools.": "Les agents ne voient que les outils activés.",
  "What the tool does and when to use it. The model chooses its tools with this text.":
    "Ce que fait l’outil et quand s’en servir. Le modèle choisit ses outils avec ce texte.",
  "Path of the operation. An argument goes between braces: /orders/{id}.":
    "Chemin de l’opération. Un argument se met entre accolades : /orders/{id}.",
  "Query parameters: the name of the argument, then the one of the parameter.":
    "Paramètres d’URL : le nom de l’argument, puis celui du paramètre.",
  "Request headers: the name of the argument, then the one of the header.":
    "En-têtes de requête : le nom de l’argument, puis celui de l’en-tête.",
  "Name of the argument that is sent as the JSON body.": "Nom de l’argument envoyé comme corps JSON.",
  "JSON Schema of the arguments.": "JSON Schema des arguments.",
  View: "Interface",
  "Interface that chat applications with MCP Apps open for the answer: `data` shows JSON as a table or as fields. The others show text.":
    "Interface que les applications de chat compatibles avec MCP Apps ouvrent pour la réponse : `data` affiche le JSON en tableau ou en fiche. Les autres affichent du texte.",

  // LLM gateway
  Providers: "Fournisseurs",
  Provider: "Fournisseur",
  "Path prefixes where the plugin answers by itself, such as /llm. Soaig then creates the route, with the name of this plugin, and the services.":
    "Préfixes de chemin où le plugin répond lui-même, comme /llm. Soaig crée alors la route, au nom de ce plugin, et les services.",
  "Exact hosts, or *.example.com, for these paths.": "Hôtes exacts, ou *.example.com, pour ces chemins.",
  "Providers to call, in order. While one is down, slow or overloaded, or refuses the key of the gateway, the next one that has the model answers.":
    "Fournisseurs à appeler, dans l’ordre. Si l’un est en panne, lent ou surchargé, ou refuse la clé de la gateway, le suivant qui a le modèle répond.",
  "`openai`, `anthropic`, `mistral`, `gemini` or `ollama`, whose address Soaig knows, or a service of the workspace for a server of your own.":
    "« openai », « anthropic », « mistral », « gemini » ou « ollama », dont Soaig connaît l’adresse, ou un service du workspace pour votre propre serveur.",
  "Name of the file that holds the key of the provider, in the folder of the workspace in SOAIG_SECRETS_DIR. Without it, the name of the provider. Ollama and your own services then have no key.":
    "Nom du fichier qui contient la clé du fournisseur, dans le dossier du workspace sous SOAIG_SECRETS_DIR. Par défaut, le nom du fournisseur. Ollama et vos propres services n’ont alors pas de clé.",
  "Models that clients may ask this provider for: the name that they give, then the one that the provider knows. Every model without it. Required with several providers, to know which one has which model.":
    "Modèles que les clients peuvent demander à ce fournisseur : le nom qu’ils donnent, puis celui que le fournisseur connaît. Tous les modèles si la liste est vide. Obligatoire avec plusieurs fournisseurs, pour savoir lequel a quel modèle.",
  "Calls an LLM provider with the key of the gateway and counts the tokens.":
    "Appelle un fournisseur de LLM avec la clé de la gateway et compte les tokens.",
  "Format of the provider: `anthropic` for the Messages API, `openai` for OpenAI and every service compatible with it.":
    "Format du fournisseur : `anthropic` pour l’API Messages, `openai` pour OpenAI et tous les services compatibles.",
  "Name of the file that holds the key of the provider, in the folder of the workspace in SOAIG_SECRETS_DIR. Leave it out for a service without key.":
    "Nom du fichier qui contient la clé du fournisseur, dans le dossier du workspace sous SOAIG_SECRETS_DIR. À laisser vide pour un service sans clé.",
  "Names that clients may use in place of the name of a model, such as `fast`.":
    "Noms que les clients peuvent utiliser à la place du nom d’un modèle, comme `fast`.",
  "Models that clients may call, by the name that the provider knows. Every model without it.":
    "Modèles que les clients peuvent appeler, sous le nom que le fournisseur connaît. Tous les modèles si la liste est vide.",
  "Ask for the consumption of the Chat Completions streams with `stream_options`. Turn it off for a service that refuses this field.":
    "Demande la consommation des flux Chat Completions avec `stream_options`. À désactiver pour un service qui refuse ce champ.",
  // The text of version 0.6.0, then the one of the next version.
  "Other providers of the same format, tried in order while the one before is down, slow or overloaded, or refuses the key of the gateway.":
    "Autres fournisseurs du même format, essayés dans l’ordre quand le précédent est en panne, lent ou surchargé, ou refuse la clé de la gateway.",
  "Deprecated: version 1.0 removes this option. Use `providers`, on paths of the plugin, in its place. Other providers of the same format, tried in order while the one before is down, slow or overloaded, or refuses the key of the gateway.":
    "Dépassé : la version 1.0 retire cette option. Utilisez à la place `providers`, sur des chemins propres au plugin. Autres fournisseurs du même format, essayés dans l’ordre quand le précédent est en panne, lent ou surchargé, ou refuse la clé de la gateway.",
  "Name of the service that calls this provider, in the same workspace. It needs no route.":
    "Nom du service qui appelle ce fournisseur, dans le même workspace. Il n’a pas besoin de route.",
  "Name of the file that holds the key of this provider. Leave it out for a service without key.":
    "Nom du fichier qui contient la clé de ce fournisseur. À laisser vide pour un service sans clé.",
  "Model to use here in place of each model, by the name that the client gives or that the first provider knows. A model that is not in the list is not tried here. Leave it empty when the names are the same.":
    "Modèle à utiliser ici à la place de chaque modèle, sous le nom que donne le client ou que connaît le premier fournisseur. Un modèle absent de la liste n’est pas essayé ici. À laisser vide quand les noms sont les mêmes.",
  "Same as the option of the first provider, for this one.":
    "Même réglage que pour le premier fournisseur, pour celui-ci.",
  "Gives each consumer an amount of LLM tokens per day or per month.":
    "Donne à chaque consumer un montant de tokens de LLM par jour ou par mois.",
  "Every budget applies to each consumer. Requests without consumer are counted per IP address.":
    "Chaque budget s’applique à chaque consumer. Les requêtes sans consumer sont comptées par adresse IP.",
  "Each window starts at midnight, UTC.": "Chaque fenêtre commence à minuit, UTC.",
  "How much one token of each kind counts, to follow the prices of a model.":
    "Ce que compte un token de chaque sorte, pour suivre les prix d’un modèle.",
  "Input read from the cache of the provider.": "Entrée lue dans le cache du fournisseur.",
  "Input written to the cache of the provider.": "Entrée écrite dans le cache du fournisseur.",
  "Output tokens held for a call while it runs. The real number replaces them at the end.":
    "Tokens de sortie réservés pour un appel pendant qu’il s’exécute. Le nombre réel les remplace à la fin.",
  "Part of a budget that writes a warning in the logs of the gateway when a consumer reaches it, such as 0.8.":
    "Part d’un budget qui écrit un avertissement dans les journaux de la gateway quand un consumer l’atteint, comme 0.8.",
  "Count the tokens of all gateways together, through the Redis of SOAIG_REDIS_URL. Without it, each gateway counts alone and forgets everything when it restarts.":
    "Compte ensemble les tokens de toutes les gateways, avec le Redis de SOAIG_REDIS_URL. Sans lui, chaque gateway compte seule et oublie tout quand elle redémarre.",
  "Stops an AI agent that loops, or whose session is too long.":
    "Arrête un agent IA qui tourne en boucle, ou dont la session est trop longue.",
  "Stop an agent that called the same tool with the same arguments that many times in a row. 0 turns this check off.":
    "Arrête un agent qui a appelé ce nombre de fois de suite le même outil avec les mêmes arguments. Avec 0, ce contrôle est désactivé.",
  "Header where the agent gives the identifier of its session. A request without it has no session limit.":
    "En-tête où l’agent donne l’identifiant de sa session. Une requête sans cet en-tête n’a pas de limite de session.",
  "Calls to a model that a session may make.": "Appels à un modèle qu’une session peut faire.",
  "Tokens that a session may consume, input and output together. The call that passes the limit still ends.":
    "Tokens qu’une session peut consommer, entrée et sortie ensemble. L’appel qui dépasse la limite se termine quand même.",
  "Seconds after the first call of a session when its limits start again.":
    "Secondes après le premier appel d’une session au bout desquelles ses limites repartent de zéro.",
  "Count the sessions of all gateways together, through the Redis of SOAIG_REDIS_URL.":
    "Compte ensemble les sessions de toutes les gateways, avec le Redis de SOAIG_REDIS_URL.",
  "Detects and blocks attacks in the requests, with the rules of OWASP.":
    "Détecte et bloque les attaques dans les requêtes, avec les règles de l’OWASP.",
  "`detect` writes the attacks in the logs and lets them pass. `block` refuses them. Start with the first, to find the requests that look like attacks and are not.":
    "`detect` écrit les attaques dans les journaux et les laisse passer. `block` les refuse. Commencez par le premier, pour trouver les requêtes qui ressemblent à des attaques sans en être.",
  "How suspicious the rules are, from 1 to 4. A higher level finds more attacks, and takes more harmless requests for one.":
    "Niveau de méfiance des règles, de 1 à 4. Un niveau plus haut trouve plus d’attaques, et se trompe plus souvent sur des requêtes sans danger.",
  "Score that makes a request an attack. Each rule that matches adds 2 to 5 points, 5 for the most serious ones.":
    "Score à partir duquel une requête est une attaque. Chaque règle qui correspond ajoute 2 à 5 points, 5 pour les plus graves.",
  "Rules to ignore, because they match harmless requests. The logs give their numbers and their fields.":
    "Règles à ignorer, car elles correspondent à des requêtes sans danger. Les journaux donnent leurs numéros et leurs champs.",
  "Number of the rule, such as 942100.": "Numéro de la règle, comme 942100.",
  "Ignore the rule only in this field, such as ARGS:comment. A * stands for any text: ARGS:json.items.*.comment.":
    "Ignore la règle seulement dans ce champ, comme ARGS:comment. Une * remplace n’importe quel texte : ARGS:json.items.*.comment.",
  "Your own rules, beside the ones of OWASP. A rule adds its score when it finds its `pattern` in its `field`, or when all its `conditions` are true.":
    "Vos propres règles, en plus de celles d’OWASP. Une règle ajoute son score quand elle trouve son motif, `pattern`, dans son champ, `field`, ou quand toutes ses `conditions` sont vraies.",
  "What the request has to be, in place of `field` and `pattern`. The rule matches when all the conditions are true.":
    "Ce que la requête doit être, à la place de `field` et `pattern`. La règle correspond quand toutes les conditions sont vraies.",
  "Where to look: a field such as the ones above, `REQUEST_METHOD`, or `CLIENT_IP` with the operator `in_range`.":
    "Où regarder : un champ comme ceux ci-dessus, `REQUEST_METHOD`, ou `CLIENT_IP` avec l’opérateur `in_range`.",
  "How to compare the field with the values. Capital letters count. `matches` takes one regular expression, and `in_range` addresses such as 10.0.0.0/8.":
    "Comment comparer le champ aux valeurs. Les majuscules comptent. `matches` prend une seule expression régulière, et `in_range` des adresses comme 10.0.0.0/8.",
  "What to compare with. One of the values is enough.": "À quoi comparer. Une seule des valeurs suffit.",
  "The condition is true when none of the values is found, or when the field is absent.":
    "La condition est vraie quand aucune des valeurs n’est trouvée, ou quand le champ est absent.",
  "Name of the rule in the logs.": "Nom de la règle dans les journaux.",
  "Where to search, such as ARGS for every parameter, REQUEST_HEADERS:user-agent or REQUEST_FILENAME for the path. A * stands for any text: ARGS:json.items.*.comment.":
    "Où chercher, comme ARGS pour tous les paramètres, REQUEST_HEADERS:user-agent ou REQUEST_FILENAME pour le chemin. Une * remplace n’importe quel texte : ARGS:json.items.*.comment.",
  "Regular expression to find, in the syntax of Go. Start with (?i) to ignore the case. Long repetitions such as {0,999} are refused.":
    "Expression régulière à trouver, dans la syntaxe de Go. Commencez par (?i) pour ignorer la casse. Les longues répétitions comme {0,999} sont refusées.",
  "Points added to the score of the request. With the default threshold, 5 is enough to make it an attack.":
    "Points ajoutés au score de la requête. Avec le seuil par défaut, 5 suffisent pour en faire une attaque.",
  "Largest body to inspect, in bytes. The time of an inspection grows with it.":
    "Taille maximale du corps à inspecter, en octets. La durée d’une inspection augmente avec elle.",
  "In the mode `block`, what happens to a body over max_body_size or with more than 1000 values. `pass` only inspects the rest of the request: an attack can hide there.":
    "En mode `block`, sort d’un corps au-delà de max_body_size ou de plus de 1000 valeurs. `pass` n’inspecte que le reste de la requête : une attaque peut s’y cacher.",
  "In the mode `block`, what happens to a request when the engine does not answer in time. `pass` lets it reach the service without inspection.":
    "En mode `block`, sort d’une requête quand le moteur ne répond pas à temps. `pass` la laisse atteindre le service sans inspection.",
  "Milliseconds to wait for the engine.": "Millisecondes d’attente de la réponse du moteur.",
  Mode: "Mode",
  "Paranoia level": "Niveau de méfiance",
  Threshold: "Seuil",
  Exceptions: "Exceptions",
  Rules: "Règles",
  Pattern: "Motif",
  Conditions: "Conditions",
  Operator: "Opérateur",
  Values: "Valeurs",
  Not: "Négation",
  Score: "Score",
  Rule: "Règle",
  "On large body": "Corps trop volumineux",
  "On failure": "En cas de panne du moteur",

  // Cache of the answers
  Ttl: "Durée de conservation",
  "Force ttl": "Forcer la durée de conservation",
  "Not found ttl": "Durée des erreurs 404 et 410",
  "Server error ttl": "Durée des pannes du service",
  "Options ttl": "Durée des réponses à OPTIONS",
  "Per client": "Par client",
  "Vary headers": "En-têtes qui changent la réponse",
  Generation: "Génération",
  Cache: "Mettre en cache",
  "Ignore query names": "Paramètres d’URL à ignorer",
  "Which answers to keep, and for how long. The first rule whose conditions are all true decides. A request without a rule is kept as the other options say.":
    "Quelles réponses garder, et pour combien de temps. La première règle dont toutes les conditions sont vraies décide. Sans règle, une requête suit les autres options.",
  "What the request has to be. The rule is for the requests that make all the conditions true, or for every request when there are none.":
    "Ce que la requête doit être. La règle concerne les requêtes qui remplissent toutes les conditions, ou toutes les requêtes quand il n’y en a aucune.",
  "Where to look. Without a name, any parameter, header or cookie counts.":
    "Où chercher. Sans nom, n’importe quel paramètre, en-tête ou cookie compte.",
  "URL parameter": "Paramètre d’URL",
  "Request header": "En-tête de la requête",
  Cookie: "Cookie",
  "Name of the parameter": "Nom du paramètre",
  "Name of the header": "Nom de l’en-tête",
  "Name of the cookie": "Nom du cookie",
  is: "est",
  contains: "contient",
  "starts with": "commence par",
  "ends with": "se termine par",
  "follows a pattern with *": "suit un motif avec *",
  "is not": "n’est pas",
  "does not contain": "ne contient pas",
  "does not start with": "ne commence pas par",
  "does not end with": "ne se termine pas par",
  "does not follow a pattern with *": "ne suit pas un motif avec *",
  // Until compose.yaml names a version of soaig-core without it.
  "How to compare the field with the values. Capital letters count. In a pattern, a * stands for any text, such as `/products/*/image`.":
    "Comment comparer le champ aux valeurs. Les majuscules comptent. Dans un motif, une * remplace n’importe quel texte, comme `/products/*/image`.",
  "Capital letters count. In a pattern, a * stands for any text, such as `/products/*/image`. A negative operator is also true when the field is absent.":
    "Les majuscules comptent. Dans un motif, une * remplace n’importe quel texte, comme `/products/*/image`. Un opérateur négatif est vrai aussi quand le champ est absent.",
  "Keep the answers to these requests. Turn it off to always ask the service.":
    "Garde les réponses à ces requêtes. À désactiver pour toujours interroger le service.",
  "Seconds to keep these answers, in place of the `ttl` of the plugin.":
    "Secondes pendant lesquelles garder ces réponses, à la place du `ttl` du plugin.",
  "Parameters of the URL that never change the answer, such as `utm_source`, or `utm_*` for all the ones that start so. Requests that only differ by them share an answer. The service still receives them.":
    "Paramètres de l’URL qui ne changent jamais la réponse, comme `utm_source`, ou `utm_*` pour tous ceux qui commencent ainsi. Les requêtes qui ne diffèrent que par eux partagent une réponse. Le service les reçoit toujours.",
  "Keeps the answers of a service in memory and gives them again, without mixing the clients.":
    "Garde en mémoire les réponses d’un service et les redonne, sans mélanger les clients.",
  "Seconds to keep an answer, up to a day. The duration that the service gives in `Cache-Control` or `Expires` comes first, unless `force_ttl` is on. With 0, only the answers with a duration from the service are kept.":
    "Secondes pendant lesquelles garder une réponse, un jour au plus. La durée que le service donne dans `Cache-Control` ou `Expires` passe d’abord, sauf si `force_ttl` est activé. Avec 0, seules les réponses auxquelles le service donne une durée sont gardées.",
  "Always keep the answers for `ttl` seconds, whatever duration the service gives, `no-cache` included. Answers with `no-store`, `private` or a cookie are still never kept.":
    "Garde toujours les réponses pendant `ttl` secondes, quelle que soit la durée donnée par le service, `no-cache` compris. Les réponses avec `no-store`, `private` ou un cookie ne sont toujours jamais gardées.",
  "Seconds to keep the errors 404 and 410 of the service, or less when the service asks for less. With 0, they are not kept.":
    "Secondes pendant lesquelles garder les erreurs 404 et 410 du service, ou moins quand le service demande moins. Avec 0, elles ne sont pas gardées.",
  "Seconds to keep the errors 500, 502, 503 and 504 of the service, or less when the service asks for less. A few seconds let a service in trouble breathe. With 0, they are not kept.":
    "Secondes pendant lesquelles garder les erreurs 500, 502, 503 et 504 du service, ou moins quand le service demande moins. Quelques secondes laissent souffler un service en difficulté. Avec 0, elles ne sont pas gardées.",
  "Seconds to keep the answers to the OPTIONS requests, which browsers send before a call to another site. The duration that the service gives comes first. With 0, they are not kept. The plugin `cors` answers them without the service, and does not need this.":
    "Secondes pendant lesquelles garder les réponses aux requêtes OPTIONS, que les navigateurs envoient avant un appel à un autre site. La durée donnée par le service passe d’abord. Avec 0, elles ne sont pas gardées. Le plugin `cors` y répond sans le service, et n’en a pas besoin.",
  "Keep the answers of each client apart: by consumer, and by headers Authorization and Cookie. Turn it off only when the service gives everyone the same answers.":
    "Sépare les réponses de chaque client : par consumer, et par en-têtes Authorization et Cookie. À désactiver seulement quand le service donne les mêmes réponses à tout le monde.",
  "Other request headers that change the answer, such as `X-Tenant`. The ones that the service lists in its header Vary already count.":
    "Autres en-têtes de la requête qui changent la réponse, comme `X-Tenant`. Ceux que le service cite dans son en-tête Vary comptent déjà.",
  "Largest answer to keep, in bytes. The memory for all of them is set by SOAIG_CACHE_SIZE.":
    "Taille maximale d’une réponse à garder, en octets. SOAIG_CACHE_SIZE règle la mémoire pour toutes les réponses.",
  "Raise this number to forget everything kept until now, on every gateway.":
    "Augmentez ce nombre pour oublier tout ce qui a été gardé jusqu’ici, sur toutes les gateways.",

  // Cache of the answers of models
  "Gives again the answer of a model to a request that is exactly the same, without paying for it twice.":
    "Redonne la réponse d’un modèle à une requête exactement identique, sans la payer deux fois.",
  "Seconds to keep an answer, up to a week.":
    "Secondes pendant lesquelles garder une réponse, une semaine au plus.",
  "Keep the answers of each client apart: by consumer, or by IP address without one. Turn it off to share them between everyone who sends the same request.":
    "Sépare les réponses de chaque client : par consumer, ou par adresse IP sans consumer. À désactiver pour les partager entre tous ceux qui envoient la même requête.",
  "Share the answers between the gateways, through the Redis of SOAIG_REDIS_URL. Without it, or while it is down, each gateway keeps its own.":
    "Partage les réponses entre les gateways, par le Redis de SOAIG_REDIS_URL. Sans lui, ou pendant une panne, chaque gateway garde les siennes.",

  // Price of the calls
  "Gives a price to each call, for a cost by month, consumer and service.":
    "Donne un prix à chaque appel, pour un coût par mois, par consumer et par service.",
  "Gives a price to each call and a budget to each API, for a cost by month, consumer and service.":
    "Donne un prix à chaque appel et un budget à chaque API, pour un coût par mois, par consumer et par service.",
  "Gives a price to the calls and to the tokens of the models, and a budget to each API and consumer.":
    "Donne un prix aux appels et aux tokens des modèles, et un budget à chaque API et à chaque consumer.",
  "Price of one call, such as 0.002. A change applies to the next calls. With 0, calls are counted and only their tokens cost something.":
    "Prix d’un appel, comme 0,002. Un changement s’applique aux appels suivants. Avec 0, les appels sont comptés et seuls leurs tokens coûtent quelque chose.",
  "Prices of the tokens of the models that `llm-proxy` calls, for a million tokens, as the providers publish them. The first one that names the provider and the model applies.":
    "Prix des tokens des modèles que `llm-proxy` appelle, pour un million de tokens, comme les fournisseurs les publient. Le premier qui désigne le fournisseur et le modèle s’applique.",
  "Service that answers, such as `openai`, or another one of the workspace. Every provider without it.":
    "Service qui répond, comme `openai`, ou un autre du workspace. Sans lui, tous les fournisseurs.",
  "Name of the model, as the provider knows it. Without it, every model that has no price above.":
    "Nom du modèle, tel que le fournisseur le connaît. Sans lui, tous les modèles sans prix plus haut.",
  "Price of a million input tokens.": "Prix d’un million de tokens en entrée.",
  "Price of a million input tokens read from the cache of the provider. The one of `input` without it.":
    "Prix d’un million de tokens en entrée lus dans le cache du fournisseur. Sans lui, celui de `input`.",
  "Price of a million input tokens written to the cache of the provider. The one of `input` without it.":
    "Prix d’un million de tokens en entrée écrits dans le cache du fournisseur. Sans lui, celui de `input`.",
  "Price of a million output tokens.": "Prix d’un million de tokens en sortie.",
  "Most that the calls of each consumer may cost in a month, in the same currency. For another amount, give the consumer a `budget` with the same service and route. The calls without consumer share one.":
    "Coût maximal des appels de chaque consumer sur un mois, dans la même devise. Pour un autre montant, donnez au consumer un `budget` avec le même service et la même route. Les appels sans consumer en partagent un.",
  "What happens once a budget is spent. `alert` only warns, and `block` also refuses the calls until the end of the month.":
    "Ce qui se passe une fois un budget dépensé. `alert` prévient seulement, `block` refuse aussi les appels jusqu’à la fin du mois.",
  "Part of a budget that gives a first warning, such as 0.8.":
    "Part d’un budget qui déclenche une première alerte, comme 0,8.",
  "Price of one call, such as 0.002. A change applies to the next calls. With 0, calls are counted and cost nothing.":
    "Prix d’un appel, comme 0,002. Un changement s’applique aux appels suivants. Avec 0, les appels sont comptés et ne coûtent rien.",
  "Code of the currency, such as EUR or USD. Each currency has its own total.":
    "Code de la devise, comme EUR ou USD. Chaque devise a son propre total.",
  "Most that the calls may cost in a month, in the same currency. Every call to the same service or route counts, even when another setting gives it another price.":
    "Coût maximal des appels sur un mois, dans la même devise. Chaque appel au même service ou à la même route compte, même quand un autre réglage lui donne un autre prix.",
  "What happens once the budget is spent. `alert` only warns, and `block` also refuses the calls until the end of the month.":
    "Ce qui se passe une fois le budget dépensé. `alert` prévient seulement, `block` refuse aussi les appels jusqu’à la fin du mois.",
  "Part of the budget that gives a first warning, such as 0.8.":
    "Part du budget qui déclenche une première alerte, comme 0,8.",
  Budget: "Budget",
  "Token prices": "Prix des tokens",
  "Consumer budget": "Budget par consumer",
  "Over budget": "Budget dépassé",
  Price: "Prix",
  Currency: "Devise",

  // oidc
  "Protects APIs and web applications with an OpenID Connect provider, from its address alone.":
    "Protège les API et les applications web avec un fournisseur OpenID Connect, à partir de sa seule adresse.",
  "Redirect uri": "Adresse de retour",
  Introspection: "Introspection",
  "Logout path": "Chemin de déconnexion",
  "Required claims": "Claims exigés",
  "Claim headers": "En-têtes des claims",
  "Address of the provider, exactly as it writes it, such as `https://id.example.com/realms/main`. The gateway reads its settings there.":
    "Adresse du fournisseur, exactement comme il l’écrit, par exemple `https://id.example.com/realms/main`. La gateway y lit ses paramètres.",
  "Accept the requests that hold a token of the provider, when it was issued for one of these values, its `aud` claim.":
    "Accepte les requêtes qui portent un jeton du fournisseur, quand il a été émis pour l’une de ces valeurs, son claim `aud`.",
  "Sign people in. Public address where the provider sends them back, under a path of the route that the application does not use, such as `https://app.example.com/oidc/callback`. Register the same address at the provider.":
    "Connecte les personnes. Adresse publique où le fournisseur les renvoie, sous un chemin de la route que l’application n’utilise pas, comme `https://app.example.com/oidc/callback`. Enregistrez la même adresse chez le fournisseur.",
  "Identifier of the gateway at the provider. Required by `redirect_uri` and by `introspection`.":
    "Identifiant de la gateway chez le fournisseur. Obligatoire avec `redirect_uri` et avec `introspection`.",
  "Name of the secret that holds the password of `client_id`, a file in SOAIG_SECRETS_DIR. It also encrypts the sessions: a new password closes them.":
    "Nom du secret qui contient le mot de passe de `client_id`, un fichier de SOAIG_SECRETS_DIR. Il chiffre aussi les sessions : un nouveau mot de passe les ferme.",
  "Ask the provider about the tokens that the gateway cannot read. The answer is kept for a minute.":
    "Interroge le fournisseur sur les jetons que la gateway ne sait pas lire. La réponse est gardée une minute.",
  "What the gateway asks the provider for when it signs people in, beside `openid`.":
    "Ce que la gateway demande au fournisseur quand elle connecte une personne, en plus de `openid`.",
  "Seconds before a person goes through the provider again. Someone who leaves the company keeps an open session until then.":
    "Secondes avant qu’une personne repasse par le fournisseur. Quelqu’un qui quitte l’entreprise garde une session ouverte jusque-là.",
  "Path that signs people out, such as `/oidc/logout`, under a path of the route.":
    "Chemin qui déconnecte les personnes, comme `/oidc/logout`, sous un chemin de la route.",
  "Only accept the people and the applications whose claims hold one of these values, such as `groups`: `finance`. All the claims listed here are needed. A dot leads into a claim: `realm_access.roles`.":
    "N’accepte que les personnes et les applications dont les claims contiennent l’une de ces valeurs, comme `groups` : `finance`. Tous les claims listés ici sont nécessaires. Un point entre dans un claim : `realm_access.roles`.",
  "Claims that the service receives, by name of header, such as `X-User-Email`: `email`. The gateway removes these headers from what the client sends.":
    "Claims que le service reçoit, par nom d’en-tête, comme `X-User-Email` : `email`. La gateway retire ces en-têtes de ce que le client envoie.",
  "Refuse those who match no consumer.": "Refuse ceux qui ne correspondent à aucun consumer.",
  "Remove the token before calling the upstream. The cookie of a session never goes there.":
    "Retire le jeton avant d’appeler l’upstream. Le cookie d’une session n’y va jamais.",

  // Services of others
  "Finds the country of the clients, to allow it, deny it, log it or send it to the service.":
    "Trouve le pays des clients, pour l’autoriser, le refuser, le journaliser ou l’envoyer au service.",
  "Only clients from these countries may pass, such as FR or BE. XX stands for the addresses without a known country, such as the private ones.":
    "Seuls les clients de ces pays peuvent passer, comme FR ou BE. XX désigne les adresses sans pays connu, comme les adresses privées.",
  "Clients from these countries are refused, even if they are allowed above.":
    "Les clients de ces pays sont refusés, même s’ils sont autorisés au-dessus.",
  "Addresses that are never refused, whatever their country, such as 192.0.2.7 or 198.51.100.0/24: your offices, your partners, your monitoring.":
    "Adresses qui ne sont jamais refusées, quel que soit leur pays, comme 192.0.2.7 ou 198.51.100.0/24 : vos bureaux, vos partenaires, votre supervision.",
  "Header that tells the country to the service, such as X-Country-Code. It replaces the one that the client sent. By default, the country is not sent.":
    "En-tête qui indique le pays au service, comme X-Country-Code. Il remplace celui envoyé par le client. Par défaut, le pays n’est pas envoyé.",
  "Calls a service with an account that stays in the gateway, by API token, password or OAuth 2.0.":
    "Appelle un service avec un compte qui reste dans la gateway, par token d’API, mot de passe ou OAuth 2.0.",
  "Name of the file that holds the API token, the password of `username` or the client secret of `oauth2`, in the folder of the workspace in SOAIG_SECRETS_DIR.":
    "Nom du fichier qui contient le token d’API, le mot de passe de `username` ou le secret client de `oauth2`, dans le dossier du workspace sous SOAIG_SECRETS_DIR.",
  "Header that carries the credentials.": "En-tête qui porte les identifiants.",
  "Word before the token in the header, such as `Token`. By default `Bearer` in the header Authorization, and nothing in another one. `none` for the token alone.":
    "Mot placé avant le token dans l’en-tête, comme `Token`. Par défaut `Bearer` dans l’en-tête Authorization, et rien dans un autre. `none` pour le token seul.",
  "Query parameter that carries the token, in place of the header. Prefer the header: addresses end up in logs.":
    "Paramètre d’URL qui porte le token, à la place de l’en-tête. Préférez l’en-tête : les adresses finissent dans les journaux.",
  "Name of the account, for a service that asks for a name and a password (HTTP Basic).":
    "Nom du compte, pour un service qui demande un nom et un mot de passe (HTTP Basic).",
  "Obtain an access token with the grant `client_credentials`, and renew it before it expires.":
    "Obtient un jeton d’accès avec le grant `client_credentials`, et le renouvelle avant son expiration.",
  "Address that gives the tokens.": "Adresse qui délivre les jetons.",
  "Identifier of the application, given by the service.":
    "Identifiant de l’application, donné par le service.",
  "Where the token address expects the identifier and the secret: `header` for HTTP Basic, `body` for the fields of the form.":
    "Où l’adresse des jetons attend l’identifiant et le secret : `header` pour HTTP Basic, `body` pour les champs du formulaire.",
  "Rights to ask for.": "Droits à demander.",
  "Other fields that the token address needs, such as `audience`.":
    "Autres champs que demande l’adresse des jetons, comme `audience`.",
  "Do not tell the service the address of the client nor the name of the consumer. Turn it off for a service of your own.":
    "Ne donne au service ni l’adresse du client ni le nom du consumer. À désactiver pour un service à vous.",
  Scheme: "Schéma",
  Username: "Nom du compte",
  Oauth2: "OAuth 2.0",
  "Token url": "Adresse des jetons",
  "Client id": "Identifiant de l’application",
  "Client authentication": "Authentification de l’application",
  Parameters: "Paramètres",
  "Hide client": "Masquer le client",

  // connection-limiting
  Connections: "Connexions",
  "Limits the requests that one address has in progress at the same time.":
    "Limite les requêtes qu’une même adresse a en cours au même moment.",
  "Requests that one address may have in progress at the same time, on each gateway. Streams and WebSocket connections count until they end. Many people may share one address, such as those of a company.":
    "Requêtes qu’une adresse peut avoir en cours au même moment, sur chaque gateway. Les flux et les connexions WebSocket comptent jusqu’à leur fin. Beaucoup de personnes peuvent partager une adresse, comme celles d’une entreprise.",
  "Addresses without limit, such as 192.0.2.7 or 198.51.100.0/24: your offices, your partners, your monitoring.":
    "Adresses sans limite, comme 192.0.2.7 ou 198.51.100.0/24 : vos bureaux, vos partenaires, votre supervision.",
  "Also limit private addresses, such as 10.0.0.7. One of them may be your load balancer, which speaks for everybody: set SOAIG_TRUSTED_PROXIES first.":
    "Limite aussi les adresses privées, comme 10.0.0.7. L’une d’elles peut être votre répartiteur de charge, qui parle pour tout le monde : réglez d’abord SOAIG_TRUSTED_PROXIES.",

  // under-attack
  "Ends at": "Fin",
  Refuse: "Refuser",
  Total: "Total",
  "Slows down or refuses the clients without a key, for the time of an attack.":
    "Ralentit ou refuse les clients sans clé, le temps d’une attaque.",
  "When the plugin stops by itself, such as `2030-01-31T18:00:00Z`. The gateways stop at this time even when the control plane is down. Without it, the plugin acts until you turn it off.":
    "Quand le plugin s’arrête tout seul, comme `2030-01-31T18:00:00Z`. Les gateways s’arrêtent à cette heure même si le control plane est en panne. Sans elle, le plugin agit jusqu’à ce que vous le désactiviez.",
  "Refuse every request without a key, rather than slow them down. The limits below are then not used.":
    "Refuse chaque requête sans clé, au lieu de les ralentir. Les limites ci-dessous ne servent alors pas.",
  "Requests that one address without a key may send in 10 seconds, on each gateway.":
    "Requêtes qu’une adresse sans clé peut envoyer en 10 secondes, sur chaque gateway.",
  "Requests that one address without a key may have in progress at the same time, on each gateway.":
    "Requêtes qu’une adresse sans clé peut avoir en cours au même moment, sur chaque gateway.",
  "Requests without a key that each gateway lets through in one second, from all the addresses together. It protects your API from an attack that comes from many addresses.":
    "Requêtes sans clé que chaque gateway laisse passer en une seconde, toutes adresses réunies. Protège votre API d’une attaque qui vient de nombreuses adresses.",
  "Headers that may carry the key, on the routes that do not ask for one.":
    "En-têtes qui peuvent porter la clé, sur les routes qui n’en demandent pas.",
  "Addresses that pass as if they had a key, such as 192.0.2.7 or 198.51.100.0/24: your offices, your partners, your monitoring.":
    "Adresses qui passent comme si elles avaient une clé, comme 192.0.2.7 ou 198.51.100.0/24 : vos bureaux, vos partenaires, votre supervision.",
  "Also limit each private address, such as 10.0.0.7. One of them may be your load balancer, which speaks for everybody: set SOAIG_TRUSTED_PROXIES first. Without this option, they only share the `total`.":
    "Limite aussi chaque adresse privée, comme 10.0.0.7. L’une d’elles peut être votre répartiteur de charge, qui parle pour tout le monde : réglez d’abord SOAIG_TRUSTED_PROXIES. Sans cette option, elles partagent seulement le `total`.",
  // ban
  Attacks: "Attaques",
  Period: "Période",
  Duration: "Durée",
  "Max duration": "Durée maximale",
  Never: "Jamais",
  "Private addresses": "Adresses privées",
  Abuseipdb: "AbuseIPDB",
  Report: "Signaler",
  Filter: "Filtre",
  "Changes the JSON of the requests and of the answers, with filters in the language of jq.":
    "Change le JSON des requêtes et des réponses, avec des filtres dans le langage de jq.",
  "Change of the body that the service receives.": "Changement du corps que reçoit le service.",
  "Filter of jq that turns the body of the client into the one of the service.":
    "Filtre jq qui transforme le corps du client en celui du service.",
  "Change of the body that the client receives, when the service succeeds (2xx). The client then waits for the whole answer: no streams and no WebSocket.":
    "Changement du corps que reçoit le client, quand le service réussit (2xx). Le client attend alors la réponse entière : ni flux, ni WebSocket.",
  "Filter of jq that turns the answer of the service into the one of the client.":
    "Filtre jq qui transforme la réponse du service en celle du client.",
  "Largest body to change, in bytes. A larger one is refused.":
    "Corps le plus grand à changer, en octets. Un corps plus grand est refusé.",
  "Longest time for one filter, in milliseconds.": "Durée maximale d’un filtre, en millisecondes.",
  Refusals: "Refus",
  "Refuses for a while the addresses that attack, or pass their limits, again and again.":
    "Refuse pendant un temps les adresses qui attaquent, ou dépassent leurs limites, plusieurs fois.",
  "Also ban an address after this number of requests over a limit of the plugins rate-limiting or connection-limiting. Only the limits by address count, not the ones of a consumer, a header or a route. Without a number, nobody is banned for it. Many people may share one address: start high, such as 1000.":
    "Bannit aussi une adresse après ce nombre de requêtes au-dessus d’une limite des plugins rate-limiting ou connection-limiting. Seules comptent les limites par adresse, pas celles d’un consumer, d’un en-tête ou d’une route. Sans nombre, personne n’est banni pour cela. Beaucoup de personnes peuvent partager une adresse : commencez haut, par exemple à 1000.",
  "Number of attacks after which an address is banned. Only the ones that the plugin waf refuses count, in its mode `block`.":
    "Nombre d’attaques après lequel une adresse est bannie. Seules comptent celles que le plugin waf refuse, dans son mode `block`.",
  "Seconds during which the attacks and the requests over a limit are counted.":
    "Secondes pendant lesquelles les attaques et les requêtes au-dessus d’une limite sont comptées.",
  "Seconds of the first ban. The next ones of the same address last twice as long each time.":
    "Secondes du premier bannissement. Les suivants de la même adresse durent deux fois plus longtemps à chaque fois.",
  "Longest ban, in seconds. An address that stays calm that long after a ban starts again from the first duration. A value under `duration` has no effect.":
    "Bannissement le plus long, en secondes. Une adresse qui reste calme aussi longtemps après un bannissement repart de la première durée. Une valeur inférieure à `duration` n’a pas d’effet.",
  "Addresses that are never banned, such as 192.0.2.7 or 198.51.100.0/24: your offices, your partners, your monitoring.":
    "Adresses qui ne sont jamais bannies, comme 192.0.2.7 ou 198.51.100.0/24 : vos bureaux, vos partenaires, votre supervision.",
  "Also ban private addresses, such as 10.0.0.7. One of them may be your load balancer, which would ban everybody: set SOAIG_TRUSTED_PROXIES first.":
    "Bannit aussi les adresses privées, comme 10.0.0.7. L’une d’elles peut être votre répartiteur de charge, ce qui bannirait tout le monde : réglez d’abord SOAIG_TRUSTED_PROXIES.",
  "Ask AbuseIPDB, a public list of the addresses that attack, before a ban. When it does not answer, nobody is banned. The requests are still refused one by one.":
    "Interroge AbuseIPDB, une liste publique des adresses qui attaquent, avant de bannir. Sans réponse, personne n’est banni. Les requêtes restent refusées une par une.",
  "Name of the file with your API key, in the folder of the workspace in SOAIG_SECRETS_DIR.":
    "Nom du fichier qui contient votre clé d’API, dans le dossier du workspace sous SOAIG_SECRETS_DIR.",
  "The ban is confirmed when the score of the address on AbuseIPDB, from 0 to 100, reaches this one. With 0, it needs no confirmation.":
    "Le bannissement est confirmé quand le score de l’adresse sur AbuseIPDB, de 0 à 100, atteint celui-ci. Avec 0, il n’a pas besoin de confirmation.",
  "Report the address to AbuseIPDB, where everybody can read it, with the number of attacks and their kinds. An address that only passes its limits is never reported. Nothing of the request nor of your service is sent.":
    "Signale l’adresse à AbuseIPDB, où tout le monde peut le lire, avec le nombre d’attaques et leurs types. Une adresse qui ne fait que dépasser ses limites n’est jamais signalée. Rien de la requête ni de votre service n’est envoyé.",

  // tool-acl
  Everyone: "Tout le monde",
  "Chooses which MCP tools each consumer sees and calls.":
    "Choisit les outils MCP que chaque consumer voit et appelle.",
  "Where agents connect, after the path of the route: the same `path` as in the plugin `mcp`. Every other path is refused, because a direct call to the API would go around the rules.":
    "Là où les agents se connectent, après le chemin de la route : le même `path` que dans le plugin `mcp`. Tout autre chemin est refusé, car un appel direct à l’API contournerait les règles.",
  "Tools for every client of the route, even without consumer. A `*` at the end stands for the rest of the name: `get_*`.":
    "Outils de tous les clients de la route, même sans consumer. Un `*` à la fin remplace le reste du nom : `get_*`.",
  "Tools for some consumers. A consumer has the tools of all its rules, and the ones of `everyone`. The other tools are hidden and refused.":
    "Outils de certains consumers. Un consumer a les outils de toutes ses règles, et ceux de `everyone`. Les autres outils sont cachés et refusés.",
  "The consumers in one of these groups.": "Les consumers d’un de ces groupes.",
  "The consumers with one of these names.": "Les consumers qui portent un de ces noms.",
  "Names of the tools. `get_*` stands for those that start with `get_`, and `*` for all of them.":
    "Noms des outils. `get_*` désigne ceux qui commencent par `get_`, et `*` les désigne tous.",

  // semantic-cache, from the version after 0.8.0. The former text of SOAIG_CACHE_SIZE stays below.
  "Memory for the answers that the plugins response-cache, llm-cache and semantic-cache keep.":
    "Mémoire pour les réponses que gardent les plugins response-cache, llm-cache et semantic-cache.",
  Embeddings: "Embeddings",
  Judge: "Juge",
  "Log questions": "Écrire les questions dans les logs",
  Model: "Modèle",
  Similarity: "Ressemblance",
  "Gives again the final answer of an agent when the same question comes back in other words.":
    "Redonne la réponse finale d’un agent quand la même question revient avec d’autres mots.",
  "`observe` looks for the answers and serves none: the logs and the metrics tell what it would have given. `serve` gives them.":
    "`observe` cherche les réponses sans les donner : les logs et les métriques disent ce qu’il aurait donné. `serve` les donne.",
  "Model that turns the questions into vectors, to find the close ones.":
    "Modèle qui transforme les questions en vecteurs, pour trouver celles qui sont proches.",
  "Small model that says whether two close questions want the same answer. Without its yes, the call goes on.":
    "Petit modèle qui dit si deux questions proches attendent la même réponse. Sans son oui, l’appel continue.",
  "`openai`, `mistral`, `gemini` or `ollama`, whose address Soaig knows, or a service of the workspace that speaks the format of OpenAI.":
    "`openai`, `mistral`, `gemini` ou `ollama`, dont Soaig connaît l’adresse, ou un service du workspace qui parle le format d’OpenAI.",
  "Name of the model, as the provider knows it.": "Nom du modèle, tel que le fournisseur le connaît.",
  "How close two questions must be before `judge` compares them, from 0 to 1. The right value depends on the model of `embeddings`.":
    "Ressemblance à partir de laquelle `judge` compare deux questions, de 0 à 1. La bonne valeur dépend du modèle d’`embeddings`.",
  "Tools whose result is the same for everyone and changes nothing, such as a search in a documentation. The answer of an agent that called another tool is not kept.":
    "Outils dont le résultat est le même pour tous et qui ne changent rien, comme une recherche dans une documentation. La réponse d’un agent qui a appelé un autre outil n’est pas gardée.",
  "Keep the answers of each client apart: by consumer, else by the token that `jwt` accepted, else by IP address. Turn it off to share them between everyone.":
    "Sépare les réponses de chaque client : par consumer, sinon par le token que `jwt` a accepté, sinon par adresse IP. Désactivez pour les partager entre tous.",
  "Milliseconds that `embeddings` and `judge` each have to answer. Past it, the call goes on without the cache.":
    "Millisecondes laissées à `embeddings` et à `judge`, chacun, pour répondre. Au-delà, l’appel continue sans le cache.",
  "Write in the logs the question and the close one that was found, to check what `observe` would give. Questions may hold personal data.":
    "Écrit dans les logs la question et la question proche trouvée, pour vérifier ce que donnerait `observe`. Les questions peuvent contenir des données personnelles.",

  // request-validator, from the version after 0.10.0
  Document: "Document",
  "On unknown operation": "Opération inconnue",
  "On unknown query": "Paramètre inconnu",
  "Refuses the requests that do not respect the OpenAPI document of the API.":
    "Refuse les requêtes qui ne respectent pas le document OpenAPI de l’API.",
  "`detect` writes in the logs what does not respect the document, and lets it pass. `block` refuses it. Start with the first, to find what the document forgets.":
    "`detect` écrit dans les logs ce qui ne respecte pas le document, et le laisse passer. `block` le refuse. Commencez par le premier, pour trouver ce que le document oublie.",
  "OpenAPI 3 document of the API, in JSON. Its references must stay inside it.":
    "Document OpenAPI 3 de l’API, en JSON. Ses références doivent rester à l’intérieur.",
  "What clients write before the paths of the document: `/shop` when they call /shop/orders and the document says /orders. Without it, the path of the first server of the document.":
    "Ce que les clients écrivent avant les chemins du document : `/shop` quand ils appellent /shop/orders et que le document dit /orders. Sans cette option, le chemin du premier serveur du document.",
  "In the mode `block`, what happens to a path or a method that the document does not have.":
    "Dans le mode `block`, ce que devient un chemin ou une méthode que le document n’a pas.",
  "In the mode `block`, what happens to a query parameter that the document does not have.":
    "Dans le mode `block`, ce que devient un paramètre de la requête que le document n’a pas.",
  "Largest JSON body to check, in bytes. The mode `block` refuses a larger one.":
    "Plus grand corps JSON à vérifier, en octets. Le mode `block` refuse un corps plus grand.",

  // secret-mask, from the version after 0.10.0
  Types: "Types",
  "Masks the emails, keys and card numbers of a request before a model receives them.":
    "Masque les emails, les clés et les numéros de carte d’une requête avant qu’un modèle ne les reçoive.",
  "What to mask: `email` for email addresses, `key` for API keys, tokens, private keys and passwords in URLs, `card` for the numbers of payment cards.":
    "Ce qu’il faut masquer : `email` pour les adresses email, `key` pour les clés d’API, les tokens, les clés privées et les mots de passe dans les URL, `card` pour les numéros de carte de paiement.",

  // compression, from the version after 0.11.0
  Encodings: "Encodages",
  Level: "Niveau",
  "Min bytes": "Taille minimale",
  "With cookies": "Avec des cookies",
  "Compresses the answers with gzip, Brotli or Zstandard, as each client accepts.":
    "Compresse les réponses avec gzip, Brotli ou Zstandard, selon ce que chaque client accepte.",
  "Encodings to use, the preferred one first: `zstd` (Zstandard, the fastest), `br` (Brotli, often the smallest) and `gzip` (the one that every client knows). The client says which ones it accepts. When it prefers one, its choice comes first.":
    "Encodages à utiliser, le préféré en premier : `zstd` (Zstandard, le plus rapide), `br` (Brotli, souvent le plus compact) et `gzip` (celui que tous les clients connaissent). Le client dit lesquels il accepte. S’il en préfère un, son choix passe d’abord.",
  "`fast` takes the least time, `small` gives the smallest answers and takes several times more time and memory, and `balanced` is close to the best of both.":
    "`fast` prend le moins de temps, `small` donne les plus petites réponses et prend plusieurs fois plus de temps et de mémoire, et `balanced` est proche du meilleur des deux.",
  "Types of content to compress, such as `application/json`. One that starts with `+` stands for all those that end with it: `+json` for `application/problem+json`. Images, videos and archives are already compressed.":
    "Types de contenu à compresser, comme `application/json`. Un type qui commence par `+` vaut pour tous ceux qui finissent ainsi : `+json` pour `application/problem+json`. Les images, les vidéos et les archives sont déjà compressées.",
  "Smallest answer to compress, in bytes. A small one gains nothing. An answer that the service sends without its length is always compressed.":
    "Plus petite réponse à compresser, en octets. Une petite réponse n’y gagne rien. Une réponse que le service envoie sans sa longueur est toujours compressée.",
  "Also compress the answers to the requests with a cookie, or with a password that the browser adds by itself. Only turn it on when no answer holds both a secret and a text chosen in the request: the size of a compressed answer could then reveal the secret (attack BREACH).":
    "Compresse aussi les réponses aux requêtes avec un cookie, ou avec un mot de passe que le navigateur ajoute de lui-même. À activer seulement si aucune réponse ne contient à la fois un secret et un texte choisi dans la requête : la taille d’une réponse compressée pourrait alors révéler le secret (attaque BREACH).",

  // csp
  Policy: "Politique",
  Reports: "Rapports",
  "Tells browsers what a page may load, and shows what this blocks before you enforce it.":
    "Dit aux navigateurs ce qu’une page peut charger, et montre ce que cela bloque avant de l’appliquer.",
  "`report` blocks nothing: browsers only say what the policy would block. `block` applies the policy. Start with the first, and look at the reports before you change.":
    "`report` ne bloque rien : les navigateurs disent seulement ce que la politique bloquerait. `block` applique la politique. Commencez par le premier, et regardez les rapports avant de changer.",
  "What the pages may load. A source is a word such as `self`, a site such as `https://cdn.example.com` or `*.example.com`, or a scheme such as `data:`.":
    "Ce que les pages peuvent charger. Une source est un mot comme `self`, un site comme `https://cdn.example.com` ou `*.example.com`, ou un schéma comme `data:`.",
  "Where everything may come from, when no other list below says more. `self` is your own site, `none` is nowhere. Start with `self`.":
    "D’où tout peut venir, quand aucune autre liste ci-dessous n’en dit plus. `self` est votre propre site, `none` est nulle part. Commencez par `self`.",
  "Scripts. Avoid `unsafe-inline` and `*`: with them, the policy does not stop an injected script. Allow one script written in a page with its hash, such as `sha256-...`, that the console of the browser gives.":
    "Scripts. Évitez `unsafe-inline` et `*` : avec eux, la politique n’arrête pas un script injecté. Autorisez un script écrit dans une page avec son empreinte, comme `sha256-...`, que la console du navigateur donne.",
  "Styles. `unsafe-inline` allows the ones written in the page, which many sites need.":
    "Styles. `unsafe-inline` autorise ceux écrits dans la page, dont beaucoup de sites ont besoin.",
  "Images. `data:` allows the ones written in the page.":
    "Images. `data:` autorise celles écrites dans la page.",
  "Fonts.": "Polices.",
  "Addresses that the scripts may call, such as an API or a WebSocket.":
    "Adresses que les scripts peuvent appeler, comme une API ou un WebSocket.",
  "Audio and video.": "Audio et vidéo.",
  "Sites that your pages may show in a frame, such as a video or a payment form.":
    "Sites que vos pages peuvent montrer dans un cadre, comme une vidéo ou un formulaire de paiement.",
  "Scripts that run in the background, such as a service worker.":
    "Scripts qui tournent en arrière-plan, comme un service worker.",
  "Frames and workers, for what `frame-src` and `worker-src` do not say.":
    "Cadres et workers, pour ce que `frame-src` et `worker-src` ne disent pas.",
  "Manifest of a web application.": "Manifeste d’une application web.",
  "Plugins of the browser, which nobody needs any more. Choose `none`.":
    "Plugins du navigateur, dont plus personne n’a besoin. Choisissez `none`.",
  "Only the `script` elements, in place of `script-src`.":
    "Seulement les éléments `script`, à la place de `script-src`.",
  "Only the scripts in attributes such as `onclick`, in place of `script-src`.":
    "Seulement les scripts dans des attributs comme `onclick`, à la place de `script-src`.",
  "Only the `style` elements and the style sheets, in place of `style-src`.":
    "Seulement les éléments `style` et les feuilles de style, à la place de `style-src`.",
  "Only the `style` attributes, in place of `style-src`.":
    "Seulement les attributs `style`, à la place de `style-src`.",
  "Addresses that the `base` element of a page may have. `default-src` does not cover it: choose `self` or `none`.":
    "Adresses que l’élément `base` d’une page peut avoir. `default-src` ne le couvre pas : choisissez `self` ou `none`.",
  "Where the forms may send what people type. `default-src` does not cover it.":
    "Où les formulaires peuvent envoyer ce que les personnes saisissent. `default-src` ne le couvre pas.",
  "Sites that may show your pages in a frame. `none` protects from clickjacking. `default-src` does not cover it.":
    "Sites qui peuvent montrer vos pages dans un cadre. `none` protège du détournement de clic. `default-src` ne le couvre pas.",
  "Takes away what a page can do, except what this list gives back. For pages that other people write. It only works in the mode `block`.":
    "Retire ce qu’une page peut faire, sauf ce que cette liste rend. Pour les pages que d’autres personnes écrivent. Ne marche que dans le mode `block`.",
  "Load over HTTPS what the pages ask over HTTP. It only works in the mode `block`.":
    "Charger en HTTPS ce que les pages demandent en HTTP. Ne marche que dans le mode `block`.",
  "Remove the policy that the service sends. Without this, browsers apply both, and block what either one blocks. In the mode `report`, only a policy that the service sends for reports is removed.":
    "Retirer la politique que le service envoie. Sinon, les navigateurs appliquent les deux, et bloquent ce que l’une ou l’autre bloque. Dans le mode `report`, seule une politique que le service envoie pour des rapports est retirée.",
  "Receive the reports of the browsers on the path `/csp-reports` of each route. The gateway counts them, and writes in its logs each thing that is blocked. The route must accept the method POST.":
    "Recevoir les rapports des navigateurs sur le chemin `/csp-reports` de chaque route. La gateway les compte, et écrit dans ses journaux chaque chose bloquée. La route doit accepter la méthode POST.",

  // redirect-list
  Redirects: "Redirections",
  "Sends many former addresses to their new ones, from one list.":
    "Envoie de nombreuses anciennes adresses vers les nouvelles, depuis une seule liste.",
  "Status of the redirects that do not have their own. Browsers remember `301` and `308` for a long time: try with `302` first. With `307` and `308`, the client keeps its method and its body.":
    "Statut des redirections qui n’ont pas le leur. Les navigateurs retiennent longtemps `301` et `308` : essayez d’abord avec `302`. Avec `307` et `308`, le client garde sa méthode et son corps.",
  "Former addresses, each with its new one. An address that is not in the list goes on to the service. When one is there twice, the first counts.":
    "Anciennes adresses, chacune avec la nouvelle. Une adresse absente de la liste continue vers le service. Quand une adresse y est deux fois, la première compte.",
  "Former path, such as `/old-page`, without its query. Capital letters and a `/` at the end count.":
    "Ancien chemin, comme `/old-page`, sans ses paramètres d’URL. Les majuscules et un `/` à la fin comptent.",
  "New address: a path such as `/new-page`, or a whole address such as `https://www.example.com/new-page`. Leave it out with the status `410`.":
    "Nouvelle adresse : un chemin comme `/new-page`, ou une adresse entière comme `https://www.example.com/new-page`. À laisser vide avec le statut `410`.",
  "Status of this answer, in place of the one of the list. `410` says that the page is gone for good.":
    "Statut de cette réponse, à la place de celui de la liste. `410` dit que la page a disparu pour de bon.",

  // scheduler
  Timezone: "Fuseau horaire",
  Closed: "Fermeture",
  Days: "Jours",
  From: "De",
  To: "À",
  Message: "Message",
  monday: "lundi",
  tuesday: "mardi",
  wednesday: "mercredi",
  thursday: "jeudi",
  friday: "vendredi",
  saturday: "samedi",
  sunday: "dimanche",
  "Closes an API at given hours of the week.": "Ferme une API à certaines heures de la semaine.",
  "Time zone in which the hours are read, summer time included.":
    "Fuseau horaire dans lequel les heures sont lues, heure d’été comprise.",
  "When the API is closed, every week. Periods may overlap.":
    "Quand l’API est fermée, chaque semaine. Les périodes peuvent se chevaucher.",
  "Days on which the period starts.": "Jours où la période commence.",
  "Start, such as `20:00`.": "Début, comme `20:00`.",
  "End, such as `08:00`: the API opens at this time. When it is not after `from`, the period ends on the next day.":
    "Fin, comme `08:00` : l’API ouvre à cette heure. Quand elle n’est pas après `from`, la période se termine le lendemain.",
  "What the client reads while the API is closed.": "Ce que le client lit pendant que l’API est fermée.",

  // webhook-signature, from the version after 0.10.0
  "Checks that a webhook comes from GitHub, Stripe or Slack, before the service receives it.":
    "Vérifie qu’un webhook vient de GitHub, de Stripe ou de Slack, avant que le service ne le reçoive.",
  "Who sends the webhooks: `github`, `stripe` or `slack`.":
    "Qui envoie les webhooks : `github`, `stripe` ou `slack`.",
  "Name of the file that holds the signing secret given by the provider, in the folder of the workspace in SOAIG_SECRETS_DIR.":
    "Nom du fichier qui contient le secret de signature donné par le fournisseur, dans le dossier du workspace sous SOAIG_SECRETS_DIR.",
  "Seconds during which a signature of `stripe` or `slack` is accepted. After that, nobody can send the same webhook again. `github` does not sign the time.":
    "Durée en secondes pendant laquelle une signature de `stripe` ou de `slack` est acceptée. Ensuite, personne ne peut renvoyer le même webhook. `github` ne signe pas l’heure.",

  // http-log and siem, from the version after 0.8.0. The former texts of http-log stay above.
  Events: "Événements",
  "Sends an entry for each request to Splunk, Datadog or any HTTP server, in batches.":
    "Envoie une entrée par requête à Splunk, à Datadog ou à un serveur HTTP, par lots.",
  "Address that receives the entries in POST requests.":
    "Adresse qui reçoit les entrées dans des requêtes POST.",
  "How the entries are sent: `json` for a JSON array, `splunk` for the HTTP Event Collector of Splunk, or `datadog` for the logs API of Datadog.":
    "Forme de l’envoi : `json` pour un tableau JSON, `splunk` pour le HTTP Event Collector de Splunk, ou `datadog` pour l’API de logs de Datadog.",
  "Name of the file that holds the token of the receiver, in the folder of the workspace in SOAIG_SECRETS_DIR.":
    "Nom du fichier qui contient le token du destinataire, dans le dossier du workspace sous SOAIG_SECRETS_DIR.",
  "Header that carries the token. By default `DD-API-KEY` with the format `datadog`, else `Authorization`.":
    "En-tête qui porte le token. Par défaut `DD-API-KEY` avec le format `datadog`, sinon `Authorization`.",
  "Word before the token in the header Authorization. By default `Splunk` with the format `splunk`, else `Bearer`. `none` for the token alone.":
    "Mot placé avant le token dans l’en-tête Authorization. Par défaut `Splunk` avec le format `splunk`, sinon `Bearer`. `none` pour le token seul.",
  "Other headers to send. Everyone who reads the configuration sees them: put a token in `secret`.":
    "Autres en-têtes à envoyer. Tous ceux qui lisent la configuration les voient : mettez un token dans `secret`.",
  "Share of the successful requests to send, such as `0.1` for one in ten. The errors, with a status of 400 or more, and what a plugin such as waf found suspicious are always sent.":
    "Part des requêtes réussies à envoyer, comme `0.1` pour une sur dix. Les erreurs, avec un statut de 400 ou plus, et ce qu’un plugin comme waf a trouvé suspect sont toujours envoyés.",
  "Sends the attacks and the refused accesses to a SIEM, such as Splunk or Elastic, in the format OCSF.":
    "Envoie les attaques et les accès refusés à un SIEM, comme Splunk ou Elastic, au format OCSF.",
  "Address that receives the events in POST requests.":
    "Adresse qui reçoit les événements dans des requêtes POST.",
  "How the events are sent: `json` for a JSON array, `splunk` for the HTTP Event Collector of Splunk, or `datadog` for the logs API of Datadog.":
    "Forme de l’envoi : `json` pour un tableau JSON, `splunk` pour le HTTP Event Collector de Splunk, ou `datadog` pour l’API de logs de Datadog.",
  "Over limit": "Limite dépassée",
  "Under attack": "Mode sous attaque",
  "What is sent. `attack` is what a plugin such as waf found suspicious, refused or not. `unauthorized` and `forbidden` are the requests that the gateway refused with the status 401 or 403, for instance for a wrong key. `banned`, `over_limit` and `under_attack` are the requests refused by the plugins ban, rate-limiting, connection-limiting and under-attack: a flood makes a great many of them.":
    "Ce qui est envoyé. `attack` est ce qu’un plugin comme waf a trouvé suspect, refusé ou non. `unauthorized` et `forbidden` sont les requêtes que la gateway a refusées avec le statut 401 ou 403, par exemple pour une mauvaise clé. `banned`, `over_limit` et `under_attack` sont les requêtes refusées par les plugins ban, rate-limiting, connection-limiting et under-attack : une inondation en produit un très grand nombre.",
  "Largest number of events sent together.": "Nombre maximal d’événements envoyés ensemble.",
  "Seconds to wait for more events before sending.": "Secondes d’attente d’autres événements avant l’envoi.",

  // Settings of the control plane and of the gateways
  "Address of the control plane.": "Adresse du control plane.",
  "Time between two reports to the control plane.": "Durée entre deux rapports au control plane.",
  "Cluster of this gateway.": "Cluster de cette gateway.",
  "File with the token of the Kubernetes pod, presented to the control plane in place of a certificate.":
    "Fichier du jeton du pod Kubernetes, présenté au control plane à la place d’un certificat.",
  "Token with which the gateway obtained its certificate.":
    "Jeton avec lequel la gateway a obtenu son certificat.",
  "File with this token, that the control plane writes.": "Fichier de ce jeton, écrit par le control plane.",
  "File where the control plane writes a token for the gateways of the same machine.":
    "Fichier où le control plane écrit un jeton pour les gateways de la même machine.",
  "Folder with the certificates of the link between the gateways and the control plane.":
    "Dossier des certificats de la liaison entre les gateways et le control plane.",
  "Plugins that may run.": "Plugins qui peuvent s’exécuter.",
  "Files with the public keys of other marketplaces than the one of Soaig.":
    "Fichiers des clés publiques des marketplaces autres que celle de Soaig.",
  "Opens the port for HTTPS. It is on when there is a default certificate.":
    "Ouvre le port HTTPS. Activé dès qu’il y a un certificat par défaut.",
  "File of the default public certificate.": "Fichier du certificat public par défaut.",
  "File of the private key of the default public certificate.":
    "Fichier de la clé privée du certificat public par défaut.",
  "Folder with the certificates by host.": "Dossier des certificats par domaine.",
  "Oldest version of TLS that clients may use.":
    "Version de TLS la plus ancienne que les clients peuvent utiliser.",
  "Only ciphers that clients may use. Without a value, those of the “intermediate” configuration.":
    "Seuls chiffrements que les clients peuvent utiliser. Sans valeur, ceux de la configuration « intermediate ».",
  "Only ciphers that clients may use, the preferred one first. Without a value, those of the “intermediate” configuration.":
    "Seuls chiffrements que les clients peuvent utiliser, le préféré en premier. Sans valeur, ceux de la configuration « intermediate ».",
  "Only groups that clients may use for the key exchange. Without a value, the hybrids with ML-KEM and the usual curves.":
    "Seuls groupes que les clients peuvent utiliser pour l’échange de clés. Sans valeur, les hybrides avec ML-KEM et les courbes habituelles.",
  "Hours after which a session of the portal ends.":
    "Heures au bout desquelles une session du portail se termine.",
  "Minutes without activity after which a session of the portal ends. With off, only its duration counts.":
    "Minutes sans activité au bout desquelles une session du portail se termine. Avec off, seule sa durée compte.",
  "Tells the browsers that reach the Admin API and the portal in HTTPS to never use HTTP again for this host, whatever the port is.":
    "Dit aux navigateurs qui joignent l’API d’administration et le portail en HTTPS de ne plus jamais utiliser HTTP pour cet hôte, quel que soit le port.",
  "Days that the audit log is kept. With off, forever.":
    "Jours pendant lesquels le journal d’audit est gardé. Avec off, pour toujours.",
  "Refuses the portal to the browsers of other machines that come in HTTP.":
    "Refuse le portail aux navigateurs des autres machines qui arrivent en HTTP.",
  "Folder with the keys that plugins present to other services.":
    "Dossier des clés que les plugins présentent à d’autres services.",
  "Countries of the addresses. Without a value, the database of the installed plugin, else of the image.":
    "Pays des adresses. Sans valeur, la base du plugin installé, sinon celle de l’image.",
  "Load balancers in front of the gateway, whose X-Forwarded-For and X-Forwarded-Proto are believed.":
    "Répartiteurs de charge devant la gateway, dont les en-têtes X-Forwarded-For et X-Forwarded-Proto sont crus.",
  "Redis or Valkey for shared quotas, bans and answers of models.":
    "Redis ou Valkey pour partager les quotas, les bannissements et les réponses des modèles.",
  "Worker processes. With “auto”, one for each CPU.":
    "Processus de travail. Avec « auto », un par processeur.",
  "Connections that each worker can hold.": "Connexions que chaque worker peut tenir.",
  "Idle connections to your APIs that each worker keeps.":
    "Connexions inactives vers vos API que chaque worker garde.",
  "Largest request body of a service that does not set its own limit.":
    "Taille maximale du corps d’une requête, pour un service sans limite propre.",
  "Largest limit of the request body that a service may set.":
    "Plus grande limite du corps d’une requête qu’un service peut fixer.",
  "Memory for the answers that the plugins response-cache and llm-cache keep.":
    "Mémoire pour les réponses que gardent les plugins response-cache et llm-cache.",
  "Memory for the counters of the quotas and of the limits.":
    "Mémoire pour les compteurs des quotas et des limites.",
  "Memory for the metrics.": "Mémoire pour les métriques.",
  "Access log on the standard output.": "Journal des accès sur la sortie standard.",
  "Least serious messages that the error log keeps.":
    "Gravité minimale des messages que garde le journal des erreurs.",
  "Port for HTTP.": "Port HTTP.",
  "Port for HTTPS.": "Port HTTPS.",
  "Private port with the health, the state and the metrics.":
    "Port privé qui donne la santé, l’état et les métriques.",
  "Address of PostgreSQL.": "Adresse de PostgreSQL.",
  "Administrator token. Without a value, only users come in.":
    "Jeton d’administrateur. Sans valeur, seuls les utilisateurs entrent.",
  "Address where the Admin API listens.": "Adresse où l’Admin API écoute.",
  "Address where the gateways connect.": "Adresse où les gateways se connectent.",
  "Addresses and ranges that may reach the Admin API and the portal. Without a value, everyone.":
    "Adresses et plages qui peuvent joindre l’Admin API et le portail. Sans valeur, tout le monde.",
  "Proxies in front of the Admin API, whose X-Forwarded-For and X-Forwarded-Proto are believed.":
    "Proxys devant l’Admin API, dont les en-têtes X-Forwarded-For et X-Forwarded-Proto sont crus.",
  "Admin portal.": "Portail d’administration.",
  "Address of the control plane in the browsers.": "Adresse du control plane dans les navigateurs.",
  "Address of the OpenID Connect provider. Without a value, people sign in with a password.":
    "Adresse du fournisseur OpenID Connect. Sans valeur, on se connecte avec un mot de passe.",
  "Identifier of Soaig at the OpenID Connect provider.":
    "Identifiant de Soaig chez le fournisseur OpenID Connect.",
  "Secret of Soaig at the OpenID Connect provider.": "Secret de Soaig chez le fournisseur OpenID Connect.",
  "Name of the OpenID Connect provider on the button of the portal.":
    "Nom du fournisseur OpenID Connect sur le bouton du portail.",
  "Field of the identity token that lists the groups.": "Champ du jeton d’identité qui liste les groupes.",
  "Folder with the schemas of your own plugins.": "Dossier des schémas de vos propres plugins.",
  "Catalog or folder where administrators install plugins from.":
    "Catalogue ou dossier d’où les administrateurs installent des plugins.",
  "Authority that signs the automatic certificates of the workspaces.":
    "Autorité qui signe les certificats automatiques des workspaces.",
  "Asks GitHub once a day for the last release of Soaig.":
    "Demande à GitHub, une fois par jour, la dernière version de Soaig.",
  "Looks for problems every 10 seconds. The MCP server and the emails turn it on.":
    "Cherche les problèmes toutes les 10 secondes. Le serveur MCP et les emails l’activent.",
  "MCP server for the AI agents that watch.": "Serveur MCP pour les agents IA qui surveillent.",
  "Server that sends the emails.": "Serveur qui envoie les emails.",
  "Address that sends the emails.": "Adresse qui envoie les emails.",
  "Account on the server that sends the emails.": "Compte sur le serveur qui envoie les emails.",
  "Password on the server that sends the emails.": "Mot de passe sur le serveur qui envoie les emails.",
  "Sends the emails over TLS.": "Envoie les emails par TLS.",
  "Kubernetes accounts whose pods may connect without a certificate.":
    "Comptes Kubernetes dont les pods peuvent se connecter sans certificat.",
  "Address where the Admin API also listens in HTTPS, with the certificate that the gateways check.":
    "Adresse où l’Admin API écoute aussi en HTTPS, avec le certificat que les gateways vérifient.",
  "Workspace that each Kubernetes account manages with the Ingress objects of its cluster.":
    "Workspace que chaque compte Kubernetes gère avec les objets Ingress de son cluster.",

  // Settings of the SIEM, from the version after 0.8.0
  "Looks for problems every 10 seconds. The MCP server, the emails and the SIEM turn it on.":
    "Cherche les problèmes toutes les 10 secondes. Le serveur MCP, les emails et le SIEM l’activent.",
  "Address of the SIEM that receives the sign-ins, the changes and the problems.":
    "Adresse du SIEM qui reçoit les connexions, les changements et les problèmes.",
  "How the events are sent to the SIEM: json, splunk or datadog.":
    "Forme de l’envoi des événements au SIEM : json, splunk ou datadog.",
  "Token of the SIEM.": "Jeton du SIEM.",
  "Header that carries the token of the SIEM. Without a value, the one of the format.":
    "En-tête qui porte le jeton du SIEM. Sans valeur, celui du format.",
  "Word before the token of the SIEM. Without a value, the one of the format.":
    "Mot placé avant le jeton du SIEM. Sans valeur, celui du format.",
};
