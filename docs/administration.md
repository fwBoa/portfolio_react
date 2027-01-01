# Espace d'administration — `/abyss`

Documentation de l'espace où se gèrent les projets, les notes et le CV. Il vit
sur `/abyss`, il est protégé par un mot de passe, et il n'est pas indexé.

## Ce que fait cet espace

Il permet d'ajouter, d'ordonner et de retirer les projets du classeur, et
d'écrire, modifier et publier les notes du blog. Tout est stocké dans la base
Neon (tables `projects`, `project_images`, `posts` et `site_files`) mais **figé en HTML au moment du build** :
c'est ce qui les rend lisibles par les robots qui n'exécutent pas le JavaScript
(GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot).

Conséquence directe, et c'est le point à retenir :

> **Publier ne suffit pas. Il faut relancer un build.**

Le bouton « Publier » s'en charge : il écrit en base, puis appelle un *Deploy
Hook* Vercel qui redéclenche la construction du site. Comptez une à deux
minutes avant que la note apparaisse en ligne.

## Les projets

- **L'ordre fait tout** : les trois premiers projets sont aussi sur l'accueil.
  Un projet ajouté arrive en tête. Le classeur en tient huit.
- **Enregistrer ne change pas le site.** Le bouton « Mettre en ligne » le
  reconstruit avec tout ce qui a été enregistré, en une seule fois.
- **Ce qui est en ligne est su, pas supposé.** Le build écrit
  `/etat.json` (l'empreinte de chaque projet affiché, de chaque note publiée et
  du CV) et l'administration le compare à la base. Elle voit donc aussi les
  changements partis avec un déploiement de code.
- **Les images sont dans la base** (`bytea`), réduites à 2 400 px et converties en
  WebP par le navigateur — en JPEG sous Safari. Le build en tire toutes les
  tailles, en WebP, plus une image de partage par page. Il les écrit dans
  `/projets/img/`, sous un nom qui change avec elles.
- **L'ancre** (`/projets#lys`) suit le nom d'un brouillon, puis se fige dès que
  le projet est sur le site.
- **« Voir plus », sous la fiche, ouvre le projet en plein écran** : son nom, sa phrase
  courte, sa description et ses liens, sur la couleur de son onglet. Une image
  sombre peut occuper tout l'écran. « Voir le plein écran » en montre le résultat.
- **La page d'un projet** (`/projets/lys`) est une suite de parties : un titre,
  des images à déposer, et au besoin un court texte. Le nombre d'images fixe leur
  disposition. Sans partie, le projet n'a pas de page et sa fiche mène droit à son
  lien. L'aperçu est dessiné par le même code que le site.
- **Chaque texte a son anglais à côté** (`line_en`, `what_en`, `date_label_en`, et
  `title_en`, `text_en`, `caption_en`, `alt_en` dans la page). Un champ anglais
  vide laisse le français s'afficher sur `/en`. Les notes n'existent qu'en
  français.
- **Une image déposée part tout de suite** (table `project_images`), avant
  l'enregistrement : une fonction Vercel ne reçoit pas plus de 4,5 Mo à la fois.
  Celles que plus aucune page ne montre sont effacées après un jour.
- **Un dépôt privé** est signalé à côté du lien du code, sans bloquer : GitHub
  répond la même chose pour un dépôt privé et pour un dépôt inexistant.

L'image de partage de `/projets` (`public/og-projets.jpg`) montre le classeur
fermé, sans aucun projet : elle n'a pas à suivre son contenu.

## Les notes

« Publier », dans l'éditeur, reconstruit le site tout de suite. Ensuite, modifier
ou supprimer une note publiée se met en ligne avec le bouton commun, comme un
projet : la liste signale les notes dont la version enregistrée n'est pas celle
du site.

## Le CV

Le site le sert toujours à la même adresse, `/cv.pdf`. Sans CV en base, c'est
celui du dépôt (`public/cv.pdf`) ; un CV déposé dans l'administration le remplace
à la mise en ligne suivante. 3 Mo au maximum : une fonction Vercel ne reçoit pas
plus de 4,5 Mo, et l'envoi ajoute un tiers.

## Variables d'environnement

Quatre variables, à définir sur Vercel (Production) et, pour travailler en
local, dans `.env.local` (fichier ignoré par git).

| Variable | Rôle | Comment l'obtenir |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | Hash du mot de passe administrateur. Le mot de passe lui-même n'est stocké nulle part. | `npm run admin:password` |
| `ADMIN_SESSION_SECRET` | Clé de signature des sessions (32 octets minimum, base64). | `openssl rand -base64 32` |
| `DEPLOY_HOOK_URL` | URL appelée pour reconstruire le site après une publication. | `vercel deploy-hooks create <nom>` |
| `DATABASE_URL` | Connexion Postgres (fournie par l'intégration Neon). | Déjà configurée |

### Les définir

```bash
# Secret de session
openssl rand -base64 32 > /tmp/secret.txt
vercel env add ADMIN_SESSION_SECRET production < /tmp/secret.txt

# Mot de passe : génère le hash (saisie masquée, jamais dans l'historique)
npm run admin:password
# puis, avec la ligne ADMIN_PASSWORD_HASH affichée :
vercel env add ADMIN_PASSWORD_HASH production < /tmp/hash.txt

# Deploy Hook
vercel deploy-hooks create abyss-publish
vercel env add DEPLOY_HOOK_URL production < /tmp/hook.txt

# Nettoyage : ne pas laisser traîner les valeurs sur le disque
rm -f /tmp/secret.txt /tmp/hash.txt /tmp/hook.txt
```

Passer la valeur par un fichier plutôt qu'en argument évite qu'elle
n'apparaisse dans l'historique du shell et dans la liste des processus.

**Après tout changement de variable, redéployer.** Vercel ne réinjecte pas les
variables dans un déploiement existant.

## Travailler en local

`vite dev` ne connaît pas le dossier `api/` : Vercel y voit des fonctions, pas
Vite. Un petit serveur reproduit donc le contrat de Vercel pour que
l'administration soit testable sans déployer.

```bash
npm run admin:serve        # http://localhost:4300/abyss
```

Il faut d'abord un build (`npm run build`) : le serveur sert `dist/`.

Le serveur indique au démarrage quelles variables sont présentes, et prévient
si la connexion restera impossible.

## Tests

```bash
npm run admin:test         # mot de passe, sessions, règles des notes et des projets
npm run admin:test:db      # CRUD contre la vraie base
```

`admin:test` vérifie ce qui casse silencieusement : qu'un mot de passe voisin
soit refusé, qu'un jeton falsifié soit rejeté, qu'un jeton signé avec un autre
secret ne passe pas, et qu'un hash corrompu ferme l'accès sans faire tomber la
fonction.

`admin:test:db` vérifie les règles qui vivent **dans la base** et non dans le
JavaScript : attribution du numéro de note à la publication, refus d'un état
incohérent, mise à jour de `updated_at`. Il crée son propre article et ses propres
brouillons de projets, puis les supprime.

> Les séquences PostgreSQL ne sont pas transactionnelles : un `ROLLBACK` ne
> rend pas un numéro consommé. Le test relève donc la valeur avant et la
> restaure après. C'est ce qui lui permet d'être exécuté sans laisser de trou
> dans la numérotation éditoriale.

## Sécurité — ce qui protège, et ce qui ne protège pas

**Ce qui protège vraiment :**

- Mot de passe dérivé par **scrypt** (RFC 7914), coûteux en temps et en
  mémoire. Une fuite de l'environnement Vercel ne donne pas le mot de passe.
- Comparaison en **temps constant**, pour ne pas laisser fuir le secret par la
  durée de la réponse.
- Session : **JWT signé HS256**, `iss`/`aud` vérifiés, durée de 8 heures.
- Cookie `admin_session` : `httpOnly` (hors de portée d'une injection de
  script), `sameSite=strict` (coupe les requêtes forgées inter-sites), `secure`
  en production, et limité à `/api`.
- Session revérifiée **sur chaque route d'API**, avant tout accès aux données.
  L'interface peut masquer ses boutons ; une requête forgée à la main ne s'en
  soucie pas.
- Limitation des tentatives de connexion (10 par quart d'heure et par IP).

**Ce qui ne protège pas l'accès :**

Le `noindex`, le `X-Robots-Tag` et `robots.txt` découragent l'indexation. Un
visiteur qui tape `/abyss` voit le formulaire de connexion — c'est voulu. Ces
mesures ne remplacent pas l'authentification.

**Limites connues :**

- La limitation de débit vit en mémoire d'instance : elle ne survit pas à un
  redéploiement et chaque instance a la sienne. C'est une gêne contre le
  bourrage de mot de passe, pas une protection forte.
- Une session ne peut pas être révoquée individuellement avant son expiration.
  Changer `ADMIN_SESSION_SECRET` invalide toutes les sessions d'un coup.

## Non-indexation

Trois mécanismes, parce qu'aucun ne suffit seul :

1. `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">`
   dans `abyss/index.html`.
2. `X-Robots-Tag` dans `vercel.json`. **C'est le seul qui couvre les réponses
   hors HTML** (erreurs, redirections).
3. `robots.txt`.

Un piège à connaître : `robots.txt` ne contient **pas** `Disallow: /abyss`, et
c'est délibéré. Un `Disallow` empêcherait le robot de visiter la page, donc de
lire son `noindex` — il pourrait alors indexer l'URL *sans contenu*, avec le
chemin visible dans les résultats. Seul `/api/` est écarté.

## Fichiers

```
abyss/index.html              page HTML de l'espace (noindex)
src/abyss/main.jsx            point d'entrée, monté séparément du site public
src/abyss/AdminApp.jsx        session, rubriques, élément ouvert
src/abyss/Shell.jsx           menu et cadre communs aux rubriques
src/abyss/Login.jsx           écran de connexion
src/abyss/api.js              appels à l'API, gestion de session expirée
src/abyss/notes/              liste des notes, éditeur markdown et son aperçu
src/abyss/projets/            liste ordonnée, éditeur, page et aperçus
src/abyss/cv/                 remplacement du CV
src/abyss/useSite.js          projets, notes, CV et mise en ligne
src/abyss/live.js             comparaison entre la base et le site en ligne
src/lib/project-format.js     limites et règles, communes au navigateur et à l'API
src/lib/projects.js           lecture des projets au moment du build
src/lib/files.js              lecture du CV au moment du build
api/_lib/password.js          scrypt : hash et vérification
api/_lib/session.js           JWT, cookie, contrôle d'accès
api/_lib/db.js                connexion à la base
api/_lib/deploy.js            Deploy Hook
api/_lib/posts-admin.js       CRUD articles (brouillons compris)
api/_lib/projects-admin.js    CRUD projets, ordre et image
api/_lib/images.js            contrôle d'une image envoyée
api/_lib/page-images.js       images des pages, et ménage de celles qui ne servent plus
api/_lib/files-admin.js       fichiers remplaçables (CV)
api/auth/{login,logout,session}.js
api/posts/index.js            GET / POST / PATCH / DELETE
api/posts/publish.js          publication + Deploy Hook
api/projects/index.js         GET / POST / PATCH / PUT (ordre) / DELETE
api/projects/image.js         image d'un projet, brouillon compris
api/projects/media.js         images des pages
api/cv.js                     CV : informations, fichier, remplacement
api/publish.js                met en ligne tout ce qui est enregistré
scripts/admin-password.mjs    génère le hash du mot de passe
scripts/project-images.mjs    tailles d'image et image de partage, au build
scripts/admin-serve.mjs       serveur local pour tester l'admin
scripts/admin-test.mjs        tests d'authentification
scripts/admin-db-test.mjs     tests des notes contre la base
scripts/projects-db-test.mjs  tests des projets et des fichiers contre la base
```

## Pourquoi pas Neon Auth

La question s'est posée et la réponse est documentée ici pour ne pas la
reposer. Neon Auth (Managed Better Auth) a été écarté pour quatre raisons
vérifiées :

1. Le paquet `@neondatabase/auth` est en **beta** (`0.5.0-beta`).
2. Il ne fournit d'adaptateur serveur que pour **Next.js, TanStack Start et
   Hono**. Sur Vite + fonctions Vercel, il faudrait écrire l'adaptateur
   `RequestContext` soi-même.
3. Il exige la CLI `neon` et un projet créé via **Neon Cloud**. Ce projet est
   *Claimable*, issu de l'intégration Vercel.
4. Il est **incompatible avec IP Allow** et Private Networking, si ces
   protections sont activées un jour.

Pour un administrateur unique, le coût dépassait le besoin. Si le
multi-utilisateurs devient nécessaire, les tables `users` et `sessions` de
Better Auth vivent dans le schéma `neon_auth` de la branche : la migration
reste possible sans refaire le schéma `posts`.
