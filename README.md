# EtudeExpress — Entrepreneur Assistant CI

Plateforme web qui numérise l'**étude commerciale selon le livret de la CCI de Côte d'Ivoire**
(« Mon Étude Commerciale / Mon Business Plan ») : saisie guidée, calculs financiers
automatiques en FCFA, puis export et accompagnement par IA.

- Production : <https://etude-express.vercel.app>
- Référentiels métier (cahier des charges, livret CCI page par page, wireframes) : [`docs/`](docs/README.md)
- Déploiement : [`docs/DEPLOIEMENT.md`](docs/DEPLOIEMENT.md)

## État actuel (phase 0 terminée)

Ce README décrit **ce qui fonctionne réellement**. Les fonctions non encore disponibles sont
affichées comme telles dans l'interface : aucune n'est simulée.

| Fonction | État |
|---|---|
| Formulaire business plan en 8 étapes (idée → compte de résultat) | ✅ disponible |
| Calculs automatiques (coûts, besoin de financement, remboursement, résultat) | ⚠️ partiels, mise en conformité avec le livret en phase 1 |
| Brouillon sauvegardé automatiquement sur l'appareil | ✅ disponible |
| Inscription / connexion (JWT) | ✅ disponible (nécessite l'API déployée) |
| Formulaire de contact (messages enregistrés en base) | ✅ disponible |
| Sauvegarde du business plan sur le serveur | 🔜 phase 1 |
| Mot de passe oublié, rôles, espace utilisateur | 🔜 phase 2 |
| Export PDF / Excel du business plan | 🔜 phase 3 |
| Back-office (utilisateurs, études, contenus, statistiques) | 🔜 phase 4 |
| Assistant IA contextuel | 🔜 phase 5 (le chat API existe, réservé aux comptes) |
| Offres payantes (FCFA, Mobile Money) | 🔜 phase 6 |

## Structure

```
.
├── backend-etudeCommerciale/   API Node.js / Express / MongoDB (TypeScript)
│   ├── src/app.ts              Application Express (testable)
│   ├── src/server.ts           Démarrage + arrêt propre
│   ├── src/config/             Configuration validée au démarrage (zod), base de données
│   ├── src/{routes,controllers,models,middleware,services}/
│   └── tests/                  Tests d'intégration (Jest + Supertest + MongoDB en mémoire)
├── frontend-etudeCommerciale/  Application React / Vite / Tailwind (TypeScript)
│   ├── src/config/api.ts       Client HTTP unique + contrat { success, message?, data }
│   ├── src/components/BusinessPlan/   Formulaire CCI (étapes, calculs, brouillon)
│   └── vercel.json             Routage SPA + en-têtes de sécurité
├── docs/                       Cahier des charges, livret CCI, wireframes, déploiement
├── render.yaml                 Blueprint de déploiement de l'API (Render)
└── .github/workflows/ci.yml    Intégration continue (lint, types, tests, build, audit)
```

## Démarrage en local

Prérequis : Node.js 20+, une base MongoDB (locale ou Atlas).

```bash
# API
cd backend-etudeCommerciale
cp .env.example .env        # puis renseigner MONGODB_URI et JWT_SECRET (32 caractères min.)
npm install
npm run dev                 # http://localhost:5000  (santé : /health)

# Frontend (autre terminal)
cd frontend-etudeCommerciale
npm install
npm run dev                 # http://localhost:3000  (/api est redirigé vers l'API locale)
```

Sous Windows : `powershell -ExecutionPolicy Bypass -File start-dev.ps1` lance les deux.

## Qualité

Chaque application expose les mêmes commandes, exécutées par la CI sur chaque pull request :

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript strict
npm test            # Tests
npm run build       # Build de production
```

Règles d'équipe :
- `main` est toujours déployable ; une branche par sujet, fusion par pull request relue ;
- messages de commit conventionnels (`feat:`, `fix:`, `chore:`…) ;
- **aucune donnée fictive ni succès simulé** : une fonction non prête est affichée comme telle ;
- aucun secret dans le dépôt (`.env` ignorés, `.env.example` documentés).

## API

Toutes les réponses suivent le format `{ success, message?, data }`.

| Méthode | Route | Accès |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | public (limite de débit dédiée) |
| GET · PUT | `/api/auth/me` · `/api/auth/profile` · `/api/auth/change-password` | authentifié |
| POST | `/api/contact` | public (anti-spam par IP) |
| POST · GET · DELETE | `/api/chat/message` · `/api/chat/history` | authentifié |
| GET · DELETE | `/api/studies` · `/api/studies/:id` | authentifié, propriétaire uniquement |
| GET · POST | `/api/users/stats` · `/api/users/avatar` | authentifié |

## Licence

MIT
