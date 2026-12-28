# Pizza Pete's

Application web et mobile de commande et de personnalisation de pizzas.

Projet d'intégration — ISG Bizerte — 3LIG2 — Équipe 2
Année universitaire 2026-2027

## Présentation

Pizza Pete's permet aux clients de personnaliser leurs pizzas,
de gérer leur panier, de passer des commandes et de suivre
leurs livraisons.

Le système comprend trois espaces : client, administrateur
et livreur.

## Technologies

| Composant | Technologie |
|---|---|
| Frontend Web | React.js / Vite |
| Application Mobile | Flutter / Dart |
| Backend | Java / Spring Boot |
| Base de données | PostgreSQL |
| Authentification | JWT / BCrypt |
| Persistance | Spring Data JPA / Hibernate |
| Gestion de projet | Scrum / Jira |
| Documentation API | Postman |

## Organisation des contributions

| Module | Responsabilités |
|---|---|
| COMMUN | Configuration et composants partagés |
| Commandes_Livraisons | Gestion des commandes et livraisons |
| Historique_Favoris | Historique, favoris et signalements |
| Menu_Interfaces | Catalogue et interfaces |
| Panier_Suivi | Panier et suivi des commandes |
| Personnalisation | Authentification, personnalisation, prix et stock |
| Profil_Client | Gestion du profil utilisateur |

## Équipe et contributions

| Membre | Contribution | Commit de référence |
|---|---|---|
| Hanin Hamdi — Scrum Master | Authentification, personnalisation, prix et stock | [7333665](https://github.com/haninhamdi-gif/PizzaPetes/commit/73336652c21909c0454a5a5dbe5f3f78d716cc65) |
| Dhouha Hajri | Commandes et livraisons | [e14d3ee](https://github.com/haninhamdi-gif/PizzaPetes/commit/e14d3ee2d8ebac174d45a47ed6a82858649651a8) |
| Lamis Zammeli | Panier, commande et suivi | [010f247](https://github.com/haninhamdi-gif/PizzaPetes/commit/010f2472e950cffae12ac6aaaf9a79439f0fba28) |
| Islem Ouesleti | Historique et favoris | [bc9a101](https://github.com/haninhamdi-gif/PizzaPetes/commit/bc9a1015c305ac52e698a58b3776147ded1a4b10) |
| Ezer Medini | Menu et interfaces | [f7a8a67](https://github.com/haninhamdi-gif/PizzaPetes/commit/f7a8a674d7dc8f193c3ddbe001ae427508023b58) |
| Mohamed Amine Gharbi | Profil client | [09cfe39](https://github.com/haninhamdi-gif/PizzaPetes/commit/09cfe39fce080204dd476fdc4973ab886da5e757) |

## Architecture

Les interfaces React et Flutter communiquent avec une API REST
Spring Boot commune. Le backend centralise la logique métier,
la sécurité et les accès à PostgreSQL.

## Sécurité

- Authentification JWT.
- Hachage des mots de passe avec BCrypt.
- Vérification des rôles et des autorisations.
- Calcul des prix côté serveur.
- Gestion transactionnelle du stock.

## Gestion du projet

Le développement est organisé selon Scrum, avec deux sprints,
un Product Backlog, un Sprint Backlog et un suivi des tâches sur Jira.

## Livrables

Ce dépôt présente les différentes contributions de l'équipe.
La version intégrée et exécutable doit être utilisée pour
la démonstration complète.

## Liens utiles

- [Jira](https://isgb-2lig.atlassian.net/jira/software/projects/PP/boards/34/backlog)
- [Historique GitHub](https://github.com/haninhamdi-gif/PizzaPetes/commits/main/)
- [Pull requests](https://github.com/haninhamdi-gif/PizzaPetes/pulls)

