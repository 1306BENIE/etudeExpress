# Documentation de référence — EtudeExpress

Ces documents sont la **source de vérité métier** du projet. Toute fonctionnalité,
tout calcul et tout export doivent pouvoir être rattachés à l'un d'eux.

## Cahier des charges

- [`cahier-des-charges.pdf`](cahier-des-charges.pdf) : objectifs, fonctionnalités, public cible, contraintes, planning.

## Livret CCI-CI « Mon Étude Commerciale / Mon Business Plan »

Le livret papier de la Chambre de Commerce et d'Industrie de Côte d'Ivoire que la plateforme numérise.

| Page | Fichier | Contenu | Calculs |
|---|---|---|---|
| 1 | [01-couverture](livret-cci/01-couverture.jpg) | Projet, nom, adresse | — |
| 2 | [02-idee](livret-cci/02-idee.jpg) | 1. L'idée, propriétaire(s) | — |
| 3 | [03-marche-produit-prix-fournitures](livret-cci/03-marche-produit-prix-fournitures.jpg) | 2. Le marché : produit, prix, fournitures | — |
| 4 | [04-marche-promotion-clients-place-concurrents](livret-cci/04-marche-promotion-clients-place-concurrents.jpg) | Promotion, clients/mois, place, concurrents | — |
| 5 | [05-ressources](livret-cci/05-ressources.jpg) | 3. Ressources : équipements, machines (prix), enregistrement, employés | — |
| 6 | [06-couts-avant-demarrage](livret-cci/06-couts-avant-demarrage.jpg) | 4. Coûts avant démarrage (5 lignes + 5 libres) | Total |
| 7 | [07-besoin-total](livret-cci/07-besoin-total.jpg) | Frais préliminaires + immobilisations + fonds de roulement 3 mois | Coût total |
| 8 | [08-cout-apport-besoin](livret-cci/08-cout-apport-besoin.jpg) | Coût total, apport personnel | Besoin = coût total − apport |
| 9 | [09-plan-de-financement](livret-cci/09-plan-de-financement.jpg) | 5. Apport + sources externes | Total |
| 10 | [10-remboursement](livret-cci/10-remboursement.jpg) | A emprunt, B mois, D intérêt/mois | C = A/B · E = C+D · F = B×E |
| 11 | [11-cashflow-12-mois](livret-cci/11-cashflow-12-mois.jpg) | Encaissements (5), décaissements (10), 12 mois | C = Σ enc. · E = Σ déc. · F = A+C−E · A(m) = F(m−1) |
| 12 | [12-compte-de-resultat](livret-cci/12-compte-de-resultat.jpg) | Ventes, dépenses, impôt, 12 mois | (2) = Σ dépenses · RAI = (1)−(2) · RN = RAI − impôt |

## Wireframes

- [`parcours-utilisateur.png`](wireframes/parcours-utilisateur.png) : accueil → formulaire pas à pas → tableau de bord → export PDF
- [`landing-page.png`](wireframes/landing-page.png) : page d'accueil
- [`connexion.png`](wireframes/connexion.png) : connexion
- [`analyse-marche.png`](wireframes/analyse-marche.png) : étape « Analyse du marché » en 4 sous-étapes
- [`back-office-tableau-de-bord.png`](wireframes/back-office-tableau-de-bord.png) : back-office (indicateurs, utilisateurs, suivi des études)
