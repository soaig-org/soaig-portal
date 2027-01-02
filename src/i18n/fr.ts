import { frPlugins } from "./fr.plugins";
import { frSchemas } from "./fr.schemas";

/** French, by English text. A test checks that no text of the interface is missing. */
export const fr: Record<string, string> = {
  ...frSchemas,
  ...frPlugins,

  // What a plugin says of itself
  "More about {name}": "En savoir plus sur {name}",
  "Report a problem with {name}": "Signaler un problème avec {name}",

  // Frame
  "Skip to the content": "Aller au contenu",
  Main: "Principal",
  Menu: "Menu",
  Workspace: "Workspace",
  Workspaces: "Workspaces",
  "Manage the workspaces": "Gérer les workspaces",
  Language: "Langue",
  Theme: "Thème",
  "System theme": "Thème auto",
  "Light theme": "Thème clair",
  "Dark theme": "Thème sombre",
  "Sign out": "Se déconnecter",
  "Full screen": "Plein écran",
  "Leave the full screen": "Quitter le plein écran",
  "Reduce the menu": "Réduire le menu",
  "Widen the menu": "Agrandir le menu",
  "This page does not exist": "Cette page n’existe pas",
  "Go to the fleet": "Aller à la flotte",
  "Go to…": "Aller à…",
  "Search a page, an object or an action": "Chercher une page, un objet ou une action",
  Results: "Résultats",

  // Sign in
  "Administrator token": "Jeton d’administrateur",
  "The value of SOAIG_ADMIN_TOKEN on the control plane, to create the first users.":
    "La valeur de SOAIG_ADMIN_TOKEN sur le control plane, pour créer les premiers utilisateurs.",
  "Sign in with the administrator token": "Se connecter avec le jeton d’administrateur",
  "Sign in without the token": "Se connecter sans le jeton",
  "Username or email": "Identifiant ou e-mail",
  "The name or the password is wrong.": "Le nom ou le mot de passe est faux.",
  "Too many wrong passwords. Try again in a minute.":
    "Trop de mots de passe faux. Réessayez dans une minute.",
  "Sign in": "Se connecter",

  // Second factor
  "Confirm that it is you": "Confirmez que c’est vous",
  "Add an authenticator application": "Ajoutez une application d’authentification",
  "Scan this code with an authenticator application, such as Google Authenticator or Microsoft Authenticator.":
    "Scannez ce code avec une application d’authentification, par exemple Google Authenticator ou Microsoft Authenticator.",
  "QR code": "Code QR",
  "No camera? Type this key in the application:":
    "Pas d’appareil photo ? Saisissez cette clé dans l’application :",
  "Open your authenticator application.": "Ouvrez votre application d’authentification.",
  "We sent a code to {address}. It works for ten minutes.":
    "Nous avons envoyé un code à {address}. Il fonctionne pendant dix minutes.",
  "Six-digit code": "Code à six chiffres",
  "Six digits": "Six chiffres",
  "Recovery code": "Code de secours",
  "Use a recovery code": "Utiliser un code de secours",
  "Use the application": "Utiliser l’application",
  "Start again": "Recommencer",
  "Save your recovery codes": "Gardez vos codes de secours",
  "Each code replaces your phone once, if you lose it. Keep them in a safe place: nobody will be able to read them again.":
    "Chaque code remplace votre téléphone une fois, si vous le perdez. Rangez-les en lieu sûr : personne ne pourra les relire.",
  "I have saved them": "Je les ai gardés",
  "Authenticator application": "Application d’authentification",
  "Change the application": "Changer d’application",
  "Add an application": "Ajouter une application",
  "It gives the code of each sign in. Recovery codes left: {count}.":
    "Elle donne le code de chaque connexion. Codes de secours restants : {count}.",
  "Google Authenticator, Microsoft Authenticator or another one, to sign in without waiting for an email.":
    "Google Authenticator, Microsoft Authenticator ou une autre, pour se connecter sans attendre un e-mail.",
  "Two-factor authentication": "Double authentification",
  "Require a second factor.": "Imposer la double authentification.",
  "What the sign in asks for after the password. The identity provider checks its own accounts.":
    "Ce que la connexion demande après le mot de passe. Le fournisseur d’identité vérifie lui-même ses comptes.",
  "Accepted methods": "Méthodes acceptées",
  "Google Authenticator, Microsoft Authenticator or another one, even without network.":
    "Google Authenticator, Microsoft Authenticator ou une autre, même sans réseau.",
  "Needs the file encryption.key on the control plane.":
    "Demande le fichier encryption.key sur le control plane.",
  "Code by email": "Code par e-mail",
  "Easier, but whoever reads the emails of a person can sign in for them.":
    "Plus simple, mais qui lit les e-mails d’une personne peut se connecter à sa place.",
  "Needs SOAIG_SMTP_SERVER on the control plane.": "Demande SOAIG_SMTP_SERVER sur le control plane.",
  "Without any method, a password is enough.": "Sans aucune méthode, un mot de passe suffit.",
  "Each person adds the application the next time that they sign in.":
    "Chaque personne ajoute l’application à sa prochaine connexion.",
  "Each person receives a code when they sign in.": "Chaque personne reçoit un code quand elle se connecte.",
  "Each person receives a code by email, unless they add an application on the page of their account.":
    "Chaque personne reçoit un code par e-mail, sauf si elle ajoute une application sur la page de son compte.",
  "Users without email address: {count}.": "Utilisateurs sans adresse e-mail : {count}.",
  "They cannot sign in until you give them one.":
    "Ils ne pourront pas se connecter tant que vous ne leur en donnez pas une.",
  "A change closes the sessions of the other users. The personal tokens keep working.":
    "Un changement ferme les sessions des autres utilisateurs. Les jetons personnels continuent de fonctionner.",
  "The two-factor authentication is saved.": "La double authentification est enregistrée.",
  "Remove it if they lost their phone and their recovery codes.":
    "Retirez-la si la personne a perdu son téléphone et ses codes de secours.",
  "Remove the application": "Retirer l’application",
  "Remove the application of {name}?": "Retirer l’application de {name} ?",
  "Their sessions close. Their password is then enough to add another application: make sure that they are the one who asks.":
    "Ses sessions se ferment. Son mot de passe suffit ensuite pour ajouter une autre application : vérifiez que la demande vient bien de cette personne.",
  "The application of {name} is removed.": "L’application de {name} est retirée.",
  "is wrong, or was already used": "est faux, ou a déjà servi",
  "is too easy to guess": "est trop facile à deviner",
  "Too many wrong codes. Wait before you try again, an hour at most.":
    "Trop de codes faux. Attendez avant de réessayer, une heure au plus.",
  "Too many codes were sent. Use the last one, or try again in ten minutes.":
    "Trop de codes ont été envoyés. Utilisez le dernier, ou réessayez dans dix minutes.",
  "A second factor is required, and your account has none that works. Ask an administrator.":
    "La double authentification est obligatoire, et votre compte n’a aucune méthode qui fonctionne. Demandez à un administrateur.",
  "This sign in has expired. Start again.": "Cette connexion a expiré. Recommencez.",
  "This code is too late. Start again.": "Ce code arrive trop tard. Recommencez.",
  "The administrator does not accept the authenticator applications.":
    "L’administrateur n’accepte pas les applications d’authentification.",
  "would lock you out: your account has no email address":
    "vous empêcherait de vous connecter : votre compte n’a pas d’adresse e-mail",
  "needs the file encryption.key on the control plane: run soaigctl certs again, and restart it":
    "demande le fichier encryption.key sur le control plane : relancez soaigctl certs, puis redémarrez-le",
  "needs SOAIG_SMTP_SERVER on the control plane": "demande SOAIG_SMTP_SERVER sur le control plane",

  // First administrator
  "Choose your name and your password": "Choisissez votre nom et votre mot de passe",
  "If this account exists, it gets this password and becomes an administrator.":
    "Si ce compte existe, il reçoit ce mot de passe et devient administrateur.",
  "Create the first administrator": "Créer le premier administrateur",
  "Nobody has an account yet. Run this command on the machine of the control plane:":
    "Personne n’a encore de compte. Lancez cette commande sur la machine du control plane :",
  "Then open the link that it writes. It works once, for an hour.":
    "Ouvrez ensuite le lien qu’elle écrit. Il marche une fois, pendant une heure.",
  "The link is wrong, was used, or has expired. Run soaig-control-plane admin-link again.":
    "Le lien est faux, a déjà servi ou a expiré. Relancez soaig-control-plane admin-link.",
  Continue: "Continuer",

  // Publish an API
  "Publish an API": "Publier une API",
  "Your API is published": "Votre API est publiée",
  API: "API",
  "One of mine": "Une des miennes",
  "The gateways call its address.": "Les gateways appellent son adresse.",
  "A sample": "Un exemple",
  "The gateway answers itself with a short text, to try.":
    "La gateway répond elle-même un court texte, pour essayer.",
  "Address of the API": "Adresse de l’API",
  "It starts with http:// or https://": "Elle commence par http:// ou https://",
  "As the gateways see it. In a container, localhost is the container: write host.docker.internal for a program of the same machine.":
    "Telle que les gateways la voient. Dans un conteneur, localhost est le conteneur : écrivez host.docker.internal pour un programme de la même machine.",
  "Public path": "Chemin public",
  "It starts with / and has no space": "Il commence par / et n’a pas d’espace",
  "The calls to this path of the gateways go to the API.":
    "Les appels à ce chemin des gateways vont à l’API.",
  "Who may call it": "Qui peut l’appeler",
  "Those who have a key": "Ceux qui ont une clé",
  "You receive the first key now.": "Vous recevez la première clé tout de suite.",
  Everyone: "Tout le monde",
  "Everyone who reaches the gateways.": "Tous ceux qui atteignent les gateways.",
  "Something already has the name of this path. Choose another one.":
    "Un objet porte déjà le nom de ce chemin. Choisissez-en un autre.",
  "Call it": "Appelez-la",
  "Address of the gateways": "Adresse des gateways",
  "The answer is:": "La réponse est :",
  "Waiting for the first call…": "En attente du premier appel…",
  "The first call arrived.": "Le premier appel est arrivé.",
  "The first call arrived, but the API does not answer well.":
    "Le premier appel est arrivé, mais l’API ne répond pas bien.",
  "Status {status}. Check the address of the API: the gateways must reach it.":
    "Statut {status}. Vérifiez l’adresse de l’API : les gateways doivent l’atteindre.",
  "See its settings": "Voir ses réglages",
  "Your gateways are ready": "Vos gateways sont prêtes",
  "They have no API to serve yet.": "Elles n’ont pas encore d’API à servir.",

  // Sign up
  "Create an account": "Créer un compte",
  "I already have an account": "J’ai déjà un compte",
  "Work email": "E-mail professionnel",
  "In one of these domains: {domains}.": "Dans un de ces domaines : {domains}.",
  "Sign up with {provider}": "S’inscrire avec {provider}",
  "Receive a link": "Recevoir un lien",
  "Open the link that you receive": "Ouvrez le lien que vous recevez",
  "We write to {email}. The link works for an hour.":
    "Nous écrivons à {email}. Le lien fonctionne pendant une heure.",
  "Nothing after five minutes? Look at the spam, then ask again.":
    "Rien après cinq minutes ? Regardez dans les indésirables, puis redemandez un lien.",
  "Your name, and the one of your workspace": "Votre identifiant, et le nom de votre workspace",
  "Lowercase letters, digits and hyphens": "Des minuscules, des chiffres et des tirets",
  "Your APIs will answer on {host}. It never changes.":
    "Vos API répondront sur {host}. Ce nom ne change jamais.",
  "The same password again": "Le même mot de passe, encore une fois",
  "The two passwords are different.": "Les deux mots de passe sont différents.",
  "Create my account": "Créer mon compte",
  "Name of your workspace": "Nom de votre workspace",
  "Create my workspace": "Créer mon workspace",
  "No email can leave. Sign up with the identity provider.":
    "Aucun e-mail ne peut partir. Inscrivez-vous avec le fournisseur d’identité.",
  "Self-service sign-up": "Inscription en self-service",
  "Let people create their own account.": "Laisser chacun créer son compte.",
  "People create their own account, and a workspace that they edit. They see no other one.":
    "Chacun crée son compte, et un workspace qu’il modifie. Il n’en voit aucun autre.",
  "The sign-up is saved.": "L’inscription est enregistrée.",
  "Nobody can sign up for now.": "Personne ne peut s’inscrire pour l’instant.",
  "Set SOAIG_PUBLIC_URL on the control plane, and SOAIG_SMTP_SERVER or an identity provider: each person proves who they are.":
    "Réglez SOAIG_PUBLIC_URL sur le control plane, et SOAIG_SMTP_SERVER ou un fournisseur d’identité : chaque personne prouve qui elle est.",
  "Who creates the accounts": "Qui crée les comptes",
  "Administrators only": "Les administrateurs seulement",
  "The accounts that exist stay.": "Les comptes existants restent.",
  "Everyone in the domains below": "Toute personne des domaines ci-dessous",
  "They can make the gateways call any address of your network: only open it to people you trust.":
    "Ces personnes peuvent faire appeler aux gateways n’importe quelle adresse de votre réseau : ouvrez l’inscription à des personnes de confiance.",
  "Email domains": "Domaines des e-mails",
  "One per line, such as example.com. Each person proves that they own their address.":
    "Un par ligne, par exemple example.com. Chaque personne prouve que l’adresse est la sienne.",
  "Domain of the workspaces": "Domaine des workspaces",
  "The workspace shop only serves shop.{domain}. Point *.{domain} to your gateways.":
    "Le workspace shop ne sert que shop.{domain}. Faites pointer *.{domain} vers vos gateways.",
  "Cluster that serves them": "Cluster qui les sert",
  "Only the gateways without cluster": "Seulement les gateways sans cluster",
  "What the new workspaces may use": "Ce que les nouveaux workspaces peuvent utiliser",
  "is taken": "est déjà pris",
  "must have lowercase letters, digits and hyphens only, 63 at most":
    "Des minuscules, des chiffres et des tirets seulement, 63 au plus.",
  "The link is wrong, was used, or has expired. Ask for another one.":
    "Le lien est faux, a déjà servi ou a expiré. Demandez-en un autre.",
  "This address already has an account. Sign in with it.":
    "Cette adresse a déjà un compte. Connectez-vous avec elle.",
  "Nobody may sign up here. Ask an administrator for an account.":
    "Personne ne peut s’inscrire ici. Demandez un compte à un administrateur.",
  "Too many people are signing up. Try again in an hour.":
    "Trop de personnes s’inscrivent. Réessayez dans une heure.",
  "needs the portal, SOAIG_PUBLIC_URL, and SOAIG_SMTP_SERVER or SOAIG_OIDC_ISSUER on the control plane":
    "demande le portail, SOAIG_PUBLIC_URL, et SOAIG_SMTP_SERVER ou SOAIG_OIDC_ISSUER sur le control plane",
  "is required to open the sign-up": "est obligatoire pour ouvrir l’inscription",
  "must be the domain of email addresses, such as example.com":
    "Il faut le domaine d’adresses e-mail, par exemple example.com.",
  "must be a domain, such as apis.example.com": "Il faut un domaine, par exemple apis.example.com.",
  "Choose an address in {domains}.": "Choisissez une adresse dans {domains}.",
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
  "Leave without saving?": "Quitter sans enregistrer ?",
  "Your changes on this page will be lost.": "Vos modifications sur cette page seront perdues.",
  "Keep editing": "Continuer à modifier",
  "Leave without saving": "Quitter sans enregistrer",
  "Delete {name}?": "Supprimer {name} ?",
  Add: "Ajouter",
  "Remove {name}": "Retirer {name}",
  "Row {number}": "Ligne {number}",
  "Remove row {number}": "Retirer la ligne {number}",
  "Move row {number} up": "Monter la ligne {number}",
  Copy: "Copier",
  Copied: "Copié",
  "Select the text to copy it": "Sélectionnez le texte pour le copier",
  On: "Activé",
  Off: "Désactivé",
  "Service off": "Service désactivé",
  Never: "Jamais",
  Everything: "Tout",
  None: "Aucun",
  "Choose…": "Choisir…",
  optional: "facultatif",
  Example: "Exemple",
  "not saved": "non enregistré",
  "The filter is valid.": "Le filtre est valide.",
  "The filter works.": "Le filtre fonctionne.",
  "Line {line}, column {column}: {message}": "Ligne {line}, colonne {column} : {message}",
  "The example is not valid JSON: {message}": "L’exemple n’est pas du JSON valide : {message}",
  "This control plane cannot run filters.": "Ce control plane ne peut pas exécuter de filtres.",
  "The filter has a mistake at line {line}, column {column}.":
    "Le filtre a une erreur à la ligne {line}, colonne {column}.",
  "A closing brace is missing: }": "Il manque une accolade fermante : }",
  "A closing bracket is missing: ]": "Il manque un crochet fermant : ]",
  "A closing parenthesis is missing: )": "Il manque une parenthèse fermante : )",
  'A closing quote is missing: "': 'Il manque un guillemet fermant : "',
  "The filter is not complete.": "Le filtre n’est pas complet.",
  "{found} is not expected here.": "{found} n’est pas attendu ici.",
  "The function {name} does not exist.": "La fonction {name} n’existe pas.",
  "The variable {name} does not exist.": "La variable {name} n’existe pas.",
  "A filter cannot read files.": "Un filtre ne peut pas lire de fichiers.",
  "The filter gives no result.": "Le filtre ne donne aucun résultat.",
  "The filter gives several results: put it between [ and ] to make a list.":
    "Le filtre donne plusieurs résultats : mettez-le entre [ et ] pour en faire une liste.",
  "The filter takes too long, or too much memory.": "Le filtre prend trop de temps ou trop de mémoire.",
  "The result holds bytes, which JSON does not have.": "Le résultat contient des octets, que JSON n’a pas.",
  "The result has a key that is not a text.": "Le résultat a une clé qui n’est pas un texte.",
  "{key} cannot be read in {value}.": "Impossible de lire {key} dans {value}.",
  "This cannot be calculated: {operation}.": "Ce calcul est impossible : {operation}.",
  "{value} is not of the type {type}.": "{value} n’est pas du type {type}.",
  "line {line}, column {column}": "ligne {line}, colonne {column}",
  "This is not valid JSON.": "Ce n’est pas du JSON valide.",
  Code: "Code",
  "The same in code": "La même chose en code",
  "{name} is created. The gateways apply it within seconds.":
    "{name} est créé. Les gateways l’appliquent en quelques secondes.",
  "Turn on {name}": "Activer {name}",
  "Turn off {name}?": "Désactiver {name} ?",
  "Turn off": "Désactiver",
  "If it protects an API, that API becomes open.": "S’il protège une API, cette API devient ouverte.",
  Health: "Santé",
  "required without “{field}”": "obligatoire sans « {field} »",
  "{name} is on. The gateways apply it within seconds.":
    "{name} est activé. Les gateways l’appliquent en quelques secondes.",
  "{name} is off. The requests of its routes get a 503 answer.":
    "{name} est désactivé. Les requêtes de ses routes reçoivent une réponse 503.",
  "{name} is off. Its requests get a 503 answer.":
    "{name} est désactivé. Ses requêtes reçoivent une réponse 503.",
  "{name} is off. The requests on its paths get a 503 answer.":
    "{name} est désactivé. Les requêtes vers ses chemins reçoivent une réponse 503.",
  "{name} is off. If it protects an API, that API is now open.":
    "{name} est désactivé. S’il protège une API, cette API est maintenant ouverte.",
  "{name} is saved. The gateways apply it within seconds.":
    "{name} est enregistré. Les gateways l’appliquent en quelques secondes.",
  "{name} is deleted.": "{name} est supprimé.",

  // Errors of the Admin API
  "The upstreams of this workspace come from the objects of Kubernetes. Change them there.":
    "Les upstreams de ce workspace viennent des objets de Kubernetes. Changez-les là-bas.",
  "The services of this workspace come from the objects of Kubernetes. Change them there.":
    "Les services de ce workspace viennent des objets de Kubernetes. Changez-les là-bas.",
  "The routes of this workspace come from the objects of Kubernetes. Change them there.":
    "Les routes de ce workspace viennent des objets de Kubernetes. Changez-les là-bas.",
  'The plugins of this workspace whose name starts with "gateway-api." come from the objects of Kubernetes. Change them there.':
    "Les plugins de ce workspace dont le nom commence par « gateway-api. » viennent des objets de Kubernetes. Changez-les là-bas.",
  "The control plane does not answer.": "Le control plane ne répond pas.",
  "A valid administrator token is required.": "Un jeton d’administrateur valide est nécessaire.",
  "The configuration is not valid.": "La configuration n’est pas valide.",
  "The request body is too large.": "Le contenu envoyé est trop volumineux.",
  "This object does not exist.": "Cet objet n’existe pas.",
  "An object with this name already exists.": "Un objet porte déjà ce nom.",
  "The workspace has content, or a cluster serves it.": "Le workspace a du contenu, ou un cluster le sert.",
  "The default workspace cannot be deleted.": "Le workspace default ne peut pas être supprimé.",
  "Gateways of this cluster reported in the last hour. Stop them first.":
    "Des gateways de ce cluster ont donné signe de vie depuis une heure. Arrêtez-les d’abord.",
  "A gateway with this name is connected. Stop it first.":
    "Une gateway de ce nom est connectée. Arrêtez-la d’abord.",
  "Other gateways have the same certificate. Refuse it with soaigctl certs --revoke.":
    "D’autres gateways ont le même certificat. Refusez-le avec soaigctl certs --revoke.",
  "This control plane does not hold the key that signs the certificates: use soaigctl certs.":
    "Ce control plane n’a pas la clé qui signe les certificats : utilisez soaigctl certs.",
  "The identity provider manages this user. Change the rights of their groups.":
    "Le fournisseur d’identité gère cet utilisateur. Changez les droits de ses groupes.",
  "Only an administrator may do this.": "Seul un administrateur peut faire cela.",
  "Choose a workspace: you may not read all of them.":
    "Choisissez un workspace : vous ne pouvez pas tous les lire.",
  "The control plane answered with status {status}.": "Le control plane a répondu avec le statut {status}.",
  "Try again": "Réessayer",
  "The plugin {name} does not exist.": "Le plugin {name} n’existe pas.",
  "The workspace {name} may not use the plugin {plugin}.":
    "Le workspace {name} ne peut pas utiliser le plugin {plugin}.",
  "{name} is there twice.": "{name} est présent deux fois.",
  "Between {least} and {most} characters are needed.": "Il faut entre {least} et {most} caractères.",
  "is not an email address": "n’est pas une adresse e-mail",
  "belongs to another user": "appartient à un autre utilisateur",
  "a plugin limited to a consumer cannot change the order, which is the same for every client":
    "un plugin limité à un consumer ne peut pas changer l’ordre, qui est le même pour tous les clients",
  "The database does not answer.": "La base de données ne répond pas.",
  "Open the portal in HTTPS: in HTTP, anybody on the way reads the passwords.":
    "Ouvrez le portail en HTTPS : en HTTP, n’importe qui sur le chemin lit les mots de passe.",
  "This address may not use the Admin API.": "Cette adresse n’a pas accès à l’Admin API.",
  "{name} is still used by:": "{name} est encore utilisé par :",
  "The workspace {name} does not exist.": "Le workspace {name} n’existe pas.",
  "The {kind} {name} does not exist.": "L’objet {kind} {name} n’existe pas.",
  "A name has letters, digits, dots, dashes and underscores, and starts with a letter or a digit.":
    "Un nom a des lettres sans accent, des chiffres, des points, des tirets et des tirets bas, et commence par une lettre ou un chiffre.",
  "{value} is not a host name. Write it in lower case, without http://, port or path.":
    "{value} n’est pas un nom d’hôte. Écrivez-le en minuscules, sans http://, port ni chemin.",
  "{value} is not a web address. It starts with http:// or https://.":
    "{value} n’est pas une adresse web. Elle commence par http:// ou https://.",
  "{value} is not a path. It starts with / and has no space.":
    "{value} n’est pas un chemin. Il commence par / et n’a pas d’espace.",
  "Write {value} in capital letters.": "Écrivez {value} en majuscules.",
  "{value} does not have the expected format.": "{value} n’a pas le format attendu.",
  "{value} is not an IP address, nor a range such as 10.0.0.0/8.":
    "{value} n’est ni une adresse IP, ni une plage comme 10.0.0.0/8.",
  "Fill in at least one of these fields.": "Remplissez au moins un de ces champs.",
  "Items needed, at least: {count}.": "Éléments nécessaires, au moins : {count}.",
  "Items allowed, at most: {count}.": "Éléments autorisés, au plus : {count}.",
  "Characters needed, at least: {count}.": "Caractères nécessaires, au moins : {count}.",
  "Characters allowed, at most: {count}.": "Caractères autorisés, au plus : {count}.",
  "The minimum is {limit}.": "Le minimum est {limit}.",
  "The maximum is {limit}.": "Le maximum est {limit}.",
  "Missing: {names}.": "Il manque : {names}.",
  "Unknown: {names}.": "Inconnu : {names}.",
  "Choose one of {values}.": "Choisissez parmi {values}.",
  "The type {want} is expected, not {got}.": "Le type {want} est attendu, pas {got}.",
  "The same item is there twice.": "Le même élément est présent deux fois.",
  "{other} already runs the plugin {plugin} at the same place.":
    "{other} exécute déjà le plugin {plugin} au même endroit.",
  "The domain {host} is reserved: the workspace {name} may not serve it.":
    "Le domaine {host} est réservé : le workspace {name} ne peut pas le servir.",
  "The workspace {name} may not serve the domain {host}.":
    "Le workspace {name} ne peut pas servir le domaine {host}.",
  "this name is already used": "ce nom est déjà pris",
  "this value is not allowed here": "cette valeur n’est pas acceptée ici",
  "empty segments are not allowed": "le chemin ne peut pas contenir //",
  "relative segments are not allowed": "le chemin ne peut pas contenir . ni ..",
  "is required": "est obligatoire",
  "is not your password": "n’est pas votre mot de passe",
  "The control plane hit an unexpected error.": "Le control plane a rencontré une erreur inattendue.",

  // Fleet
  Fleet: "Flotte",
  Gateways: "Gateways",
  "No gateway yet": "Aucune gateway pour l’instant",
  "A gateway appears here as soon as it connects to this control plane.":
    "Une gateway apparaît ici dès qu’elle se connecte à ce control plane.",
  "Add a gateway": "Ajouter une gateway",
  "It needs a token, which gives it its certificate. It then renews it alone.":
    "Elle a besoin d’un jeton, qui lui donne son certificat. Elle le renouvelle ensuite seule.",
  "What joins with this token": "Ce qui s’inscrit avec ce jeton",
  "One gateway": "Une gateway",
  "The token works once, for an hour.": "Le jeton sert une seule fois, pendant une heure.",
  "The gateways of a cluster": "Les gateways d’un cluster",
  "The token works for any number of them, until it ends or you revoke it.":
    "Le jeton sert à autant de gateways que nécessaire, jusqu’à sa fin ou sa révocation.",
  "To add several gateways with one token, create their cluster first.":
    "Pour ajouter plusieurs gateways avec un seul jeton, créez d’abord leur cluster.",
  "Name of the gateway": "Nom de la gateway",
  "It takes the place of a stopped gateway with the same name.":
    "Elle prend la place d’une gateway arrêtée qui porte le même nom.",
  "Start this gateway": "Démarrez cette gateway",
  "Start the gateways of {cluster}": "Démarrez les gateways de {cluster}",
  "This command starts a gateway, on a machine that reaches the port 8005 of the control plane. Correct its address if needed.":
    "Cette commande démarre une gateway, sur une machine qui atteint le port 8005 du control plane. Corrigez son adresse si besoin.",
  "Waiting for {name}…": "En attente de {name}…",
  "{name} is connected.": "{name} est connectée.",
  "Tokens that still work": "Jetons encore valables",
  "For what": "Pour quoi",
  "Last use": "Dernière utilisation",
  "Revoke {name}": "Révoquer {name}",
  Revoke: "Révoquer",
  "Revoke {name}?": "Révoquer {name} ?",
  "No gateway can join with this token any more. Those that joined stay.":
    "Plus aucune gateway ne pourra s’inscrire avec ce jeton. Celles déjà inscrites restent.",
  Remove: "Retirer",
  "Remove {name}?": "Retirer {name} ?",
  "Its certificate is refused from now on. To bring it back, give it a new token.":
    "Son certificat est désormais refusé. Pour la faire revenir, donnez-lui un nouveau jeton.",
  "{name} is removed.": "{name} est retirée.",
  "Requests per second": "Requêtes par seconde",
  "{rate} req/s": "{rate} req/s",
  "{rate} of errors 5xx": "{rate} en erreur 5xx",
  "Errors 5xx": "Erreurs 5xx",
  "Open connections": "Connexions ouvertes",
  "Gateways online": "Gateways en ligne",
  "The chart starts with the second report of a gateway, within 20 seconds.":
    "La courbe commence au deuxième rapport d’une gateway, d’ici 20 secondes.",
  "Requests by country, in the last hour": "Requêtes par pays, depuis une heure",
  "{count} requests, {share}": "{count} requêtes, {share}",
  Country: "Pays",
  Share: "Part",
  "Requests in 2 minutes": "Requêtes en 2 minutes",
  "No gateway online": "Aucune gateway en ligne",
  "Services in trouble: {count}/{total}": "Services en difficulté : {count}/{total}",
  State: "État",
  Connections: "Connexions",
  "version {version}": "version {version}",
  Synchronized: "Synchronisée",
  Synchronizing: "Synchronisation",
  Offline: "Hors ligne",
  "Online: {online}/{total}": "En ligne : {online}/{total}",
  "Offline for {duration}": "Hors ligne depuis {duration}",
  "Last report: {date}": "Dernier rapport : {date}",
  "Configuration refused": "Configuration refusée",
  "This gateway is not known.": "Cette gateway n’est pas connue.",
  "This gateway refused the last configuration": "Cette gateway a refusé la dernière configuration",
  Version: "Version",
  "Version of Soaig": "Version de Soaig",
  "To upgrade": "À mettre à jour",
  "To upgrade: {count}": "À mettre à jour : {count}",
  "Gateways to upgrade: {count}": "Gateways à mettre à jour : {count}",
  "This gateway runs an older version of Soaig": "Cette gateway utilise une version plus ancienne de Soaig",
  "The control plane runs Soaig {version}. An older gateway refuses a configuration with newer features.":
    "Le control plane utilise Soaig {version}. Une gateway plus ancienne refuse une configuration avec des fonctions plus récentes.",
  "New version": "Nouvelle version",
  "Soaig {version} is available.": "Soaig {version} est disponible.",
  "Read the release notes": "Lire les notes de version",
  Started: "Démarrée",
  Workers: "Workers",
  "Load of the workers": "Charge des workers",
  "Over the last minute. A worker uses one CPU at most.":
    "Sur la dernière minute. Un worker utilise un processeur au maximum.",
  "Worker {id}": "Worker {id}",
  Saturated: "Saturée",
  Full: "Saturé",
  "Waiting time: {average} on average, {longest} at most":
    "Attente : {average} en moyenne, {longest} au maximum",
  "This gateway is saturated": "Cette gateway est saturée",
  "Requests wait for a worker, or 40% of the connections are taken. Add workers if CPUs are free, or a gateway.":
    "Des requêtes attendent un worker, ou 40 % des connexions sont prises. Ajoutez des workers si des processeurs sont libres, ou une gateway.",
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
  // Plugins with paths of their own
  "Where it answers": "Où il répond",
  "On its own paths": "Sur ses propres chemins",
  "Nothing else to create: Soaig adds the route, the services and the protection by key.":
    "Rien d’autre à créer : Soaig ajoute la route, les services et la protection par clé.",
  "On a service that you created": "Sur un service que vous avez créé",
  "For a server of your own, or for settings that differ from one consumer to another.":
    "Pour votre propre serveur, ou pour des réglages différents d’un consumer à l’autre.",
  "Created by this plugin": "Créé par ce plugin",
  "Created by plugins": "Créé par des plugins",
  "Soaig keeps these in step with the plugin, and removes them with it.":
    "Soaig suit les réglages du plugin, et retire tout avec lui.",
  "Its paths will get a 404 answer. The route and the services that it created go with it.":
    "Ses chemins recevront une réponse 404. La route et les services qu’il a créés disparaissent avec lui.",
  "A key is missing on the gateways": "Il manque une clé sur les gateways",
  "Write each key alone in its file, on every gateway. It is read within 10 seconds.":
    "Écrivez chaque clé, seule dans son fichier, sur toutes les gateways. Elle est lue en 10 secondes au plus.",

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
  "1 month": "1 mois",
  "3 months": "3 mois",
  "6 months": "6 mois",
  Custom: "Personnalisé",
  "Expiry date": "Date d’expiration",
  "Until {date}": "Jusqu’au {date}",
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
  "On everything": "Sur tout",
  "On a service": "Sur un service",
  "On a route": "Sur une route",
  "For a consumer": "Pour un consumer",
  "Path of a request": "Chemin d’une requête",
  "Called service": "Service appelé",
  "Any other": "Tous les autres",
  "This route or its service is off: its requests get a 503 answer.":
    "Cette route ou son service est désactivé : ses requêtes reçoivent une réponse 503.",
  "No plugin": "Aucun plugin",
  Response: "Réponse",
  "After the response": "Après la réponse",
  "{name}, replaced by {other}, which is more specific": "{name}, remplacé par {other}, plus précis",
  Tabs: "Onglets",
  Settings: "Réglages",
  "Add a plugin": "Ajouter un plugin",
  "From the first to the last to run. To change the order, drag a plugin or use its arrows.":
    "Du premier au dernier à s’exécuter. Pour changer l’ordre, glissez un plugin ou utilisez ses flèches.",
  "From the first to the last to run. The order is the same for every consumer: change it on the workspace, a service or a route.":
    "Du premier au dernier à s’exécuter. L’ordre est le même pour tous les consumers : changez-le sur le workspace, un service ou une route.",
  "Before the authentication: {names}": "Avant l’authentification : {names}",
  "They do not know the consumer there, and they also see the requests that are then refused.":
    "Ils n’y connaissent pas le consumer, et voient aussi les requêtes refusées ensuite.",
  "No plugin here yet, and none that applies from elsewhere.":
    "Pas encore de plugin ici, et aucun qui s’applique depuis ailleurs.",
  "Set on": "Réglé sur",
  Order: "Ordre",
  Here: "Ici",
  "Inherited: {place}": "Hérité : {place}",
  "Replaced by {name}": "Remplacé par {name}",
  "Move {name} up": "Monter {name}",
  "Move {name} down": "Descendre {name}",
  "Usual place": "Place habituelle",
  "Put {name} back in its usual place": "Remettre {name} à sa place habituelle",
  "{name} moved. The gateways apply it within seconds.":
    "{name} est déplacé. Les gateways l’appliquent d’ici quelques secondes.",

  // Configuration
  Configuration: "Configuration",
  "The whole workspace in one file, the same as with soaigctl. Keep it in Git, or edit it here.":
    "Tout le workspace dans un fichier, le même qu’avec soaigctl. Gardez-le dans Git, ou modifiez-le ici.",
  "Declarative file": "Fichier déclaratif",
  "An object that you remove from a section is deleted. A section that you remove whole is left alone.":
    "Un objet retiré d’une section est supprimé. Une section retirée en entier reste telle quelle.",
  "Checking…": "Vérification…",
  "No error found.": "Aucune erreur trouvée.",
  "Errors to fix: {count}": "Erreurs à corriger : {count}",
  Errors: "Erreurs",
  "Line {line}": "Ligne {line}",
  Compare: "Comparer",
  "Compare two workspaces": "Comparer deux workspaces",
  "What exists in only one of them, and the settings that differ. Nothing is changed.":
    "Ce qui n’existe que dans l’un des deux, et les réglages qui diffèrent. Rien n’est modifié.",
  "Compare {name} with": "Comparer {name} avec",
  "Choose a workspace": "Choisir un workspace",
  "One of these workspaces does not exist, or you may not read it.":
    "L’un de ces workspaces n’existe pas, ou vous n’avez pas le droit de le lire.",
  "No difference": "Aucune différence",
  "These two workspaces have the same configuration.": "Ces deux workspaces ont la même configuration.",
  "The type, the manager, the certificates that you added, the alerts and the status page are not compared.":
    "Le type, le responsable, les certificats ajoutés, les alertes et la page de statut ne sont pas comparés.",
  Present: "Présent",
  Missing: "Absent",
  "Review the changes": "Voir les changements",
  "Apply these changes": "Appliquer ces changements",
  "The workspace changed since your review. Here are the changes now.":
    "Le workspace a changé depuis votre relecture. Voici les changements à présent.",
  "Someone changed this object since you opened it. Reload the page, then edit it again.":
    "Quelqu’un a modifié cet objet depuis que vous l’avez ouvert. Rechargez la page, puis modifiez-le de nouveau.",
  "Undo my edits": "Annuler mes modifications",
  "This file changes nothing.": "Ce fichier ne change rien.",
  "The configuration is applied. The gateways run it within seconds.":
    "La configuration est appliquée. Les gateways l’utilisent d’ici quelques secondes.",
  Changes: "Changements",
  Creation: "Création",
  Change: "Modification",
  Deletion: "Suppression",

  // Workspaces
  "Each one has its own objects, to isolate teams or environments.":
    "Chacun a ses propres objets, pour isoler des équipes ou des environnements.",
  Type: "Type",
  Production: "Production",
  "Non-production": "Hors production",
  "Without a type": "Sans type",
  "Choose a type": "Choisir un type",
  "Type of this workspace": "Type de ce workspace",
  "Its APIs serve real users and real data.": "Ses API servent de vrais utilisateurs et de vraies données.",
  "For development and tests.": "Pour le développement et les tests.",
  "Nobody said it yet.": "Personne ne l’a encore dit.",
  "It is a label: it changes neither the traffic nor the rights.":
    "C’est une étiquette : elle ne change ni le trafic ni les droits.",
  "The type of {name} is saved.": "Le type de {name} est enregistré.",
  "New workspace": "Nouveau workspace",
  "Only an empty workspace can be deleted.": "Seul un workspace vide peut être supprimé.",
  Domains: "Domaines",
  "The domains of {name} are saved.": "Les domaines de {name} sont enregistrés.",
  "What this workspace serves": "Ce que sert ce workspace",
  "All the traffic": "Tout le trafic",
  "A route without host answers on every domain, except those of other workspaces.":
    "Une route sans hôte répond sur tous les domaines, sauf ceux des autres workspaces.",
  "Specific domains": "Domaines précis",
  "A route without host answers on all of these, and the other workspaces cannot use them.":
    "Une route sans hôte répond sur tous ceux-ci, et les autres workspaces ne peuvent pas les utiliser.",
  "One per line, such as example.com or *.example.com. Without any, the workspace cannot have a route.":
    "Un par ligne, comme example.com ou *.example.com. Sans aucun domaine, le workspace ne peut pas avoir de route.",
  "This workspace serves these domains: {hosts}. A route without host answers on all of them.":
    "Ce workspace sert ces domaines : {hosts}. Une route sans hôte répond sur tous.",
  "An administrator gave no domain to this workspace: it cannot have a route.":
    "Un administrateur n’a donné aucun domaine à ce workspace : il ne peut pas avoir de route.",

  Manager: "Responsable",
  "Manager:": "Responsable :",
  Nobody: "Personne",
  "Send an email to {name}": "Envoyer un e-mail à {name}",
  "Everyone who reads this workspace sees their name and their address. It gives them no right.":
    "Toutes les personnes qui lisent ce workspace voient son nom et son adresse. Cela ne lui donne aucun droit.",
  "This user has no email address: nobody can write to them from here.":
    "Cet utilisateur n’a pas d’adresse e-mail : personne ne peut lui écrire d’ici.",
  "The manager of {name} is saved.": "Le responsable de {name} est enregistré.",

  "Allowed plugins": "Plugins autorisés",
  "Only an administrator can change this.": "Seul un administrateur peut changer ce réglage.",
  "The plugins of {name} are saved.": "Les plugins de {name} sont enregistrés.",
  "What this workspace may use": "Ce que ce workspace peut utiliser",
  "All the plugins": "Tous les plugins",
  "Those of the next versions too.": "Ceux des prochaines versions aussi.",
  "Chosen plugins": "Plugins choisis",
  "The editors of the workspace cannot configure the others.":
    "Les éditeurs du workspace ne peuvent pas configurer les autres.",
  "In use": "Utilisé",
  "To remove a plugin in use, first delete it from the workspace.":
    "Pour retirer un plugin utilisé, supprimez-le d’abord du workspace.",
  "An administrator chose the plugins of this workspace.":
    "Un administrateur a choisi les plugins de ce workspace.",
  "An administrator allows no plugin in this workspace.":
    "Un administrateur n’autorise aucun plugin dans ce workspace.",

  // Account
  "My account": "Mon compte",
  "My account, {name}": "Mon compte, {name}",
  "You may read this workspace, not change it.": "Vous pouvez lire ce workspace, pas le modifier.",
  "You use the administrator token, which belongs to nobody.":
    "Vous utilisez le jeton d’administrateur, qui n’appartient à personne.",
  "Create a user for each person: the audit log then tells who changed what.":
    "Créez un utilisateur par personne : le journal d’audit dit alors qui a changé quoi.",
  Password: "Mot de passe",
  "Current password": "Mot de passe actuel",
  "New password": "Nouveau mot de passe",
  "{count} characters or more.": "{count} caractères ou plus.",
  "This page is not in HTTPS: others on the network can read your password.":
    "Cette page n’est pas en HTTPS : d’autres personnes du réseau peuvent lire votre mot de passe.",
  "This control plane only lets people sign in over HTTPS, or from its own machine on localhost.":
    "Ce control plane n’accepte les connexions qu’en HTTPS, ou depuis sa propre machine sur localhost.",
  "Change my password": "Changer mon mot de passe",
  "Your password is changed. Your other sessions are closed.":
    "Votre mot de passe est changé. Vos autres sessions sont fermées.",
  "Personal tokens": "Jetons personnels",
  "For soaigctl, your scripts and your agents.": "Pour soaigctl, vos scripts et vos agents.",
  Use: "Usage",
  "What this token opens": "Ce que ce jeton ouvre",
  "All your rights": "Tous vos droits",
  "For soaigctl and your scripts. They can do what you can do.":
    "Pour soaigctl et vos scripts. Ils peuvent faire ce que vous pouvez faire.",
  "Monitoring only": "Surveillance seulement",
  "For an AI agent that watches the gateways. It reads their state and changes nothing.":
    "Pour un agent IA qui surveille les gateways. Il lit leur état et ne change rien.",
  "Give it to your agent, with the address of the MCP server:":
    "Donnez-le à votre agent, avec l’adresse du serveur MCP :",
  "The server answers when the control plane runs with SOAIG_MCP=on, which is off by default.":
    "Le serveur répond quand le control plane tourne avec SOAIG_MCP=on. Il est éteint par défaut.",
  "Name of the token": "Nom du jeton",
  "Create a token": "Créer un jeton",
  "Copy this token now": "Copiez ce jeton maintenant",
  "What uses this token stops working.": "Ce qui utilise ce jeton cesse de fonctionner.",

  // Users
  Users: "Utilisateurs",
  "New user": "Nouvel utilisateur",
  Username: "Identifiant",
  "To sign in, and to sign the changes in the audit log. It never changes.":
    "Pour se connecter, et pour signer les changements dans le journal d’audit. Il ne change jamais.",
  "First name": "Prénom",
  "Last name": "Nom",
  "Full name": "Prénom et nom",
  Email: "E-mail",
  "Who signs in, and what they may do in each workspace.":
    "Qui se connecte, avec quels droits dans chaque workspace.",
  "No users yet": "Aucun utilisateur pour l’instant",
  "Create yours, and keep the administrator token for emergencies.":
    "Créez le vôtre, et gardez le jeton d’administrateur pour les urgences.",
  Rights: "Droits",
  "Last sign in": "Dernière connexion",
  Administrator: "Administrateur",
  "Does everything, in every workspace, and manages the users.":
    "Peut tout faire, dans tous les workspaces, et gère les utilisateurs.",
  Viewer: "Lecteur",
  Editor: "Éditeur",
  "A viewer reads, an editor also changes. Each workspace inherits the role in every workspace, the next ones too. A role chosen in one workspace replaces it there.":
    "Un lecteur lit, un éditeur modifie aussi. Chaque workspace hérite du rôle dans tous les workspaces, y compris les prochains. Un rôle choisi dans un workspace l’y remplace.",
  "On the platform": "Sur la plateforme",
  "In the workspaces": "Dans les workspaces",
  Member: "Membre",
  "Has a role in each workspace, chosen below.": "A un rôle dans chaque workspace, choisi ci-dessous.",
  "No access": "Aucun accès",
  "Inherited: {role}": "Hérité : {role}",
  Profile: "Profil",
  Role: "Rôle",
  "The identity provider manages this account.": "Le fournisseur d’identité gère ce compte.",
  "These rights are those of their groups in the identity provider, read again at each sign in, and the workspace that they created. To change them, change the rights of a group, in the page of the users.":
    "Ces droits sont ceux de ses groupes chez le fournisseur d’identité, relus à chaque connexion. Pour les changer, changez les droits d’un groupe, dans la page des utilisateurs.",
  "This is the only administrator. Choose another one before you remove this right or this account.":
    "C’est le seul administrateur. Choisissez-en un autre avant de retirer ce droit ou ce compte.",
  "Every workspace": "Tous les workspaces",
  "every workspace": "tous les workspaces",
  "{workspace}: {role}": "{workspace} : {role}",
  "No role: this user sees no workspace.": "Aucun rôle : cet utilisateur ne voit aucun workspace.",
  "{name} is created. Give them their password: they can change it.":
    "{name} est créé. Transmettez-lui son mot de passe : il pourra être changé.",
  "{name} is saved.": "{name} est enregistré.",
  "Their changes": "Ses changements",
  "Their sessions and their tokens stop working now.":
    "Ses sessions et ses jetons cessent de fonctionner tout de suite.",
  "New password, if they lost it": "Nouveau mot de passe, en cas d’oubli",

  // Marketplace
  Marketplace: "Marketplace",
  "The control plane checks the signature of a plugin, then gives it to the gateways, which load it without a restart.":
    "Le control plane vérifie la signature d’un plugin, puis le donne aux gateways, qui le chargent sans redémarrer.",
  "Only an administrator installs plugins.": "Seul un administrateur installe des plugins.",
  "Find other plugins in the marketplace": "Trouver d’autres plugins dans la marketplace",
  "SOAIG_MARKETPLACE is off: this control plane installs no plugin.":
    "SOAIG_MARKETPLACE vaut « off » : ce control plane n’installe aucun plugin.",
  "The control plane cannot read the marketplace. Its log says why.":
    "Le control plane ne peut pas lire la marketplace. Son journal dit pourquoi.",
  "The marketplace has no plugin with this name.": "La marketplace n’a aucun plugin de ce nom.",
  "The marketplace has no plugin yet": "La marketplace n’a pas encore de plugin",
  "The image of the gateways holds the essential ones.":
    "L’image des gateways contient les plugins essentiels.",
  "Plugins are missing": "Des plugins manquent",
  "Plugins are missing: {names}.": "Des plugins manquent : {names}.",
  "The gateways receive no change until they are installed.":
    "Les gateways ne reçoivent aucun changement tant qu’ils ne sont pas installés.",
  "Install them": "Les installer",
  "Ask an administrator to install them.": "Demandez à un administrateur de les installer.",
  "The configuration uses them, and the image of the gateways no longer has them. The gateways receive no change until all of them are installed.":
    "La configuration les utilise, et l’image des gateways ne les contient plus. Les gateways ne reçoivent aucun changement tant qu’ils ne sont pas tous installés.",
  "not in the marketplace, send it as a file": "absent de la marketplace, envoyez-le en fichier",
  "Installed: {names}.": "Installés : {names}.",
  "Install the plugin {name}": "Installer le plugin {name}",
  "Ask an administrator to install the plugin {name}.":
    "Demandez à un administrateur d’installer le plugin {name}.",
  "the signature of the package is not valid": "La signature du paquet n’est pas valide.",
  "This version is withdrawn: {reason}": "Cette version est retirée : {reason}",
  "This version works with Soaig {range}, and the control plane runs Soaig {version}.":
    "Cette version fonctionne avec Soaig {range}, et le control plane utilise Soaig {version}.",
  Installed: "Installés",
  Available: "Disponibles",
  Publisher: "Éditeur",
  "Third party": "Tiers",
  "Source code": "Code source",
  "Source code of {name}": "Code source de {name}",
  Update: "Mettre à jour",
  "Update {name}": "Mettre à jour {name}",
  "{version} available": "{version} disponible",
  "In the image of the gateways": "Dans l’image des gateways",
  "installed {time}": "installé {time}",
  Install: "Installer",
  Uninstall: "Désinstaller",
  "Install {name}": "Installer {name}",
  "Uninstall {name}": "Désinstaller {name}",
  "Uninstall {name}?": "Désinstaller {name} ?",
  "Change version": "Changer de version",
  Category: "Catégorie",
  "Change version of {name}": "Changer de version pour {name}",
  "This plugin comes from a third party. Soaig is not responsible for its code, which sees all the traffic of the gateway. Install it only if you trust its author.":
    "Ce plugin vient d’un tiers. Soaig n’est pas responsable de son code, qui voit tout le trafic de la gateway. Ne l’installez que si vous faites confiance à son auteur.",
  "Every gateway receives it. It does nothing until a workspace, a service or a route uses it.":
    "Toutes les gateways le reçoivent. Il ne fait rien tant qu’un workspace, un service ou une route ne l’utilise pas.",
  "What already uses this plugin runs the chosen version within seconds.":
    "Ce qui utilise déjà ce plugin passe à la version choisie en quelques secondes.",
  "{name} {version} is installed. The gateways load it within seconds.":
    "{name} {version} est installé. Les gateways le chargent en quelques secondes.",
  "Not certified": "Non certifié",
  "sent by {name}": "envoyé par {name}",
  "Send a plugin": "Envoyer un plugin",
  Send: "Envoyer",
  "Package of the plugin": "Paquet du plugin",
  "A .tar.gz archive, with one folder that has the name of the plugin.":
    "Une archive .tar.gz, avec un seul dossier qui porte le nom du plugin.",
  "This file holds {name} {version}.": "Ce fichier contient {name} {version}.",
  "It replaces the version {version}.": "Il remplace la version {version}.",
  "This file holds the plugin {found}, not {name}.": "Ce fichier contient le plugin {found}, pas {name}.",
  "This plugin is not certified.": "Ce plugin n’est pas certifié.",
  "Nobody checked nor signed its code, which sees all the traffic of the gateways. Only send code that you have read.":
    "Personne n’a vérifié ni signé son code, qui voit tout le trafic des gateways. N’envoyez que du code que vous avez relu.",
  "I have read this code, and I take responsibility for it":
    "J’ai relu ce code, et j’en prends la responsabilité",
  "{name} {version} is sent. The gateways that use it load it within seconds.":
    "{name} {version} est envoyé. Les gateways qui l’utilisent le chargent en quelques secondes.",
  "Who may use it": "Qui peut l’utiliser",
  "Some workspaces, to try it": "Des workspaces choisis, pour l’essayer",
  "The others do not see it.": "Les autres ne le voient pas.",
  "All the workspaces": "Tous les workspaces",
  "Their editors see it among their plugins, with the warning.":
    "Leurs éditeurs le voient parmi leurs plugins, avec l’avertissement.",
  "Workspaces of {name}": "Workspaces de {name}",
  "For all the workspaces": "Pour tous les workspaces",
  "For no workspace yet": "Pour aucun workspace encore",
  "Only for {names}": "Seulement pour {names}",
  "These gateways refuse the plugins that nobody certified: {names}":
    "Ces gateways refusent les plugins non certifiés : {names}",
  "They would keep their previous configuration as long as a route uses this plugin. To accept it, start them with this setting:":
    "Elles garderaient leur configuration précédente tant qu’une route utilise ce plugin. Pour l’accepter, démarrez-les avec ce réglage :",
  "These gateways accept it: {names}": "Ces gateways l’acceptent : {names}",
  "No gateway serves these workspaces yet.": "Aucune gateway ne sert encore ces workspaces.",
  "Another plugin already has this name. Give yours another one.":
    "Un autre plugin porte déjà ce nom. Donnez-en un autre au vôtre.",
  "a plugin that brings a program cannot be sent as a file":
    "Un plugin qui apporte un programme ne peut pas être envoyé comme fichier.",
  "The archive must hold one folder, with the name of the plugin.":
    "L’archive doit contenir un seul dossier, qui porte le nom du plugin.",
  "This file is not a .tar.gz archive, or it is larger than {size}.":
    "Ce fichier n’est pas une archive .tar.gz, ou il dépasse {size}.",
  "The folder of the plugin has no {file}.": "Le dossier du plugin n’a pas de {file}.",
  "In plugin.yaml, issues must be an address that starts with https://.":
    "Dans plugin.yaml, issues doit être une adresse qui commence par https://.",
  "The file logo.svg is larger than {size}.": "Le fichier logo.svg dépasse {size}.",
  "The file logo.svg is not an SVG image, or lacks its xmlns attribute.":
    "Le fichier logo.svg n’est pas une image SVG, ou il lui manque l’attribut xmlns.",
  "The folder holds {found}, and is named {folder}. Give it the name of the plugin.":
    "Le dossier contient {found} et s’appelle {folder}. Donnez-lui le nom du plugin.",
  "The versions of Soaig that it supports are missing: add the field soaig to plugin.yaml.":
    "Il manque les versions de Soaig qui conviennent : ajoutez le champ soaig à plugin.yaml.",
  "{name} is uninstalled.": "{name} est désinstallé.",
  "The gateways forget it. If their image holds this plugin, they use that version again.":
    "Les gateways l’oublient. Si leur image contient ce plugin, elles reprennent cette version.",

  // Audit log
  "Audit log": "Journal d’audit",
  "Who changed what, and when. Nobody can edit it.":
    "Qui a changé quoi, et quand. Personne ne peut le modifier.",
  "No change matches.": "Aucun changement ne correspond.",
  "Show older changes": "Voir les changements plus anciens",
  "All of them": "Tous",
  Kind: "Type",
  Author: "Auteur",
  "Apply the filter": "Filtrer",
  Date: "Date",
  Action: "Action",
  Object: "Objet",
  Details: "Détails",
  "Details of {name}": "Détails de {name}",
  "{author}, {date}": "{author}, {date}",
  Field: "Champ",
  Before: "Avant",
  After: "Après",
  Close: "Fermer",
  History: "Historique",

  // Identity provider
  "Sign in with {provider}": "Se connecter avec {provider}",
  or: "ou",
  "The identity provider refused, or did not answer. Try again.":
    "Le fournisseur d’identité a refusé, ou n’a pas répondu. Réessayez.",
  "None of your groups has a role in Soaig. Ask an administrator.":
    "Aucun de vos groupes n’a de rôle dans Soaig. Demandez à un administrateur.",
  "Another account already has your name. Ask an administrator.":
    "Un autre compte porte déjà votre nom. Demandez à un administrateur.",
  "The sign in took too long, or began in another tab. Try again.":
    "La connexion a pris trop de temps, ou a commencé dans un autre onglet. Réessayez.",
  "The code is wrong, was used, or has expired.": "Le code est faux, déjà utilisé ou expiré.",
  "The identity provider of your company manages this account and its rights.":
    "Le fournisseur d’identité de votre entreprise gère ce compte et ses droits.",
  external: "externe",
  "Groups of {provider}": "Groupes de {provider}",
  "New group": "Nouveau groupe",
  "Whoever signs in with {provider} gets the rights of their groups. They add up.":
    "Qui se connecte avec {provider} reçoit les droits de ses groupes. Ils s’additionnent.",
  "Rights are read at the sign in: a change closes the sessions of everyone who uses the provider.":
    "Les droits sont lus à la connexion : un changement ferme les sessions de tous ceux qui utilisent le fournisseur.",
  "This group has no rights.": "Ce groupe n’a aucun droit.",
  "This group already has rights.": "Ce groupe a déjà des droits.",
  "Its members lose the rights that it gives.": "Ses membres perdent les droits qu’il donne.",
  "Exactly as the provider sends it, slashes included.":
    "Exactement comme le fournisseur l’envoie, barres obliques comprises.",

  // Live requests
  Overview: "Vue d’ensemble",
  "Live requests": "Requêtes en direct",
  Play: "Lecture",
  Pause: "Pause",
  Reset: "Remettre à zéro",
  "Every service": "Tous les services",
  "Every route": "Toutes les routes",
  "Waiting for requests": "En attente de requêtes",
  "Each request appears here within three seconds of its answer.":
    "Chaque requête apparaît ici moins de trois secondes après sa réponse.",
  Paused: "En pause",
  "The requests that pass now will not be shown. Play starts again from that moment.":
    "Les requêtes qui passent maintenant ne seront pas affichées. La lecture reprend à partir du moment où vous la relancez.",
  "Requests not shown: {count}. With a lot of traffic, each gateway only sends some of them.":
    "Requêtes non affichées : {count}. Quand le trafic est important, chaque gateway n’en envoie qu’une partie.",
  Time: "Heure",
  Duration: "Durée",
  Gateway: "Gateway",
  "No route": "Aucune route",
  "The gateways never send the query, the headers nor the body of a request.":
    "Les gateways n’envoient jamais les paramètres, les en-têtes ni le corps d’une requête.",

  // Clusters
  Clusters: "Clusters",
  Cluster: "Cluster",
  "Every cluster": "Tous les clusters",
  "New cluster": "Nouveau cluster",
  "Gateways grouped by project. Each cluster only receives the configuration of its workspaces.":
    "Des gateways regroupées par projet. Chaque cluster ne reçoit que la configuration de ses workspaces.",
  "No cluster yet": "Aucun cluster pour l’instant",
  "A gateway that starts with SOAIG_CLUSTER makes its cluster appear here.":
    "Une gateway qui démarre avec SOAIG_CLUSTER fait apparaître son cluster ici.",
  "No workspace: it serves nothing": "Aucun workspace : il ne sert rien",
  "Its gateways": "Ses gateways",
  "Only a cluster whose gateways have stopped for an hour can be deleted.":
    "Seul un cluster dont les gateways sont arrêtées depuis une heure peut être supprimé.",
  "This cluster already exists.": "Ce cluster existe déjà.",
  "The value of SOAIG_CLUSTER on its gateways.": "La valeur de SOAIG_CLUSTER sur ses gateways.",
  "Kubernetes service accounts": "Comptes de service Kubernetes",
  "Written namespace:name. Their pods join the cluster without a certificate, in the Kubernetes of the control plane.":
    "Écrits namespace:nom. Leurs pods rejoignent le cluster sans certificat, dans le Kubernetes du control plane.",
  "The gateways of the cluster receive these ones, and nothing else.":
    "Les gateways du cluster reçoivent ceux-là, et rien d’autre.",

  // Services offered to AI agents
  "Expose as MCP": "Exposer en MCP",
  "{name} for AI agents": "{name} pour les agents IA",
  "Agents discover the operations of this API and call them over MCP, the Model Context Protocol. Keys, quotas and logs apply as for any request.":
    "Les agents découvrent les opérations de cette API et les appellent par MCP, le Model Context Protocol. Clés, quotas et journaux s’appliquent comme pour toute requête.",
  "Connect an agent": "Connecter un agent",
  "Tools and settings": "Outils et réglages",
  "Anyone who reaches the gateway can call these tools.":
    "Toute personne qui atteint la gateway peut appeler ces outils.",
  "Ask for a key": "Demander une clé",
  "No route leads to this service yet.": "Aucune route ne mène encore à ce service.",
  Addresses: "Adresses",
  "Replace {host} by the address of your gateway.": "Remplacez {host} par l’adresse de votre gateway.",
  "Configuration of the agent": "Configuration de l’agent",
  "The route {route} refuses POST requests. Agents need them: add POST to its methods.":
    "La route {route} refuse les requêtes POST. Les agents en ont besoin : ajoutez POST à ses méthodes.",
  "The route {route} keeps its path when it calls the service. The path of each tool comes after it.":
    "La route {route} garde son chemin quand elle appelle le service. Le chemin de chaque outil vient après.",
  "Update the tools": "Mettre à jour les outils",
  "Choose the tools": "Choisir les outils",
  "Give a newer OpenAPI document. The tools that you turned on or off stay so.":
    "Donnez un document OpenAPI plus récent. Les outils que vous avez activés ou désactivés le restent.",
  "Give the OpenAPI document of the API: each operation becomes a tool.":
    "Donnez le document OpenAPI de l’API : chaque opération devient un outil.",
  "OpenAPI file, in YAML or JSON": "Fichier OpenAPI, en YAML ou en JSON",
  "Or paste it here": "Ou collez-le ici",
  "Read the operations": "Lire les opérations",
  "Agents can use {name} within seconds.": "Les agents peuvent utiliser {name} dans quelques secondes.",
  "Expose the selected tools ({count})": "Exposer les outils choisis ({count})",
  "Operations that cannot be tools: {count}": "Opérations qui ne peuvent pas être des outils : {count}",
  "Only the operations that read are selected. The others can change data: choose them with care.":
    "Seules les opérations de lecture sont choisies. Les autres peuvent modifier des données : choisissez-les avec soin.",
  "Select everything": "Tout choisir",
  "Select nothing": "Ne rien choisir",
  Tool: "Outil",
  Operation: "Opération",
  Interface: "Interface",
  "Interface of {name}": "Interface de {name}",
  "Table or fields": "Tableau ou fiche",
  "With an interface, the chat applications that support MCP Apps show the answer as a table or as fields. The others show text.":
    "Avec une interface, les applications de chat compatibles avec MCP Apps affichent la réponse en tableau ou en fiche. Les autres affichent du texte.",

  // Infrastructure
  Infrastructure: "Infrastructure",
  "Control plane": "Control plane",
  "Clusters and gateways": "Clusters et gateways",
  "Workspaces and services": "Workspaces et services",
  "Active consumers": "Consumers actifs",
  "Without cluster": "Sans cluster",
  "No gateway connected": "Aucune gateway connectée",
  "No service": "Aucun service",
  "None for 5 minutes": "Aucun depuis 5 minutes",
  "No answer": "Pas de réponse",
  "No traffic": "Sans trafic",
  "Targets down: {down}/{total}": "Cibles en panne : {down}/{total}",
  "This map is summed up: choose a workspace to see all of it. The gateways without cluster serve every workspace.":
    "Ce schéma est résumé : choisissez un workspace pour tout voir. Les gateways sans cluster servent tous les workspaces.",
  "Gateways: {count}": "Gateways : {count}",
  "Services: {count}": "Services : {count}",
  "Consumers: {count}": "Consumers : {count}",
  "Problems: {count}/{total}": "Problèmes : {count}/{total}",
  "{count} more": "{count} de plus",
  "{name} used {services}, {ago}": "{name} a utilisé {services}, {ago}",
  "The gateways report the answers of the last two minutes and the health checks. A service shows the last 5xx status that they saw.":
    "Les gateways remontent les réponses des deux dernières minutes et les tests de santé. Un service montre le dernier statut 5xx qu’elles ont vu.",
  "A consumer appears for 5 minutes after an authenticated request: HTTP has no lasting connection.":
    "Un consumer apparaît pendant 5 minutes après une requête authentifiée : HTTP n’a pas de connexion durable.",

  // Security
  Security: "Sécurité",
  "Suspicious requests in 24 hours": "Requêtes suspectes en 24 heures",
  "Suspicious requests by hour": "Requêtes suspectes par heure",
  "Suspicious requests by country, in 24 hours": "Requêtes suspectes par pays, en 24 heures",
  "Banned addresses: {count}": "Adresses bannies : {count}",
  "Every country": "Tous les pays",
  "Alerts by workspace, in 24 hours": "Alertes par workspace, en 24 heures",
  "Workspace and route": "Workspace et route",
  Alerts: "Alertes",
  "Let through": "Laissées passer",
  Refused: "Refusées",
  Passed: "Laissée passer",
  Blocked: "Refusée",
  "Not inspected": "Non inspectées",
  "{count} let through": "{count} laissées passer",
  "{count} refused": "{count} refusées",
  now: "maintenant",
  Client: "Client",
  Request: "Requête",
  Result: "Résultat",
  Score: "Score",
  "Rules that match the most": "Règles les plus touchées",
  "Open the route": "Ouvrir la route",
  "Last field": "Dernier champ",
  "Last suspicious requests": "Dernières requêtes suspectes",
  "Unreadable body": "Corps illisible",
  "Body too large": "Corps trop gros",
  "Engine without answer": "Moteur sans réponse",
  "Ignore…": "Ignorer…",
  "Ignore the rule {id}": "Ignorer la règle {id}",
  "Ignore the rule {id}?": "Ignorer la règle {id} ?",
  "Now ignored": "Désormais ignorée",
  "Add the exception": "Ajouter l’exception",
  "The rule is only ignored in this field. A * stands for any text. Leave it empty to ignore the rule in the whole request.":
    "La règle n’est ignorée que dans ce champ. Un * remplace n’importe quel texte. Laissez vide pour ignorer la règle dans toute la requête.",
  "{name} will not look for this attack there any more, on every route that it protects. Only do it for requests that you know.":
    "{name} n’y cherchera plus cette attaque, sur toutes les routes qu’il protège. Ne le faites que pour des requêtes que vous connaissez.",
  "The rule {id} is ignored. The gateways apply it within seconds.":
    "La règle {id} est ignorée. Les gateways l’appliquent en quelques secondes.",
  "Identifier in the logs": "Identifiant dans les journaux",
  "The gateways never send the values of the fields.": "Les gateways n’envoient jamais la valeur des champs.",
  "The gateways keep these findings in memory for 24 hours, with the last 20 requests of each route. One that restarts forgets its own.":
    "Les gateways gardent ces résultats en mémoire pendant 24 heures, avec les 20 dernières requêtes de chaque route. Celle qui redémarre oublie les siens.",
  "Nothing suspicious in the last 24 hours": "Rien de suspect depuis 24 heures",
  "What the plugin waf finds appears here with the next report of the gateways.":
    "Ce que le plugin waf trouve apparaît ici avec le prochain rapport des gateways.",
  "No route looks for attacks": "Aucune route ne cherche les attaques",
  "The plugin waf finds them with the rules of OWASP. It only detects at first, and refuses nothing.":
    "Le plugin waf les trouve avec les règles de l’OWASP. Au départ, il détecte seulement et ne refuse rien.",
  "Turn on the plugin waf": "Activer le plugin waf",
  "Banned addresses": "Adresses bannies",
  "Banned address": "Adresse bannie",
  "No key during an attack": "Sans clé pendant une attaque",
  "Under attack…": "Mode sous attaque…",
  "Turn on the mode “under attack”?": "Activer le mode « sous attaque » ?",
  "The clients with a valid key pass as usual. The others are limited at once, on every route of the workspace {workspace}.":
    "Les clients avec une clé valide passent comme d’habitude. Les autres sont limités tout de suite, sur toutes les routes du workspace {workspace}.",
  "It stops by itself": "Arrêt automatique",
  "In {count} minutes": "Dans {count} minutes",
  "In 1 hour": "Dans 1 heure",
  "In {count} hours": "Dans {count} heures",
  "Clients without a key": "Clients sans clé",
  "Slow them down": "Les ralentir",
  "Refuse them all": "Les refuser tous",
  "Every request without a key gets a 503 answer.": "Chaque requête sans clé reçoit une réponse 503.",
  "{requests} requests in 10 seconds and {connections} at the same time for each address, and {total} in a second for all of them together, on each gateway.":
    "{requests} requêtes par 10 secondes et {connections} en même temps par adresse, et {total} par seconde pour toutes les adresses réunies, sur chaque gateway.",
  "Turn on": "Activer",
  "The mode “under attack” is on. The gateways apply it within seconds.":
    "Le mode « sous attaque » est actif. Les gateways l’appliquent en quelques secondes.",
  "The mode “under attack” is off. Everybody passes again within seconds.":
    "Le mode « sous attaque » est arrêté. Tout le monde passe à nouveau en quelques secondes.",
  "The mode “under attack” stops at {date}.": "Le mode « sous attaque » s’arrête à cette date : {date}.",
  "The mode “under attack” is on in {place}": "Mode « sous attaque » actif sur {place}",
  "It stops by itself: {date}.": "Arrêt automatique : {date}.",
  "It stays until somebody stops it.": "Il reste actif jusqu’à ce que quelqu’un l’arrête.",
  "Requests without a key refused in 24 hours: {count}.":
    "Requêtes sans clé refusées en 24 heures : {count}.",
  "One hour more": "Prolonger d’une heure",
  Stop: "Arrêter",
  "Requests refused in 24 hours because of a ban: {count}.":
    "Requêtes refusées en 24 heures à cause d’un bannissement : {count}.",
  Attacks: "Attaques",
  "AbuseIPDB score": "Score AbuseIPDB",
  "Banned until": "Jusqu’au",
  "Ban number {count}": "Bannissement n° {count}",
  "Lift the ban": "Lever",
  "Lift the ban of {address}": "Lever le bannissement de {address}",
  "The ban of {address} is lifted. The gateways apply it within seconds.":
    "Le bannissement de {address} est levé. Les gateways l’appliquent en quelques secondes.",
  "A ban appears here with the next report of its gateway. To never ban an address, add it to “never” in the plugin.":
    "Un bannissement apparaît ici avec le prochain rapport de sa gateway. Pour ne jamais bannir une adresse, ajoutez-la à « Jamais » dans le plugin.",
  "No address is banned": "Aucune adresse n’est bannie",
  "An address appears here once enough of its requests were refused.":
    "Une adresse apparaît ici quand assez de ses requêtes ont été refusées.",
  "No plugin bans the addresses that attack": "Aucun plugin ne bannit les adresses qui attaquent",
  "The plugin ban refuses for a while the addresses that attack, or pass their limits, again and again.":
    "Le plugin ban refuse pendant un temps les adresses qui attaquent, ou dépassent leurs limites, plusieurs fois.",
  "Turn on the plugin ban": "Activer le plugin ban",
  Reason: "Motif",
  "Attacks: {count}": "Attaques : {count}",
  "Requests over a limit: {count}": "Requêtes au-dessus d’une limite : {count}",
  "These plugins ban nobody": "Ces plugins ne bannissent personne",
  "They count what other plugins refuse. On the same routes, turn on waf in the mode “block”, or a limit by address if “refusals” has a number.":
    "Ils comptent ce que d’autres plugins refusent. Sur les mêmes routes, activez waf en mode « block », ou une limite par adresse si « refusals » a un nombre.",

  // Alerts
  "Email alerts": "Alertes par email",
  "One email when a problem starts, one when it ends, for every workspace and the control plane.":
    "Un email quand un problème commence, un autre quand il finit, pour tous les workspaces et le control plane.",
  "Each workspace also has its own addresses.": "Chaque workspace a aussi ses propres adresses.",
  "One email when a problem of this workspace starts, and one when it ends.":
    "Un email quand un problème de ce workspace commence, et un autre quand il finit.",
  "No email leaves for now.": "Aucun email ne part pour l’instant.",
  "Set SOAIG_SMTP_SERVER on the control plane, the server that sends the emails.":
    "Définissez SOAIG_SMTP_SERVER sur le control plane : c’est le serveur qui envoie les emails.",
  "Email addresses": "Adresses email",
  "One per line. A new address receives a first email. Without any, no email is sent.":
    "Une par ligne. Une nouvelle adresse reçoit un premier email. Sans adresse, aucun email n’est envoyé.",
  "What is worth an email": "Ce qui mérite un email",
  "Critical problems": "Les problèmes critiques",
  "A service fails, or a cluster has no gateway left.":
    "Un service est en panne, ou un cluster n’a plus de gateway.",
  "Warnings too": "Les avertissements aussi",
  "An attack, a gateway that stops or saturates, wrong passwords.":
    "Une attaque, une gateway qui s’arrête ou sature, des mots de passe faux.",
  "A token budget nearly used up, a gateway to upgrade, a new administrator.":
    "Un budget de tokens presque épuisé, une gateway à mettre à jour, un nouvel administrateur.",
  "The alerts are saved.": "Les alertes sont enregistrées.",

  // Status page
  "Status page": "Page de statut",
  "A public page with the state of the services that you choose, their availability and their outages over 30 days. It never shows addresses, traffic or attacks.":
    "Une page publique avec l’état des services que vous choisissez, leur disponibilité et leurs pannes sur 30 jours. Elle ne montre jamais d’adresses, de trafic ni d’attaques.",
  "The status page is published.": "La page de statut est publiée.",
  "The page does not answer for now.": "La page ne répond pas pour l’instant.",
  "Set SOAIG_MONITORING=on on the control plane, so that it looks for outages.":
    "Définissez SOAIG_MONITORING=on sur le control plane, pour qu’il cherche les pannes.",
  "Link to share": "Lien à partager",
  "Anybody who has this link reads the page, without signing in.":
    "Toute personne qui a ce lien lit la page, sans se connecter.",
  "Delete the page": "Supprimer la page",
  "the status page": "la page de statut",
  "Its link never works again. If you publish a page later, it gets another link.":
    "Son lien ne fonctionnera plus jamais. Une page publiée plus tard aura un autre lien.",
  "This workspace has no service yet.": "Ce workspace n’a pas encore de service.",
  "Title of the page": "Titre de la page",
  "The name that your users know.": "Le nom que vos utilisateurs connaissent.",
  "Time zone": "Fuseau horaire",
  Publish: "Publier",
  "Services to show": "Services à montrer",
  "Give each one a name that your users understand.":
    "Donnez à chacun un nom que vos utilisateurs comprennent.",
  "Public name of {name}": "Nom public de {name}",

  // Token budgets
  "Token budgets": "Budgets de tokens",
  "Set a budget": "Définir un budget",
  "Budgets used up": "Budgets épuisés",
  "Nearly used up": "Presque épuisés",
  "Consumers with a budget in use": "Consumers avec un budget entamé",
  "Search a consumer": "Chercher un consumer",
  "Used up": "Épuisé",
  Nearly: "Bientôt épuisé",
  Period: "Période",
  Today: "Aujourd’hui",
  "This month": "Ce mois",
  Consumption: "Consommation",
  "{used} of {limit}": "{used} sur {limit}",
  "Consumption of {name}, {period}": "Consommation de {name}, {period}",
  Remaining: "Restant",
  "Back to zero": "Remise à zéro",
  Budget: "Budget",
  "No consumer matches this search.": "Aucun consumer ne correspond à cette recherche.",
  "A consumer appears after its first call of the day or of the month, with the next report of its gateway.":
    "Un consumer apparaît après son premier appel du jour ou du mois, avec le prochain rapport de sa gateway.",
  "Some of these budgets are counted by each gateway alone: a consumer can use more than its limit. Turn on “shared” in the plugin to count together.":
    "Certains de ces budgets sont comptés par chaque gateway de son côté : un consumer peut dépasser sa limite. Activez « shared » dans le plugin pour compter ensemble.",
  "No token used yet": "Aucun token consommé pour l’instant",
  "No token budget on the models": "Aucun budget de tokens sur les modèles",
  "The plugin token-budget gives each consumer an amount of tokens by day or by month, and refuses its calls once it is used up.":
    "Le plugin token-budget donne à chaque consumer un montant de tokens par jour ou par mois, et refuse ses appels une fois le montant épuisé.",

  // Costs
  Costs: "Coûts",
  Month: "Mois",
  "Export as CSV": "Exporter en CSV",
  "Group by": "Regrouper par",
  "Without consumer": "Sans consumer",
  Calls: "Appels",
  "Part of the cost": "Part du coût",
  Cost: "Coût",
  "Detail of {name}": "Détail de {name}",
  "Since the start of the month": "Depuis le début du mois",
  "Whole month": "Mois complet",
  "End of the month, at this pace": "Fin de mois, au même rythme",
  "Month before": "Mois précédent",
  "Calls counted": "Appels comptés",
  "A call counts when the service received it and did not fail with a 5xx error. Months are in UTC. A call appears here with the next report of its gateway.":
    "Un appel compte quand le service l’a reçu et n’a pas répondu par une erreur 5xx. Les mois sont en UTC. Un appel apparaît ici avec le prochain rapport de sa gateway.",
  "No cost this month": "Aucun coût ce mois-ci",
  "No call has a price yet": "Aucun appel n’a encore de prix",
  "The plugin pricing gives a price to the calls and to the tokens of the models. The costs appear with the first call.":
    "Le plugin pricing donne un prix aux appels et aux tokens des modèles. Les coûts apparaissent dès le premier appel.",
  "Set a price": "Définir un prix",
  Model: "Modèle",
  "Other models": "Autres modèles",
  "Input tokens": "Tokens en entrée",
  "Input tokens from the cache": "Tokens en entrée lus dans le cache",
  "Input tokens written to the cache": "Tokens en entrée écrits dans le cache",
  "Output tokens": "Tokens en sortie",
  Counted: "Compté",
  Quantity: "Quantité",
  "{price} per million": "{price} le million",
  "Budgets of the month": "Budgets du mois",
  "Calls covered": "Appels concernés",
  Spent: "Dépensé",
  "Once it is spent": "Une fois dépensé",
  "The calls are refused": "Les appels sont refusés",
  "An alert only": "Une alerte seulement",
  "Calls refused": "Appels refusés",
  "Nearly spent": "Bientôt dépensé",
  "Service {name}": "Service {name}",
  "Route {name}": "Route {name}",
  "Consumer {name}": "Consumer {name}",
  "The whole workspace": "Tout le workspace",
  "Part of the budget {name} that is spent": "Part dépensée du budget {name}",
  "The budgets start again on {date}. To let the calls pass before, raise the budget.":
    "Les budgets repartent de zéro le {date}. Pour laisser passer les appels avant, augmentez le budget.",

  "Workspaces served: {names}": "Workspaces servis : {names}",
  "Serves every workspace": "Sert tous les workspaces",

  "Unknown country": "Pays inconnu",

  Certificates: "Certificats",
  "The gateways serve the domains of this workspace in HTTPS with these certificates. They need SOAIG_HTTPS=on, or a default certificate.":
    "Les gateways servent les domaines de ce workspace en HTTPS avec ces certificats. Il leur faut SOAIG_HTTPS=on, ou un certificat par défaut.",
  "The control plane has no key to protect the private ones.":
    "Le control plane n’a pas de clé pour protéger les clés privées.",
  "Run soaigctl certs again, with the same options: it creates encryption.key.":
    "Relancez soaigctl certs avec les mêmes options : il crée encryption.key.",
  "The control plane has no encryption.key to protect a private key. Run soaigctl certs again, and restart it.":
    "Le control plane n’a pas de fichier encryption.key pour protéger une clé privée. Relancez soaigctl certs, puis redémarrez-le.",
  "A private key must not travel in clear. Use HTTPS, or localhost.":
    "Une clé privée ne doit pas circuler en clair. Utilisez HTTPS, ou localhost.",
  "HTTPS needs a domain.": "Le HTTPS a besoin d’un domaine.",
  "Give some to this workspace": "Donnez-en à ce workspace",
  "Your certificates": "Vos certificats",
  "Automatic certificates": "Certificats automatiques",
  "None yet.": "Aucun pour l’instant.",
  "Add a certificate": "Ajouter un certificat",
  "The certificate {name} is saved. The gateways use it within 10 seconds.":
    "Le certificat {name} est enregistré. Les gateways l’utilisent dans les 10 secondes.",
  "The gateways use another certificate for its domains, or the default one.":
    "Les gateways utilisent un autre certificat pour ses domaines, ou celui par défaut.",
  Expired: "Expiré",
  "Expires soon": "Expire bientôt",
  "Used for": "Utilisé pour",
  "No domain": "Aucun domaine",
  "What it is for": "À quoi il sert",
  "The domains of this workspace": "Les domaines de ce workspace",
  "The gateways show it to the clients that call these domains.":
    "Les gateways le présentent aux clients qui appellent ces domaines.",
  "The services that check their clients": "Les services qui vérifient leurs clients",
  "The gateways show it to the services that name it, for mutual TLS.":
    "Les gateways le présentent aux services qui le nomment, pour le TLS mutuel (mTLS).",
  "A certificate that a service still names cannot be deleted.":
    "Un certificat qu’un service nomme encore ne peut pas être supprimé.",
  "A service of the workspace shows this certificate. Change the service first.":
    "Un service du workspace utilise ce certificat. Modifiez d’abord le service.",
  "Certificates of the clients": "Certificats des clients",
  "Who may call the domains": "Qui peut appeler les domaines",
  "Every client": "Tous les clients",
  "The plugins still decide, with a key for instance.":
    "Les plugins décident toujours, avec une clé par exemple.",
  "Only the clients that have a certificate": "Seulement les clients qui ont un certificat",
  "Mutual TLS: the gateways refuse the others, and the calls without HTTPS. The clients must reach the gateways directly: a load balancer that ends TLS hides their certificate. Update every gateway to 0.11.0 first.":
    "TLS mutuel (mTLS) : les gateways refusent les autres, et les appels sans HTTPS. Les clients doivent joindre directement les gateways : un répartiteur qui termine le TLS cache leur certificat. Mettez d’abord toutes les gateways à jour en 0.11.0.",
  "Authorities of the clients": "Autorités des clients",
  "Authorities file": "Fichier des autorités",
  "Who signs their certificates, in PEM, up to the root.":
    "Qui signe leurs certificats, en PEM, jusqu’à la racine.",
  "Revoked certificates": "Certificats révoqués",
  "Revocation file": "Fichier de révocation",
  "Optional: the revocation lists (CRL) of these authorities, in PEM. The gateways refuse these certificates at once. Send the new list each time an authority revokes one. Update every gateway to 0.12.0 first.":
    "Facultatif : les listes de révocation (CRL) de ces autorités, en PEM. Les gateways refusent aussitôt ces certificats. Envoyez la nouvelle liste chaque fois qu’une autorité en révoque un. Mettez d’abord toutes les gateways à jour en 0.12.0.",
  "Signed by": "Signé par",
  "Private key lost, replace it": "Clé privée perdue, à remplacer",
  Replace: "Remplacer",
  "Replace {name}": "Remplacer {name}",
  "This page is not in HTTPS.": "Cette page n’est pas en HTTPS.",
  "The control plane refuses a private key that crosses the network in clear.":
    "Le control plane refuse une clé privée qui traverse le réseau en clair.",
  Certificate: "Certificat",
  "Certificate file": "Fichier du certificat",
  "In PEM, followed by the ones of its authority.": "En PEM, suivi de ceux de son autorité.",
  "Private key": "Clé privée",
  "Private key file": "Fichier de la clé privée",
  "In PEM, without a password. It is encrypted, and never shown again.":
    "En PEM, sans mot de passe. Elle est chiffrée, et plus jamais affichée.",
  "Certificates signed by Soaig": "Certificats signés par Soaig",
  "Soaig can sign the certificates of the clients of this workspace, so that you need no authority of your own. It keeps the key of its authority encrypted, and never the ones of the clients.":
    "Soaig peut signer les certificats des clients de ce workspace, sans que vous ayez à gérer une autorité. Il garde la clé de son autorité chiffrée, et jamais celles des clients.",
  "Create the authority": "Créer l’autorité",
  "Nothing changes for the clients until you ask for the certificates.":
    "Rien ne change pour les clients tant que vous ne demandez pas les certificats.",
  "The certificate of {name} is not accepted any more.": "Le certificat de {name} n’est plus accepté.",
  "Create a certificate for a client": "Créer un certificat pour un client",
  "Revoke the certificate of {name}?": "Révoquer le certificat de {name} ?",
  "It has expired: the gateways refuse it already.": "Il a expiré : les gateways le refusent déjà.",
  "The gateways refuse it within 10 seconds, for good. Update every gateway to 0.12.0 first: an older one would keep its former configuration.":
    "Les gateways le refusent dans les 10 secondes, définitivement. Mettez d’abord toutes les gateways à jour en 0.12.0 : une plus ancienne garderait sa configuration précédente.",
  "The gateways do not ask for these certificates yet.":
    "Les gateways ne demandent pas encore ces certificats.",
  "They will accept them next to the ones of your authorities.":
    "Elles les accepteront à côté de ceux de vos autorités.",
  "They will refuse the clients without one, and the calls without HTTPS. Give a certificate to each client first.":
    "Elles refuseront les clients qui n’en ont pas, et les appels sans HTTPS. Donnez d’abord un certificat à chaque client.",
  "Accept these certificates": "Accepter ces certificats",
  "Ask for a certificate": "Demander un certificat",
  "The authority of this workspace expires on": "L’autorité de ce workspace expire le",
  "Replace the authority": "Remplacer l’autorité",
  "Delete the authority": "Supprimer l’autorité",
  "Replace the authority?": "Remplacer l’autorité ?",
  "Delete the authority?": "Supprimer l’autorité ?",
  "The gateways refuse every certificate that it signed. Each client needs a new one. Do this if someone may have the key of the authority.":
    "Les gateways refusent tous les certificats qu’elle a signés. Chaque client en a besoin d’un nouveau. Faites-le si quelqu’un a pu obtenir la clé de l’autorité.",
  "The list of its certificates goes with it, the revoked ones included.":
    "La liste de ses certificats part avec elle, y compris ceux qui sont révoqués.",
  "Serial number": "Numéro de série",
  "Created by": "Créé par",
  "Revoked on {date}": "Révoqué le {date}",
  "Who will use it. To renew a certificate, create another one with the same name.":
    "Qui l’utilisera. Pour renouveler un certificat, créez-en un autre avec le même nom.",
  "Valid for, in days": "Durée de validité, en jours",
  "One year at most. A problem opens 14 days before the end.":
    "Un an au plus. Un problème s’ouvre 14 jours avant la fin.",
  "Created here": "Créée ici",
  "You see it once, and give it to the client by a safe way.":
    "Vous la voyez une seule fois, et la donnez au client par un moyen sûr.",
  "Created by the client": "Créée par le client",
  "Safer: the client keeps its key, and sends you a certificate request (CSR).":
    "Plus sûr : le client garde sa clé, et vous envoie une demande de certificat (CSR).",
  "Certificate request": "Demande de certificat",
  "Request file": "Fichier de la demande",
  "In PEM. Only its public key counts: the name is the one above.":
    "En PEM. Seule sa clé publique compte : le nom est celui ci-dessus.",
  "This file holds the certificate and its private key. Soaig does not keep the key: nobody will be able to read it again.":
    "Ce fichier contient le certificat et sa clé privée. Soaig ne garde pas la clé : personne ne pourra la relire.",
  "This file holds the certificate. The client uses it with its own private key.":
    "Ce fichier contient le certificat. Le client l’utilise avec sa propre clé privée.",
  "Download {name}": "Télécharger {name}",
  "To try it:": "Pour l’essayer :",
  "I have saved it": "Je l’ai gardé",
  "must be a certificate request (CSR) in PEM, signed by its own key":
    "Il faut une demande de certificat (CSR) en PEM, signée par sa propre clé.",
  "must have an ECDSA or Ed25519 key, or an RSA key of 2048 to 8192 bits":
    "Il faut une clé ECDSA ou Ed25519, ou une clé RSA de 2048 à 8192 bits.",
  "holds an authority of Soaig that was replaced or deleted: read the current one again":
    "Il contient une autorité de Soaig qui a été remplacée ou supprimée : relisez l’autorité actuelle.",
  "In the workspace {workspace}, holds an authority of Soaig that was replaced or deleted: read the current one again":
    "Dans le workspace {workspace}, il contient une autorité de Soaig qui a été remplacée ou supprimée : relisez l’autorité actuelle.",
  "must be between 1 and 365": "Il faut un nombre entre 1 et 365.",
  "A workspace asks its clients for a certificate of this authority. Remove it from client_authorities first.":
    "Un workspace demande à ses clients un certificat de cette autorité. Retirez-la d’abord de client_authorities.",
  "The encryption.key of the control plane does not open the key of this authority. Give the file back, or replace the authority.":
    "Le fichier encryption.key du control plane n’ouvre pas la clé de cette autorité. Remettez le bon fichier, ou remplacez l’autorité.",
  "Certificates of the servers": "Certificats des serveurs",
  "The gateways can call your servers in HTTPS without a public certificate: Soaig signs the ones of the services of this workspace, and each server can renew its own alone.":
    "Les gateways peuvent appeler vos serveurs en HTTPS sans certificat public : Soaig signe ceux des services de ce workspace, et chaque serveur peut renouveler le sien tout seul.",
  "Create the authority of the servers": "Créer l’autorité des serveurs",
  "Nothing changes for the services until they accept its certificates.":
    "Rien ne change pour les services tant qu’ils n’acceptent pas ses certificats.",
  "Former authority": "Ancienne autorité",
  "Create a service first": "Créez d’abord un service",
  "Renew automatically": "Renouveler automatiquement",
  "Automatic renewal": "Renouvellement automatique",
  "Stop the renewal of {name}": "Arrêter le renouvellement de {name}",
  "Stop the renewal of {name}?": "Arrêter le renouvellement de {name} ?",
  "The server cannot ask for a certificate any more. The one that it has stays good until it expires, or until you revoke it.":
    "Le serveur ne peut plus demander de certificat. Celui qu’il a reste valable jusqu’à son expiration, ou jusqu’à ce que vous le révoquiez.",
  "Create a certificate for a server": "Créer un certificat pour un serveur",
  "These services do not accept the certificates of this authority yet.":
    "Ces services n’acceptent pas encore les certificats de cette autorité.",
  "Once the server has its certificate, choose the protocol https in the service, and turn on “Workspace authority”.":
    "Une fois que le serveur a son certificat, choisissez le protocole https dans le service, et activez « Autorité du workspace ».",
  "Replace the authority of the servers": "Remplacer l’autorité des serveurs",
  "The gateways accept both authorities until you refuse the former one. Meanwhile, give a new certificate to each server.":
    "Les gateways acceptent les deux autorités jusqu’à ce que vous refusiez l’ancienne. D’ici là, donnez un nouveau certificat à chaque serveur.",
  "Refuse the former authority": "Refuser l’ancienne autorité",
  "Refuse the former authority?": "Refuser l’ancienne autorité ?",
  Refuse: "Refuser",
  "The gateways do not call a server any more if its certificate still comes from the former authority.":
    "Les gateways n’appellent plus un serveur dont le certificat vient encore de l’ancienne autorité.",
  "Delete the authority of the servers": "Supprimer l’autorité des serveurs",
  "The gateways refuse it within 10 seconds, for good: the service fails until its server has another one. Update every gateway to 0.13.0 first.":
    "Les gateways le refusent dans les 10 secondes, définitivement : le service échoue tant que son serveur n’en a pas un autre. Mettez d’abord toutes les gateways à jour en 0.13.0.",
  "The certificate is for its host: {host}": "Le certificat est pour son hôte : {host}",
  "You see it once, and put it on the server by a safe way.":
    "Vous la voyez une seule fois, et la mettez sur le serveur par un moyen sûr.",
  "Created on the server": "Créée sur le serveur",
  "Safer: the key stays on the server, and you give its certificate request (CSR).":
    "Plus sûr : la clé reste sur le serveur, et vous donnez sa demande de certificat (CSR).",
  "This file holds the certificate. The server uses it with its own private key.":
    "Ce fichier contient le certificat. Le serveur l’utilise avec sa propre clé privée.",
  "Put it on the server, readable by it alone, then:":
    "Mettez-le sur le serveur, lisible par lui seul, puis :",
  "The server asks the control plane for its certificate, then for the next ones, with the protocol ACME. Its private key never leaves it.":
    "Le serveur demande son certificat au control plane, puis les suivants, avec le protocole ACME. Sa clé privée ne le quitte jamais.",
  "Create the access": "Créer l’accès",
  "ACME directory": "Annuaire ACME",
  "Key identifier (EAB)": "Identifiant de la clé (EAB)",
  "Secret (EAB)": "Secret (EAB)",
  "Give these to the ACME client of the server. The secret is not shown again.":
    "Donnez ceci au client ACME du serveur. Le secret ne sera plus affiché.",
  "Write the HTTPS address of the control plane, with its port, in place of CONTROL_PLANE.":
    "Écrivez l’adresse HTTPS du control plane, avec son port, à la place de CONTROL_PLANE.",
  "The server must reach the control plane in HTTPS, at this address or at another of its names. ca.crt is who signs the certificate of the control plane: leave it out for a public authority.":
    "Le serveur doit joindre le control plane en HTTPS, à cette adresse ou à un autre de ses noms. ca.crt est l’autorité qui signe le certificat du control plane : retirez-le si elle est publique.",
  "A service trusts this authority. Turn its workspace_authority off first.":
    "Un service fait confiance à cette autorité. Désactivez d’abord son champ workspace_authority.",
  "The gateways still accept the authority before this one. Remove it first, once every server has a new certificate.":
    "Les gateways acceptent encore l’autorité d’avant. Retirez-la d’abord, une fois que chaque serveur a un nouveau certificat.",
  "the workspace has no authority for its servers": "Le workspace n’a pas d’autorité pour ses serveurs.",
  "The certificates of {name} are saved.": "Les certificats de {name} sont enregistrés.",
  "Obtain and renew them automatically": "Les obtenir et les renouveler automatiquement",
  "For each domain without a certificate above, except those with a wildcard. The port 80 of each one must lead to the gateways. You accept the terms of {authority}, which publishes the names of these domains.":
    "Pour chaque domaine sans certificat ci-dessus, sauf ceux avec un joker. Le port 80 de chacun doit mener aux gateways. Vous acceptez les conditions de {authority}, qui publie le nom de ces domaines.",
  Domain: "Domaine",
  "The first ones come in a minute or two.": "Les premiers arrivent en une minute ou deux.",
  Refresh: "Actualiser",
  "Not obtained": "Pas obtenu",
  "Next attempt: {date}.": "Prochain essai : {date}.",
  Obtained: "Obtenu",
  Requested: "Demandé",
  "The DNS does not know {host}.": "Le DNS ne connaît pas {host}.",
  "{host} does not lead to a gateway that serves this workspace in HTTPS, on the port 80. It answered {status}.":
    "{host} ne mène pas à une gateway qui sert ce workspace en HTTPS, sur le port 80. La réponse a été {status}.",
  "The authority refused: {reason}": "L’autorité a refusé : {reason}",
  "must be a certificate in PEM, followed by the ones of its authority":
    "Il faut un certificat en PEM, suivi de ceux de son autorité.",
  "names no host: an old certificate, or one that is not for a site":
    "Il ne nomme aucun domaine : c’est un ancien certificat, ou il n’est pas fait pour un site.",
  "has expired": "Il a expiré.",
  "is not for a client: ask its authority for one with the usage clientAuth":
    "Il n’est pas fait pour un client : demandez-en un à son autorité avec l’usage clientAuth.",
  "must be the certificates of authorities, in PEM": "Il faut les certificats d’autorités, en PEM.",
  "must go up to the root: {name} is missing": "Il faut aller jusqu’à la racine : {name} manque.",
  "needs a workspace with a list of hosts": "Le workspace doit d’abord avoir des domaines.",
  "needs the protocol https": "Il faut le protocole https.",
  "needs the protocol https or grpcs": "Il faut le protocole https ou grpcs.",
  "must be a private key in PEM, without a password": "Il faut une clé privée en PEM, sans mot de passe.",
  "is not the one of this certificate": "Ce n’est pas celle de ce certificat.",
  "names no host of the workspace": "Il ne nomme aucun domaine du workspace.",

  // Settings of the control plane and of the gateways
  "System settings": "Paramètres",
  "The active settings of the control plane and of the gateways. They only change where each one is started. The secrets are never shown.":
    "Les paramètres actifs du control plane et des gateways. Ils ne se changent que là où chacun est démarré. Les secrets ne sont jamais affichés.",
  "Settings of": "Paramètres de",
  Setting: "Paramètre",
  "Active value": "Valeur active",
  Default: "Par défaut",
  "Set, hidden": "Défini, masqué",
  "Not set": "Non défini",
  "Only what differs from the default values": "Seulement ce qui diffère des valeurs par défaut",
  "No gateway has the name {name}.": "Aucune gateway ne porte le nom {name}.",
  "This gateway runs an older version, which does not tell its settings.":
    "Cette gateway a une version plus ancienne, qui ne donne pas ses paramètres.",
  "Copy as JSON": "Copier en JSON",
};
