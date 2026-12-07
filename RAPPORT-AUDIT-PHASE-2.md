# Rapport d’audit — EDUFLOW phase 2

**Date :** 3 décembre 2026  
**Périmètre :** rendu réel, navigation, parcours utilisateurs, responsive, permissions, console/réseau, tableaux, impression et bundle Vite.  
**Environnement :** instance isolée, SQLite `back/data/audit-phase2.sqlite`, API `http://localhost:3100`, frontend `http://localhost:5174`, Chrome headless via CDP. Aucun paiement réel, aucune donnée de production utilisée. Aucun commit créé.

## 1. Résultat synthétique

- **Rendu inspecté :** 37 captures de routes sur 5 largeurs (1440, 1366, 768, 390 et 360 px), plus 5 captures ciblées pleine page, soit 42 fichiers PNG.
- **Navigation :** 30 liens de navigation testés.
- **Rôles :** Administrateur, Directeur, Secrétaire, Comptable et Enseignant vérifiés en UI et par appels API.
- **Parcours métier :** inscription élève, paiement/reçu, présence, notes/classement/bulletin/impression — **tous passent** dans le scénario navigateur final.
- **Console :** **0 erreur** après corrections.
- **Réseau :** **0 échec** après corrections.
- **Débordement :** **0 route en débordement** et **0 conteneur à défilement horizontal interne** sur les routes auditées après corrections.
- **Menu mobile :** ouverture, fermeture, overlay et fermeture par Échap vérifiés ; scroll de fond verrouillé (`bodyOverflow: hidden`).
- **Typechecks :** backend et frontend passent.
- **Builds :** backend et frontend passent.
- **Tests finances :** 18 scénarios sur 18 passent.
- **Tests API :** 16 étapes passent, puis la suite s’arrête sur une assertion PostgreSQL propre à l’environnement d’audit SQLite. Ce n’est pas un échec fonctionnel constaté.

## 2. Corrections réellement appliquées

### 2.1 Permissions et erreurs réseau

Les rôles sans `settings.view` provoquaient des appels privés à `/api/settings` sur chaque page, donc des 403 répétés et des erreurs console. L’en-tête et la barre latérale utilisent désormais l’endpoint public quand le rôle n’a pas la permission de gérer les paramètres.

Fichiers concernés :
- `frontend/src/layouts/Topbar.tsx`
- `frontend/src/layouts/Sidebar.tsx`

Résultat final : **0 erreur console, 0 échec réseau**. Les appels API de permissions restent conformes : 19 contrôles sur 19 passent.

### 2.2 Notes et bulletins sur mobile

- Le tableau de notes est remplacé sous `md` par une liste de cartes élève conservant : nom, matricule, moyenne, devoir, composition et saisie.
- Le tableau de bulletins est remplacé sous `sm` par des cartes matière conservant : matière, coefficient, moyenne, moyenne × coefficient et appréciation, avec un total de coefficients et la moyenne générale.
- Le document de bulletin utilise un padding mobile réduit (`p-4`) et reprend `p-8` sur écran plus large.
- Les libellés très petits des bulletins ont été remontés de 9–10 px à 10–11 px.

Fichiers concernés :
- `frontend/src/pages/academics/GradesPage.tsx`
- `frontend/src/pages/academics/ReportCardsPage.tsx`
- `frontend/src/pages/academics/RankingsPage.tsx`
- `frontend/src/index.css`

Vérification réelle : à 390 et 360 px, `scrollWidth === innerWidth`, aucun conteneur horizontal interne, et les cartes sont lisibles sans supprimer d’information.

### 2.3 Tableaux financiers

Les tableaux « État des factures », « Recouvrement par classe » et « Derniers encaissements » passent en pleine largeur aux largeurs auditées au lieu d’être comprimés dans des colonnes trop étroites. Le tableau « Derniers reçus » est également passé en pleine largeur.

Fichier concerné :
- `frontend/src/pages/finance/FinancePage.tsx`

Vérification réelle : à 1440 et 1366 px, le tableau des reçus et les cartes financières ne débordent plus ; à 390 px, `scrollWidth === innerWidth`.

### 2.4 Typographie trop petite et cible tactile

- Les micro-libellés de la barre latérale, des tableaux et du tableau de bord ont été remontés de 10 px à 11 px.
- Le lien « Voir la structure académique » du tableau de bord a une zone tactile minimale de 36 px.
- Les valeurs de notes et de bulletins restent lisibles sur les cartes mobiles.

Fichiers concernés :
- `frontend/src/layouts/Sidebar.tsx`
- `frontend/src/components/ui/DataTable.tsx`
- `frontend/src/pages/dashboard/DashboardPage.tsx`
- `frontend/src/pages/academics/RankingsPage.tsx`
- `frontend/src/pages/academics/ReportCardsPage.tsx`

### 2.5 Menu mobile

- Le menu mobile bloque maintenant le scroll de la page en arrière-plan.
- Il se ferme par le bouton dédié, par clic sur l’overlay et par la touche Échap.
- La navigation depuis le menu referme l’overlay.

Fichiers concernés :
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/Sidebar.tsx`

### 2.6 Performance et bundle

Les pages ont été chargées en `React.lazy` avec un fallback de chargement. Les routes restent identiques, mais chaque écran est désormais un chunk séparé.

Fichier concerné :
- `frontend/src/App.tsx`

Mesure après build :

| Élément | Taille brute | Taille gzip |
|---|---:|---:|
| Entrée principale `index-*.js` | 253,78 kB | 77,08 kB |
| Plus gros chunk `excel-*.js` | 424,79 kB | 142,04 kB |
| `BarChart-*.js` | 388,17 kB | 106,88 kB |

Avant lazy loading, l’entrée principale était proche de 1,48 MB brute (environ 416 kB gzip) et Vite signalait un chunk supérieur à 500 kB. Après chargement différé, aucun avertissement Vite de chunk supérieur à 500 kB n’apparaît.

## 3. Parcours réellement exécutés

### Inscription élève — réussi

- Ouverture de « Inscrire un nouvel élève ».
- Étapes 1, 2 et 3 complétées.
- Élève `TestUI AuditPhase2`, parent `Responsable Test UI`, classe `CP1 A`.
- Enregistrement, fermeture de la modale et présence dans la liste vérifiés.
- Aucune erreur console observée.

### Paiement et reçu — réussi

- Ouverture de « Encaisser un paiement ».
- Recherche de l’élève `Sossou Nadia`, sélection de l’élève et de la facture ouverte.
- Montant de 10 000 FCFA saisi dans l’environnement de test.
- Reçu créé, statut de facture passé à « partielle », solde recalculé.
- Le reçu apparaît dans l’historique et dans les derniers encaissements.
- Le test API confirme aussi le rejet d’un paiement élève/facture incohérent.

### Présences — réussi

- Appel d’une classe, marquage présent/absent/retard.
- Enregistrement, rechargement et historique vérifiés.
- Justification d’un retard testée.

### Notes, classement et bulletin — réussi

- Saisie de 12 notes enregistrée.
- 6 lignes de classement disponibles.
- 12 bulletins générés dans le scénario final.
- PDF généré : `audit-artifacts/bulletins-apercu.pdf`, **419 154 octets**.
- L’impression a été testée par génération PDF, pas sur une imprimante physique.

## 4. Permissions vérifiées

Contrôles UI et API réalisés sans modifier les règles métier :

| Rôle | Paramètres | Utilisateurs | Finance | Académique | Personnel |
|---|---|---|---|---|---|
| Administrateur | autorisé | autorisé | autorisé | autorisé | autorisé |
| Directeur | autorisé | refusé | autorisé | autorisé | autorisé |
| Secrétaire | refusé | refusé | autorisé | autorisé | autorisé |
| Comptable | refusé | refusé | autorisé | refusé | autorisé |
| Enseignant | refusé | refusé | refusé | autorisé | refusé |

Les 19 contrôles API de permissions passent. Aucune page interdite testée n’est accessible. Les menus visibles correspondent aux permissions backend ; le directeur voit les rôles mais pas les utilisateurs, ce qui est cohérent avec `settings.manage` sans `users.manage`.

## 5. Routes inspectées

**1440 px :** tableau de bord, élèves, inscription, personnel, structure académique, notes, classements, bulletins, présences, tableau de bord financier, paiements, facturation, dettes, documents, établissement, utilisateurs, rôles, impression.

**1366 px :** tableau de bord, élèves, finance.

**768 px :** élèves, notes, bulletins, finance.

**390 px :** tableau de bord, élèves, inscription, notes, bulletins, présences, finance, paiements, documents, établissement.

**360 px :** élèves, bulletins, plus capture ciblée des notes.

Captures : `audit-artifacts/screens/`  
Données de mesures : `audit-artifacts/browser-audit.json`  
PDF : `audit-artifacts/bulletins-apercu.pdf`

## 6. Vérifications techniques exécutées

| Commande | Résultat |
|---|---|
| `npm run typecheck` | réussi (backend + frontend) |
| `npm run build --prefix back` | réussi |
| `npm run build --prefix frontend` | réussi |
| `API_BASE=http://localhost:3100/api node scripts/finance-smoke.mjs` | 18/18 scénarios réussis |
| `API_BASE=http://localhost:3100/api ... node scripts/api-smoke.mjs` | 16 étapes réussies, arrêt sur l’assertion moteur PostgreSQL |

### Précision sur le test API

La suite `scripts/api-smoke.mjs` a été exécutée avec les comptes de l’établissement de test. Elle passe :

- login ;
- export et contrôle des mots de passe hachés ;
- 29 endpoints GET ;
- permissions par rôle ;
- CRUD du référentiel académique ;
- CRUD élève et transfert ;
- emploi du temps et détection de conflit ;
- appel et justification ;
- notes et bulletin ;
- frais scolaires ;
- dépenses ;
- personnel ;
- utilisateurs et connexion ;
- discipline ;
- rejet d’un paiement élève/facture incohérent ;
- paiement et reçu.

Elle s’arrête ensuite sur `assert(dbInfo.engine === 'PostgreSQL')` : l’environnement d’audit utilise volontairement SQLite. Cette assertion ne teste donc pas un comportement applicatif en SQLite. Aucun échec fonctionnel n’a été observé avant cette ligne.

## 7. Limites du rapport

- Audit Chrome headless uniquement ; Safari et Firefox n’ont pas été testés.
- 37 routes prioritaires inspectées, pas l’intégralité de chaque sous-écran métier.
- Les captures pleine page sont plafonnées à 6 000 px ; le PDF de 12 pages couvre l’intégralité des bulletins.
- L’impression physique n’a pas été testée ; seul le PDF a été généré.
- Aucun test Lighthouse ni audit d’accessibilité automatisé (axe) n’a été exécuté. Les constats de taille et de cible tactile sont visuels et dimensionnels.
- Les tests ont été répétés sur la base isolée, ce qui a créé des doublons de `TestUI AuditPhase2` et plusieurs reçus de test. Ces données ne concernent pas la base de production.
- Aucun test de charge ni test multi-navigateur n’a été exécuté.
- Le dépôt ne contient pas de suite E2E automatisée dédiée ; les parcours ont été exécutés par scripts CDP et par scripts de smoke API.
