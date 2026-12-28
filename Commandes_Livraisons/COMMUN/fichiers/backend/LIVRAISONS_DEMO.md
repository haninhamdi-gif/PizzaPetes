# Offres de livraison - demo locale

1. Arreter les anciens serveurs et lancer cette version avec `lancer-backend.ps1`.
   Garder la base pizzapetes / port 5433 si ce sont les parametres de votre PC. Sauvegarder la base avant toute evolution de schema. Hibernate ajoute estimated_minutes, estimated_arrival et la table livraison_refus.
2. Dans un autre terminal backend : `powershell -ExecutionPolicy Bypass -File .\CREER_LIVREURS_DEMO.ps1`. Choisir un mot de passe de demonstration et donner les identifiants admin. Les comptes existants ne sont pas modifies. Les nouveaux comptes sont crees via l'API et actives via l'API admin.
3. Lancer React (`npm install`, `npm run dev`) et Flutter (`LANCER_MOBILE.ps1`). Connecter plusieurs livreurs dans des sessions navigateur distinctes, activer Disponible.
4. Un client passe une commande LIVRAISON. Dans l'admin : accepter, preparation, prete. Puis Livraisons > choisir commande > Proposer a tous les livreurs disponibles. L'affectation directe reste possible.
5. Le livreur A refuse : l'offre disparait seulement pour lui. Le livreur B accepte avec un delai (par ex. 20 minutes). Le livreur C ne peut plus accepter la meme offre. Les interfaces livreur s'actualisent toutes les 10 secondes. Le client et l'admin peuvent actualiser leur vue pour voir l'heure estimee. Le delai est declare par le livreur, pas un calcul GPS.
6. Le livreur B demarre puis confirme la livraison.

Verification pgAdmin :
```sql
SELECT id, prenom, nom, email, role, active, disponible FROM utilisateur WHERE role='LIVREUR';
SELECT * FROM livraisons;
SELECT * FROM livraison_refus;
```
