import { frSchemas } from "./fr.schemas";

/** French, by English text. A test checks that no text of the interface is missing. */
export const fr: Record<string, string> = {
  ...frSchemas,

  // Frame
  "Skip to the content": "Aller au contenu",
  Main: "Principal",
  Menu: "Menu",
  Workspace: "Workspace",
  Workspaces: "Workspaces",
  Manage: "Gérer",
  Language: "Langue",
  Theme: "Thème",
  "System theme": "Thème auto",
  "Light theme": "Thème clair",
  "Dark theme": "Thème sombre",
  "Sign out": "Se déconnecter",
  "Configuration, version {version}": "Configuration, version {version}",
  "Gateways up to date: {updated}/{online}": "Gateways à jour : {updated}/{online}",
  "This page does not exist": "Cette page n’existe pas",
  "Go to the fleet": "Aller à la flotte",
  "Go to…": "Aller à…",
  "Search a page, an object or an action": "Chercher une page, un objet ou une action",
  Results: "Résultats",

  // Sign in
  "Administrator token": "Jeton d’administrateur",
  "The value of SOAIG_ADMIN_TOKEN on the control plane. This tab forgets it when it is closed.":
    "La valeur de SOAIG_ADMIN_TOKEN sur le control plane. Cet onglet l’oublie à sa fermeture.",
  "Sign in": "Se connecter",
  "All your APIs.": "Toutes vos API.",
  "One door.": "Une seule porte.",
  "Sign in to run your gateways: routes, plugins, consumers, and the traffic as it happens.":
    "Connectez-vous pour piloter vos gateways : routes, plugins, consumers, et le trafic en direct.",
  "The session has ended. Sign in again.": "La session est terminée. Reconnectez-vous.",
  "This token is not the one of the control plane.": "Ce jeton n’est pas celui du control plane.",

  // Common
  "Loading…": "Chargement…",
  Search: "Chercher",
  "Nothing matches “{search}”.": "Rien ne correspond à « {search} ».",
  "Nothing here yet": "Rien ici pour l’instant",
  Name: "Nom",
  Value: "Valeur",
  "Values, separated by commas": "Valeurs, séparées par des virgules",
  Changed: "Modifié",
  Created: "Créé",
  Create: "Créer",
  Save: "Enregistrer",
  Cancel: "Annuler",
  Delete: "Supprimer",
  "Delete {name}": "Supprimer {name}",
  "Delete {name}?": "Supprimer {name} ?",
  Add: "Ajouter",
  "Remove {name}": "Retirer {name}",
  "Remove row {number}": "Retirer la ligne {number}",
  Copy: "Copier",
  Copied: "Copié",
  "Select the text to copy it": "Sélectionnez le texte pour le copier",
  On: "Activé",
  Off: "Désactivé",
  Never: "Jamais",
  Everything: "Tout",
  None: "Aucun",
  "Choose…": "Choisir…",
  optional: "facultatif",
  "This is not valid JSON.": "Ce n’est pas du JSON valide.",
  "The same in code": "La même chose en code",
  "{name} is created. The gateways apply it within seconds.":
    "{name} est créé. Les gateways l’appliquent en quelques secondes.",
  "{name} is saved. The gateways apply it within seconds.":
    "{name} est enregistré. Les gateways l’appliquent en quelques secondes.",
  "{name} is deleted.": "{name} est supprimé.",

  // Errors of the Admin API
  "The control plane does not answer.": "Le control plane ne répond pas.",
  "A valid administrator token is required.": "Un jeton d’administrateur valide est nécessaire.",
  "The configuration is not valid.": "La configuration n’est pas valide.",
  "The request body is too large.": "Le contenu envoyé est trop volumineux.",
  "This object does not exist.": "Cet objet n’existe pas.",
  "An object with this name already exists.": "Un objet porte déjà ce nom.",
  "Delete the content of the workspace first.": "Supprimez d’abord le contenu du workspace.",
  "The control plane hit an unexpected error.": "Le control plane a rencontré une erreur inattendue.",

  // Fleet
  Fleet: "Flotte",
  Gateways: "Gateways",
  "No gateway yet": "Aucune gateway pour l’instant",
  "A gateway appears here as soon as it connects to this control plane.":
    "Une gateway apparaît ici dès qu’elle se connecte à ce control plane.",
  "Connect a gateway": "Connecter une gateway",
  "Requests per second": "Requêtes par seconde",
  "{rate} req/s": "{rate} req/s",
  "{rate} of errors 5xx": "{rate} en erreur 5xx",
  "Errors 5xx": "Erreurs 5xx",
  "Open connections": "Connexions ouvertes",
  "Gateways online": "Gateways en ligne",
  "The chart starts with the second report of a gateway, within 20 seconds.":
    "La courbe commence au deuxième rapport d’une gateway, d’ici 20 secondes.",
  State: "État",
  Connections: "Connexions",
  "Last report": "Dernier rapport",
  "version {version}": "version {version}",
  "Up to date": "À jour",
  Updating: "Mise à jour",
  Offline: "Hors ligne",
  "Configuration refused": "Configuration refusée",
  "This gateway is not known.": "Cette gateway n’est pas connue.",
  "This gateway refused the last configuration": "Cette gateway a refusé la dernière configuration",
  "Version of Soaig": "Version de Soaig",
  Started: "Démarrée",
  Workers: "Workers",
  "Requests since the start": "Requêtes depuis le démarrage",
  "Shared memory": "Mémoire partagée",
  Control: "Contrôle",
  "Quota counters": "Compteurs de quotas",
  "Health checks": "Contrôles de santé",
  Metrics: "Métriques",
  "Health of the targets": "Santé des cibles",
  "No upstream has a health check.": "Aucun upstream n’a de contrôle de santé.",
  Healthy: "En bonne santé",
  Unhealthy: "En panne",
  "Installed plugins": "Plugins installés",

  // Objects
  Services: "Services",
  "New service": "Nouveau service",
  "The APIs behind the gateway.": "Les API derrière la gateway.",
  "The gateway forgets this API. A service that a route still uses cannot be deleted.":
    "La gateway oublie cette API. Un service encore utilisé par une route ne peut pas être supprimé.",
  Service: "Service",
  Upstream: "Upstream",
  Consumer: "Consumer",
  Plugin: "Plugin",
  Address: "Adresse",
  Routes: "Routes",
  "New route": "Nouvelle route",
  "Which requests go to which service.": "Quelles requêtes vont vers quel service.",
  "The requests of this route will get a 404 answer.":
    "Les requêtes de cette route recevront une réponse 404.",
  Requests: "Requêtes",
  Upstreams: "Upstreams",
  "New upstream": "Nouvel upstream",
  "The addresses that share the traffic of a service.":
    "Les adresses qui se partagent le trafic d’un service.",
  "An upstream that a service still uses cannot be deleted.":
    "Un upstream encore utilisé par un service ne peut pas être supprimé.",
  Consumers: "Consumers",
  "New consumer": "Nouveau consumer",
  "The applications and the people that call your APIs.":
    "Les applications et les personnes qui appellent vos API.",
  "A consumer that still has keys or plugins cannot be deleted.":
    "Un consumer qui a encore des clés ou des plugins ne peut pas être supprimé.",
  "API keys": "Clés d’API",
  "New API key": "Nouvelle clé d’API",
  "What consumers show to call an API protected by the key-auth plugin.":
    "Ce que les consumers présentent pour appeler une API protégée par le plugin key-auth.",
  "The gateways will refuse this key within seconds.":
    "Les gateways refuseront cette clé d’ici quelques secondes.",
  Expires: "Expire",
  "Copy this key now": "Copiez cette clé maintenant",
  "Soaig only keeps a hash of it: nobody will be able to read it again.":
    "Soaig n’en garde qu’une empreinte : personne ne pourra la relire.",
  "I have copied it": "Je l’ai copiée",
  Plugins: "Plugins",
  "New plugin": "Nouveau plugin",
  "Authentication, quotas and transformations, on everything or on a part of the traffic.":
    "Authentification, quotas et transformations, sur tout le trafic ou sur une partie.",
  "Requests will no longer go through this plugin. If it protects an API, that API becomes open.":
    "Les requêtes ne passeront plus par ce plugin. S’il protège une API, cette API devient ouverte.",
  "Applies to": "S’applique à",

  // Configuration
  Configuration: "Configuration",
  "The whole workspace in one file, the same as with soaigctl. Keep it in Git, or edit it here.":
    "Tout le workspace dans un fichier, le même qu’avec soaigctl. Gardez-le dans Git, ou modifiez-le ici.",
  "Declarative file": "Fichier déclaratif",
  "An object that you remove from a section is deleted. A section that you remove whole is left alone.":
    "Un objet retiré d’une section est supprimé. Une section retirée en entier reste telle quelle.",
  "Review the changes": "Voir les changements",
  "Apply these changes": "Appliquer ces changements",
  "Undo my edits": "Annuler mes modifications",
  "This file changes nothing.": "Ce fichier ne change rien.",
  "The configuration is applied. The gateways run it within seconds.":
    "La configuration est appliquée. Les gateways l’utilisent d’ici quelques secondes.",
  Changes: "Changements",
  Change: "Modifier",

  // Workspaces
  "Each one has its own objects, to isolate teams or environments.":
    "Chacun a ses propres objets, pour isoler des équipes ou des environnements.",
  "New workspace": "Nouveau workspace",
  "Only an empty workspace can be deleted.": "Seul un workspace vide peut être supprimé.",
};
