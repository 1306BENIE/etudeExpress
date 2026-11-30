# Déploiement — EtudeExpress

Trois environnements, chacun avec **sa propre base de données et ses propres secrets** :

| Environnement | Frontend (Vercel) | API (Render) | Base MongoDB Atlas |
|---|---|---|---|
| Développement | `npm run dev` (localhost:3000) | `npm run dev` (localhost:5000) | `etudeexpress-dev` |
| Préproduction | Vercel *Preview* (chaque branche / PR) | service `etudeexpress-api-staging` | `etudeexpress-staging` |
| Production | Vercel *Production* (branche `main`) | service `etudeexpress-api` | `etudeexpress-prod` |

> Ne jamais pointer la préproduction ou le développement sur la base de production.

## 1. Base de données (MongoDB Atlas)

1. Dans le cluster existant, créer un utilisateur **par environnement** (droits limités à sa base).
2. *Network Access* : autoriser les IP sortantes de Render (ou `0.0.0.0/0` le temps du pilote,
   l'accès restant protégé par l'utilisateur et le mot de passe).
3. Récupérer l'URI `mongodb+srv://…/etudeexpress-<env>` de chaque environnement.

## 2. API (Render)

1. Render → **New → Blueprint** → choisir le dépôt GitHub : `render.yaml` crée le service.
2. Renseigner les secrets demandés :
   - `MONGODB_URI` : URI de l'étape 1 ;
   - `CORS_ORIGINS` : URL(s) du frontend, séparées par des virgules, sans `/` final
     (ex. `https://etude-express.vercel.app`) ;
   - `OPENAI_API_KEY` : optionnelle (sans clé, l'assistant répond « indisponible »).
   - `JWT_SECRET` est généré automatiquement par Render.
3. Vérifier : `https://<service>.onrender.com/health` doit répondre `{"status":"OK",…}`.

L'API **refuse de démarrer** si une variable obligatoire manque ou est invalide : le message
d'erreur exact apparaît dans les journaux Render.

## 3. Frontend (Vercel)

1. Projet Vercel → *Settings → General* : **Root Directory** = `frontend-etudeCommerciale`.
2. *Settings → Environment Variables* :
   - `VITE_API_URL` = `https://<service-production>.onrender.com/api` (environnement *Production*) ;
   - `VITE_API_URL` = `https://<service-staging>.onrender.com/api` (environnement *Preview*).
3. Redéployer. `vercel.json` gère le routage (plus de 404 au rafraîchissement d'une page interne)
   et les en-têtes de sécurité.

> `VITE_API_URL` est intégrée au JavaScript au moment du build : après l'avoir modifiée,
> il faut **redéployer** pour qu'elle soit prise en compte.

## 4. Vérification après mise en ligne

- [ ] `/health` de l'API répond 200
- [ ] Rafraîchir `https://…/business-plan` ne donne plus de 404
- [ ] Inscription puis connexion fonctionnent depuis le site
- [ ] Le formulaire de contact enregistre un message (visible dans la collection `contactmessages`)
- [ ] Une origine non autorisée est refusée (CORS)
