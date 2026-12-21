# Pizza Pete's

Application multiplateforme de gestion d'un restaurant de pizzas, de personnalisation des commandes et de suivi client.

## Technologies

| Couche | Technologie |
| --- | --- |
| Application web | React / Vite |
| API REST | Java / Spring Boot |
| Base de données | PostgreSQL |
| Application mobile | Flutter |

## Modules du projet

- **Authentification et restaurant** : comptes utilisateurs, connexion, gestion du menu et des données restaurant.
- **Personnalisation et stock** : composition des pizzas, calcul des prix et gestion des ingrédients.
- **Historique et favoris** : consultation de l'historique, commandes favorites et signalements.
- **Profil client** : consultation et validation des informations du compte.
- **Socle commun** : configuration, composants partagés, scripts de lancement et documentation.

## Organisation du dépôt

    PizzaPetes/
    ├── backend/                  # Contributions Java / Spring Boot
    ├── frontend/                 # Contributions React
    ├── mobile/                   # Contributions Flutter
    ├── COMMUN/
    │   ├── fichiers/             # Socle commun et guide d'installation
    │   └── tickets_non_assignes.csv
    └── Menu_Interfaces/
        ├── fichiers/             # Module menu et interfaces
        ├── LISEZ_MOI.txt
        └── tickets.csv

Les répertoires actuels sont conservés pour respecter les contributions et les références existantes. Les modules sont répartis entre le socle commun et les dossiers de contribution ; ce dépôt n'est pas présenté comme une version intégrée testée.

## Contributions de l'équipe

Les liens ci-dessous renvoient aux commits d'origine. Les descriptions résument les fichiers effectivement présents dans ces commits ; elles n'en changent ni l'auteur ni l'historique.

| Membre | Module et contribution vérifiés | Référence GitHub |
| --- | --- | --- |
| Hanin Hamdi | Initialisation ; utilisateur et authentification ; tarification, personnalisation et stock | [Commit 2915075](https://github.com/haninhamdi-gif/PizzaPetes/commit/29150754f5019c4f28c509a221e9ab2a3f714b7a) |
| Hanin Hamdi | Harmonisation du projet et ajout du socle commun | [Commit 807b096](https://github.com/haninhamdi-gif/PizzaPetes/commit/807b096f101d1042d15637020bf1e77566b69acc) |
| Ezer Medini | Module menu, interfaces web et mobile, authentification et restaurant | [Commit f7a8a67](https://github.com/haninhamdi-gif/PizzaPetes/commit/f7a8a674d7dc8f193c3ddbe001ae427508023b58) |
| Islem | Historique, favoris, commandes favorites et signalements | [Commit bc9a101](https://github.com/haninhamdi-gif/PizzaPetes/commit/bc9a1015c305ac52e698a58b3776147ded1a4b10) |
| Amine | Profil client, validation et consultation de GET /me (PP-51, PP-52, PP-53) | [Commit 09cfe39](https://github.com/haninhamdi-gif/PizzaPetes/commit/09cfe39fce080204dd476fdc4973ab886da5e757) |

Les contributions de Dhouha et Lamis restent à documenter à partir de leurs livrables ou références Jira : elles ne sont pas attribuées ici faute de commit identifiable dans l'historique consulté.

## Démarrage

Consulter le [guide du socle commun](COMMUN/fichiers/README.md) pour les prérequis, la configuration PostgreSQL et les commandes de démarrage. Les instructions concernent les fichiers du socle commun ; l'intégration complète des modules doit être vérifiée avant la démonstration.

## Suivi du projet

- [Historique des commits](https://github.com/haninhamdi-gif/PizzaPetes/commits/main/)
- [Pull requests](https://github.com/haninhamdi-gif/PizzaPetes/pulls)
- [Module Menu et Interfaces](Menu_Interfaces/LISEZ_MOI.txt)
- [Tickets du module Menu et Interfaces](Menu_Interfaces/tickets.csv)
- [Tickets communs non assignés](COMMUN/tickets_non_assignes.csv)
