# Pizza Pete's — Code final (web + backend + mobile)

Stack : React (web), Spring Boot (API), PostgreSQL (base), Flutter (client + livreur).

## Prérequis
Java 21, Node.js, PostgreSQL (base `pizzapetes`, port 5433 par défaut), Flutter SDK, Chrome.

## Lancer (3 terminaux, dans cet ordre)

**1. Backend** (dossier `backend`)
```powershell
powershell -ExecutionPolicy Bypass -File .\lancer-backend.ps1
```
Répondre aux questions (port, base, utilisateur, mot de passe PostgreSQL, compte admin).
Attendre `Started PizzaBackendApplication`, puis ouvrir http://localhost:8080/api/sprint2/pizzas

**2. Web** (dossier `frontend`)
```powershell
powershell -ExecutionPolicy Bypass -File .\LANCER_WEB.ps1
```
Ouvrir http://localhost:5173

**3. Mobile** (dossier `mobile`)
```powershell
powershell -ExecutionPolicy Bypass -File .\LANCER_MOBILE.ps1
```
Lance l'application dans Chrome (port 8081). Émulateur Android :
```powershell
flutter run --dart-define=API_URL=http://10.0.2.2:8080/api/sprint2
```
Téléphone physique : remplacer `10.0.2.2` par l'IP du PC (même Wi-Fi, port 8080 autorisé).

## Scénario de test complet
1. Web : créer un client, se connecter, composer une pizza, ajouter au panier, valider.
2. Mobile : créer un compte LIVREUR (rôle « LIVREUR »). Il reste inactif.
3. Web admin (compte admin) : Comptes → activer le livreur ; Commandes → accepter, en préparation, prête.
4. Mobile livreur : se mettre « Disponible ». Web admin → Livraisons : affecter la commande.
5. Mobile livreur : accepter, en route, livrée.
6. Client : Historique → voir le statut, Recommander, favori, signaler un problème.

## Vérifier la base (pgAdmin, base pizzapetes)
```sql
SELECT id, prenom, nom, email, ville, etat, role FROM utilisateur ORDER BY id DESC;
SELECT * FROM commandes_client ORDER BY id DESC;
SELECT * FROM livraisons;
```
Tables : commandes_client, lignes_commande, favoris, livraisons, signalements, options_pizza, restaurant, utilisateur, pizzas.
Ne supprimez aucune table existante. Les nouvelles tables/colonnes sont ajoutées par Hibernate (`ddl-auto=update`). Faites une sauvegarde pgAdmin avant de lancer cette version.

## Vérifications avant la démo
```powershell
cd backend ; .\mvnw.cmd -q -DskipTests compile
cd ..\frontend ; npm run build
cd ..\mobile ; flutter analyze
```


## Compléments métier — version finale
- Horaires : par défaut 10:00–22:00, heure de Tunis. Admin → Restaurant admin : choisir l'ouverture, fermeture automatique 12 h plus tard, fermeture exceptionnelle possible. Pour la démo, choisir une heure d'ouverture dans les 12 h précédentes, puis ouvrir le panier.
- Stock : Admin → Menu admin → options / matières. Quantités en **portions**, non en kg. Les stocks initiaux de démonstration sont 100 portions. Une pizza consomme une portion de chaque matière listée dans `ingredientsStock` et de chaque pâte, sauce et supplément choisi. Adapter les recettes de base aux vraies recettes du restaurant (noms des matières séparés par des virgules). Les tailles ne sont pas suivies. La commande réserve le stock, le refus ou l'annulation avant préparation le restitue. Les anciennes commandes ne réservent pas rétroactivement du stock.
- Refus : Admin → Commandes → saisir le motif, puis REFUSEE. Client → Historique voit le motif.
- Annulation : Client → Historique, uniquement EN_ATTENTE ou ACCEPTEE. Impossible après début de préparation.
- Livraison : saisir les consignes et, facultativement, la date/heure souhaitée dans les prochaines 24 h à Tunis, pendant l'ouverture. Ces données sont transmises à l'admin et au livreur affecté. Il s'agit d'une préférence, pas d'un créneau garanti ni d'une planification automatique.
- Favoris : dans Historique, enregistrer une commande entière. Mes favoris permet de la recommander au prix actuel, ou de la supprimer. Flutter : Historique / favoris.
- Suivi : rafraîchissement toutes les 10 secondes quand l'historique est ouvert (web et mobile). Les offres livreurs existantes restent disponibles.
- Double clic / réseau : les deux paniers envoient une `requestKey` obligatoire. Même clé et même contenu = même commande, sans double débit du stock. La clé reste en mémoire pendant la page de panier : réessayer sans modifier le panier en cas de réponse perdue. Pas de stockage hors ligne ni de reprise après fermeture de l'application. Les erreurs réseau affichent un message ; l'historique se reconnecte lors du prochain rafraîchissement.
- Photos : les anciennes images vides reçoivent une URL d'exemple dans PostgreSQL ; elles sont partagées entre React et Flutter. Trois photos génériques distantes, à personnaliser dans Menu admin. Connexion internet nécessaire pour ces photos.
- Sécurité : `/api/sprint2` JWT + BCrypt, ancien profil `legacy` laissé désactivé (ne pas activer ce profil). Les actions admin et livreur sont contrôlées côté serveur. Les comptes existants sont conservés.

## Contrôles dans pgAdmin
```sql
SELECT id, name, category, available, image_url, ingredients_stock FROM pizzas;
SELECT id, type, name, stock_quantity, available FROM options_pizza ORDER BY type, name;
SELECT id, client_id, status, motif_refus, consignes, heure_souhaitee, request_key FROM commandes_client ORDER BY id DESC;
SELECT * FROM commande_stock;
SELECT * FROM commandes_favorites;
SELECT * FROM livraisons;
SELECT * FROM livraison_refus;
```

## Vérifications faites sur cette archive
Syntaxe Java (parseur JDK 21) et JavaScript/JSX (parseur TypeScript), intégrité de l'archive. Le téléchargement Maven et npm n'était pas disponible dans l'environnement de préparation et Flutter SDK n'y était pas installé : compilation et scénario PostgreSQL/React/Flutter à confirmer sur le PC. Pas de promesse de validation d'exécution complète.

## V4 — suivi client et restaurant
- Après validation réussie d'une commande, le panier est vidé et le client revient au menu. Le bouton « Suivre ma commande » et l'onglet « Suivi de commande » ouvrent la chronologie.
- Suivi client et commandes admin : actualisation toutes les 3 secondes. Les statuts sont lus depuis l'API, sans simulation.
- Une commande LIVRAISON ne peut passer à LIVREE que via le livreur affecté ; une commande EMPORTER peut être clôturée par l'admin. Le backend V3 applique déjà ces règles.
- Page publique Restaurant : adresse, téléphone, horaires et ouverture réelle, lues depuis PostgreSQL. Pour fermer à minuit, configurer l'ouverture à 12:00 dans Restaurant admin (durée fixe de 12 h). Les coordonnées réelles doivent être saisies par l'équipe.
- Seuls 7 fichiers du frontend ont été ajoutés/modifiés ; aucun changement de schéma ni de backend. Vérification syntaxique JS/JSX effectuée, exécution locale à tester.
