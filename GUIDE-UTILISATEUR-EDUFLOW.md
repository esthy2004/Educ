# Guide utilisateur EDUFLOW

**Version documentée :** application EDUFLOW (frontend React, API Node).
**Dernière mise à jour :** 3 décembre 2026.

Ce guide décrit **tous les écrans accessibles côté utilisateur**, les informations qu’ils affichent, les boutons disponibles, les formulaires, les actions possibles et les règles métier visibles. Il ne décrit pas l’installation technique ni l’administration du serveur.

> **Convention de lecture**
> - Les libellés entre guillemets (« … ») sont les textes exacts des boutons, onglets ou menus.
> - Une action grisée signifie que votre rôle ne possède pas le droit correspondant, ou que la condition préalable n’est pas remplie.
> - La devise par défaut est le **FCFA** ; elle peut être changée dans les paramètres de l’établissement.
> - Les montants, dates et nombres sont affichés selon les réglages de l’établissement.

---

## Sommaire

1. [Connexion](#1-connexion)
2. [Interface générale et navigation](#2-interface-générale-et-navigation)
3. [Rôles et permissions](#3-rôles-et-permissions)
4. [Tableau de bord](#4-tableau-de-bord)
5. [Élèves](#5-élèves)
6. [Fiche élève](#6-fiche-élève)
7. [Personnel](#7-personnel)
8. [Académique](#8-académique)
9. [Saisie des notes](#9-saisie-des-notes)
10. [Classements](#10-classements)
11. [Bulletins scolaires](#11-bulletins-scolaires)
12. [Présences](#12-présences)
13. [Emploi du temps](#13-emploi-du-temps)
14. [Discipline](#14-discipline)
15. [Finances](#15-finances)
16. [Documents](#16-documents)
17. [Paramètres](#17-paramètres)
18. [Plateforme : établissements](#18-plateforme--établissements)
19. [Parcours types](#19-parcours-types)
20. [Règles métier importantes](#20-règles-métier-importantes)
21. [Dépannage](#21-dépannage)
22. [Lexique](#22-lexique)

---

## 1. Connexion

### Écran de connexion

L’écran de connexion présente à gauche la présentation d’EDUFLOW et à droite le formulaire.

**Champs**

| Champ | Description |
|---|---|
| Identifiant | Nom de connexion du compte (ex. `admin`). |
| Mot de passe | Mot de passe du compte. L’icône d’œil permet d’afficher ou de masquer la saisie. |

**Boutons et actions**

- **« Se connecter »** : vérifie les identifiants et ouvre la session.
- **Carte du compte super-administrateur initial** : un clic préremplit l’identifiant et le mot de passe de démonstration (`admin` / `admin123`). Ce compte doit être utilisé uniquement pour la mise en place initiale ; changez son mot de passe après la première connexion.
- **Badge de connexion** en haut du formulaire : indique « Serveur connecté », « Hors connexion » ou « Mode local ».
- En cas d’identifiant ou de mot de passe vide, un message d’erreur s’affiche sans envoyer le formulaire.
- En cas d’identifiants incorrects, le message renvoyé par le serveur s’affiche dans un encadré rouge.

**Après connexion**

- Un **super-administrateur** est redirigé vers « Établissements ».
- Les autres rôles sont redirigés vers la page demandée avant la connexion, ou vers le tableau de bord.
- Si un utilisateur déjà connecté ouvre `/login`, il est automatiquement renvoyé vers son espace.

### Expiration ou perte de session

Si le serveur invalide la session, l’application efface la session locale et renvoie vers l’écran de connexion. Un message d’erreur du serveur peut s’afficher si les identifiants ne sont plus valides.

---

## 2. Interface générale et navigation

### Barre latérale

La barre latérale gauche contient :

- le logo EDUFLOW et la mention « Gestion scolaire » ;
- le nom de l’établissement connecté (ou « Plateforme EDUFLOW » pour un super-administrateur) et sa ville ;
- les groupes de navigation :
  - **Plateforme** (super-administrateur uniquement) : « Établissements » ;
  - **Pilotage** : « Tableau de bord » ;
  - **Scolarité** : « Élèves », « Personnel », « Académique », « Présences », « Emploi du temps », « Discipline » ;
  - **Finances** : menu « Finances » avec 11 sous-pages ;
  - **Administration** : « Documents », « Paramètres » avec 4 sous-pages ;
- en bas : l’état de connexion au serveur, un texte d’explication et la version de l’application.

**Comportement**

- Les entrées sans permission sont **masquées**.
- Les menus parents « Académique », « Finances » et « Paramètres » se déplient au clic sur leur nom.
- Le menu du module en cours s’ouvre automatiquement.
- Sur mobile, le bouton hamburger ouvre la barre latérale dans un panneau ; la croix « Fermer le menu » ou un clic sur le fond le referme.
- La page active est surlignée.

### Barre supérieure

| Élément | Fonction |
|---|---|
| Bouton hamburger | Ouvre le menu sur mobile. |
| Nom de l’établissement | Affiche l’établissement et l’année scolaire en cours. |
| Recherche globale | Cherche parmi les élèves, le personnel et les classes. La recherche démarre à partir de **2 caractères**. Les résultats sont limités à 8 et affichent le type (« Élève », « Personnel », « Classe »). Un clic ouvre la fiche élève, la page Personnel ou la page Académique. |
| Raccourci **Ctrl+K** (ou Cmd+K sur Mac) | Place le curseur dans la recherche globale. |
| **Échap** | Vide la recherche et ferme les menus ouverts. |
| Badge de connexion | Ouvre un panneau indiquant l’URL de l’API, la latence, la dernière vérification et un bouton **« Vérifier maintenant »**. |
| Cloche de notifications | Ouvre la liste des alertes du tableau de bord (impayés, absences, etc.). Le compteur correspond au nombre d’alertes. Un clic sur une alerte ouvre l’écran concerné. |
| Avatar / menu du profil | Ouvre le menu « Paramètres de l’établissement » (si autorisé), « Changer mon mot de passe » et « Se déconnecter ». |

### Changement de mot de passe

Le menu du profil ouvre une fenêtre avec :

- « Mot de passe actuel » ;
- « Nouveau mot de passe » (au moins 8 caractères) ;
- « Confirmer le nouveau mot de passe » ;
- les boutons **« Annuler »** et **« Modifier le mot de passe »**.

Erreurs possibles : mot de passe actuel vide, nouveau mot de passe trop court, confirmation différente, mot de passe actuel incorrect.

### Bandeau hors connexion

Si le serveur EDUFLOW est injoignable, un bandeau rouge s’affiche sous la barre supérieure : « Serveur EDUFLOW injoignable. Les modifications sont indisponibles jusqu’au rétablissement de la connexion. »

Les écrans peuvent rester consultables avec les dernières données chargées, mais **les écritures échouent** tant que le serveur ne répond pas.

### Accès non autorisé

Si votre rôle ne possède pas la permission d’une page, un écran « Accès non autorisé » s’affiche avec un bouton **« Retour au tableau de bord »**. Les entrées correspondantes sont normalement absentes du menu.

### Page introuvable

Une URL inconnue affiche la page « Page introuvable » avec un lien de retour.

---

## 3. Rôles et permissions

### Rôles disponibles

| Rôle | Usage prévu |
|---|---|
| Super-administrateur | Gère la plateforme et crée les établissements. **Il n’accède pas aux données scolaires** d’un établissement. |
| Administrateur | Gère entièrement son établissement, y compris les utilisateurs. |
| Directeur | Gère tout l’établissement sauf la gestion des utilisateurs. |
| Secrétaire | Scolarité, présences, consultation financière, documents. |
| Comptable | Finances, encaissements, dépenses, reçus, documents. |
| Enseignant | Notes, présences, emploi du temps, discipline, bulletins. |

### Permissions et droits par défaut

Les droits peuvent être modifiés dans « Paramètres → Rôles & permissions ». Le tableau ci-dessous présente les **droits par défaut**.

| Permission | Admin | Directeur | Secrétaire | Comptable | Enseignant |
|---|:---:|:---:|:---:|:---:|:---:|
| Voir le tableau de bord | ✓ | ✓ | ✓ | ✓ | ✓ |
| Consulter les élèves | ✓ | ✓ | ✓ | ✓ | ✓ |
| Créer / modifier / supprimer des élèves | ✓ | ✓ | ✓ | — | — |
| Consulter le personnel | ✓ | ✓ | ✓ | ✓ | — |
| Gérer le personnel | ✓ | ✓ | — | — | — |
| Consulter les classes et matières | ✓ | ✓ | ✓ | — | ✓ |
| Gérer les années, niveaux et classes | ✓ | ✓ | — | — | — |
| Saisir les notes et bulletins | ✓ | ✓ | — | — | ✓ |
| Consulter les présences | ✓ | ✓ | ✓ | — | ✓ |
| Saisir les présences et justifications | ✓ | ✓ | ✓ | — | ✓ |
| Consulter les finances | ✓ | ✓ | ✓ | ✓ | — |
| Encaisser et gérer les dépenses | ✓ | ✓ | — | ✓ | — |
| Consulter l’emploi du temps | ✓ | ✓ | ✓ | — | ✓ |
| Gérer l’emploi du temps | ✓ | ✓ | — | — | — |
| Consulter la discipline | ✓ | ✓ | ✓ | — | ✓ |
| Enregistrer incidents et sanctions | ✓ | ✓ | — | — | ✓ |
| Générer des documents | ✓ | ✓ | ✓ | ✓ | ✓ |
| Voir les paramètres de l’établissement | ✓ | ✓ | — | — | — |
| Modifier les paramètres | ✓ | ✓ | — | — | — |
| Gérer les utilisateurs | ✓ | — | — | — | — |

Le **super-administrateur** ne possède par défaut aucune permission scolaire : son menu est limité à la plateforme et les écrans scolaires répondent « Accès non autorisé ».

### Conséquences dans l’interface

- Un bouton d’action non autorisé est **grisé**.
- Une page entière non autorisée affiche « Accès non autorisé ».
- Les boutons de création, modification et suppression sont masqués ou désactivés selon le droit (`…view` ou `…manage`).

---

## 4. Tableau de bord

**Accès :** permission « Voir le tableau de bord ».

### En-tête

- Message d’accueil personnalisé (« Bonjour », « Bon après-midi » ou « Bonsoir ») et date du jour.
- **« Actualiser »** : recharge toutes les données du tableau de bord.
- **« Gérer les élèves »** : ouvre la liste des élèves.

### Indicateurs

Quatre cartes :

1. **Élèves inscrits** : nombre total, nombre de classes, nombre d’enseignants et évolution du mois.
2. **Recettes du mois** : paiements encaissés sur le mois.
3. **Solde du mois** : recettes moins dépenses, avec le montant des dépenses.
4. **Impayés à recouvrer** : solde restant dû et taux de recouvrement.

### Graphiques et listes

- **« Évolution des inscriptions »** : nouveaux élèves sur les 6 derniers mois.
- **« Répartition par cycle »** : effectifs et capacités des classes, avec le lien **« Voir la structure académique »**.
- **« Recettes et dépenses »** : flux financiers des 6 derniers mois.
- **« Alertes & suivi »** : chaque alerte est cliquable et ouvre l’écran concerné. Sans alerte, un message « Aucune alerte » s’affiche.
- **« Activités récentes »** : dernières opérations enregistrées avec date et auteur.
- **« Répartition des paiements »** : encaissements par mode de paiement.
- **« Meilleurs élèves »** : classement par moyenne ; un clic ouvre la fiche de l’élève.
- **« Assiduité globale »** : taux de présence sur 30 jours, avec le bouton **« Détail »** vers les présences.

Le tableau de bord ne dispose pas de filtre : il reflète l’établissement et l’année en cours.

---

## 5. Élèves

**Accès :** permission « Consulter les élèves ».

### En-tête

- **« Exporter »** : télécharge un fichier Excel des élèves **filtrés** (matricule, nom, prénom, sexe, naissance, classe, statut, parent, téléphone, inscription). Si aucun élève ne correspond aux filtres, un message d’erreur s’affiche.
- **« Importer »** : ouvre la fenêtre d’import (si vous avez le droit de gérer les élèves).
- **« Nouvel élève »** : ouvre le formulaire d’inscription (si autorisé).

### Bandeau de synthèse

Badges : nombre total de dossiers, élèves actifs, filles, garçons.
Bouton **« Actualiser »** à droite.

### Filtres

- Recherche par nom, prénom, matricule, parent ou téléphone.
- Filtre « Toutes les classes ».
- Filtre « Tous les statuts » : Actif, Inactif, Transféré, Diplômé.
- Filtre « Tous les sexes » : Masculin, Féminin.
- Pagination : 10, 20, 50 ou 100 lignes par page ; navigation par pages et flèches précédent/suivant.

### Tableau

Colonnes : Élève (avatar, nom, matricule, sexe), Classe, Parent / tuteur, Statut, Inscription, Actions.

Actions par ligne :

| Bouton | Effet |
|---|---|
| Icône œil / clic sur la ligne | Ouvre la **fiche élève**. |
| Icône flèches « Changer de classe » | Ouvre le transfert de classe. |
| Icône crayon « Modifier » | Ouvre le formulaire prérempli. |
| Icône corbeille « Supprimer » | Demande confirmation puis supprime le dossier. |

La confirmation annonce la suppression du dossier, de ses notes, de ses présences et de ses faits disciplinaires. **L’historique financier (factures, paiements, reçus, réductions, échéanciers) est conservé** pour rester consultable. L’action est irréversible.

### Formulaire d’inscription / modification

Titre : « Inscrire un nouvel élève » ou « Modifier le dossier élève ».

**Identité**

- Prénom (obligatoire), Nom (obligatoire), Sexe.
- Date de naissance, Lieu de naissance, Groupe sanguin.
- Classe (obligatoire).
- Statut : Actif, Inactif, Transféré, Diplômé.
- Date d’inscription.
- Adresse de l’élève.

**Parent / tuteur**

- Nom complet (obligatoire), Lien avec l’élève.
- Téléphone, E-mail, Adresse du parent.

**Santé et suivi**

- Allergies / précautions.
- Observations internes.

**Boutons**

- **« Annuler »**.
- **« Inscrire l’élève »** ou **« Enregistrer les modifications »**.

À la création, le matricule est généré automatiquement et les frais applicables peuvent être facturés automatiquement selon la configuration.

### Import d’élèves

Fenêtre « Importer des élèves ».

- **« Télécharger le modèle »** : exporte un fichier Excel avec les colonnes recommandées : Prénom, Nom, Sexe, Date de naissance, Lieu de naissance, Classe, Parent, Téléphone, Email, Adresse, Groupe sanguin.
- Zone de dépôt : clic ou glisser-déposer un fichier `.xlsx`, `.xls` ou `.csv`.
- **« Changer de fichier »** : réinitialise la sélection.
- Aperçu des 5 premières lignes (Prénom, Nom, Sexe, Classe, Parent, Téléphone).
- **« Importer N ligne(s) »** : lance l’import.
- **« Fermer »** : ferme la fenêtre.
- Le résultat affiche le nombre d’élèves créés et le nombre de lignes ignorées faute d’informations suffisantes.
- Les élèves dont la classe n’est pas reconnue sont importés sans affectation.

Volume conseillé : jusqu’à 5 000 lignes.

### Changer de classe

Fenêtre « Changer de classe » :

- rappel de la classe actuelle ;
- sélection « Nouvelle classe » (les autres classes uniquement) ;
- **« Annuler »** ;
- **« Confirmer le transfert »**.

Le changement est enregistré dans l’historique scolaire. Aucune note ni facture existante n’est modifiée.

---

## 6. Fiche élève

**Accès :** clic sur un élève ou recherche globale.

### En-tête

- Fil d’Ariane « Élèves / Nom Prénom » avec retour à la liste.
- Avatar, nom, prénom, statut, matricule, classe, âge.
- **« Changer de classe »** et **« Modifier »** (si droit de gestion).
- Quatre indicateurs : moyenne générale, taux de présence, solde financier, nombre de faits disciplinaires.

### Onglets

Les onglets affichés dépendent des permissions : « Informations », « Scolarité & notes », « Finance », « Présences », « Discipline », « Historique ».

#### Informations

- **Identité** : naissance, lieu, sexe, adresse, date d’inscription, matricule.
- **Parent / tuteur** : nom, lien, téléphone, e-mail, adresse, bouton **« Générer un document »** vers la page Documents.
- **Scolarité actuelle** : classe, salle, professeur principal, effectif.
- **Santé & observations** : groupe sanguin, allergies, observations.

#### Scolarité & notes

- Cartes par trimestre : moyenne, mention, rang, taux de présence, coefficients.
- **« Voir le bulletin »** : ouvre le bulletin de l’élève pour le trimestre.
- Tableau « Détail des matières » : matière, coefficient, moyenne, appréciation.
- Si aucun trimestre n’est configuré : message « Aucun trimestre disponible ».

#### Finance

- Année scolaire affichée.
- **« Réinscrire »** : ouvre la réinscription (droit de gestion des élèves requis).
- **« Encaisser »** : ouvre la page Paiements.
- Quatre indicateurs : net facturé (et réductions), total payé (et taux), solde restant (et prochaine échéance), dont en retard.
- **Factures** : intitulé, échéance, montant, payé, solde, statut.
- **Paiements** : date, reçu, facture, mode, montant ; bouton **« Caisse »** vers les paiements.
- **Échéancier** : tranche, échéance, montant, solde, statut.
- **Réductions** : type, valeur, motif, validité.
- Si la permission financière est absente, l’onglet n’est pas affiché.

#### Présences

- Compteurs : présences, absences, retards, justifiées, taux.
- Tableau des derniers relevés : date, statut, minutes de retard, justification et auteur.

#### Discipline

- Tableau des faits : date, type, motif, gravité, suite donnée, statut du dossier (ouvert/traité).
- Message « Aucun fait disciplinaire » si vide.

#### Historique

- Parcours des années précédentes et transferts.
- Message « Aucun antécédent » si vide.

### Réinscription

Fenêtre « Réinscrire l’élève » :

- « Année scolaire » (obligatoire) ;
- « Classe » (facultatif ; « Conserver / non affecté ») ;
- **« Annuler »** ;
- **« Réinscrire »**.

La réinscription applique les tarifs de la nouvelle année et génère les factures correspondantes. Elle est **idempotente** : les factures déjà générées pour cette année ne sont pas dupliquées.

---

## 7. Personnel

**Accès :** permission « Consulter le personnel ».

### En-tête

- **« Actualiser »**.
- **« Ajouter un membre »** (si droit de gestion).

### Indicateurs

Effectif total, enseignants actifs, classes couvertes, masse salariale mensuelle du personnel actif.

### Filtres et tableau

- Recherche par nom, matricule ou e-mail.
- Filtre par fonction : Enseignant, Directeur, Secrétaire, Comptable, Surveillant, Bibliothécaire, Autre.
- Filtre par statut : Actif / Inactif.
- Pagination 10/20/50/100.

Colonnes : membre (nom, matricule, fonction, matières), contact (téléphone, e-mail), contrat (type, date d’embauche), salaire, statut, actions.

Actions : **« Modifier »** (crayon) et **« Retirer »** (corbeille, avec confirmation).

### Formulaire du personnel

Titre « Ajouter un membre du personnel » ou « Modifier la fiche personnel ».

- Prénom, Nom (obligatoires), Sexe.
- Fonction.
- E-mail et Téléphone (obligatoires).
- Adresse.
- Date d’embauche, Type de contrat, Salaire mensuel (FCFA).
- Statut : Actif / Inactif.
- Diplôme / qualification.
- **« Annuler »**, puis **« Ajouter le membre »** ou **« Enregistrer »**.

---

## 8. Académique

**Accès :** permission « Consulter les classes et matières ».

### En-tête

- **« Actualiser »**.
- Bouton contextuel selon l’onglet : **« Nouvelle classe »**, **« Nouvelle matière »**, **« Nouveau niveau »** ou **« Nouveau trimestre »**.

### Indicateurs

Classes, matières, niveaux, enseignants actifs.

### Onglets

#### Classes

- Sélecteur d’année scolaire (année active indiquée).
- Tableau : classe (niveau et salle), professeur principal, effectif (avec barre de capacité), scolarité annuelle, actions.
- **« Modifier »** et **« Supprimer »** (si droit de gestion).
- Suppression impossible si des données sont rattachées.

#### Matières

- Tableau : matière (nom, code), coefficient, niveaux concernés, actions.
- **« Modifier »** et **« Supprimer »**.

#### Niveaux

- Tableau : niveau, cycle (Primaire, Collège, Lycée), nombre de classes, nombre de matières, actions.
- **« Modifier »** et **« Supprimer »**.

#### Années & trimestres

Colonne gauche : années scolaires.

- **« Ajouter »** une année.
- Chaque carte d’année affiche le nom, les dates, le badge « Active » et les actions :
  - **« Activer »** (si l’année n’est pas active) ;
  - **« Modifier »** ;
  - **« Supprimer »**.
- Cliquer sur une carte sélectionne l’année et filtre les trimestres.

Colonne droite : trimestres de l’année sélectionnée.

- **« Nouveau trimestre »**.
- Tableau : trimestre, période, statut « Planifié », actions Modifier / Supprimer.
- Message « Aucun trimestre » si vide.

### Formulaires académiques

**Année scolaire**

- Libellé (ex. `2026-2027`), date de début, date de fin.
- Interrupteur « Année active » (une seule année active à la fois).
- **« Annuler »**, **« Enregistrer »**.

**Trimestre**

- Libellé, année scolaire, début, fin, ordre (1 à 6).

**Niveau**

- Nom du niveau, cycle, ordre.

**Classe**

- Nom de la classe (liste de noms suggérés ou saisie libre), niveau, année scolaire.
- Professeur principal, salle, capacité, frais de scolarité annuels (FCFA).
- **« Annuler »**, **« Enregistrer »**.

**Matière**

- Nom, code, coefficient (1 à 10), niveaux auxquels la matière s’applique.

---

## 9. Saisie des notes

**Accès :** permission « Saisir les notes et bulletins ».

### En-tête

- Lien **« Bulletins »** vers la page des bulletins.
- **« Enregistrer »** (ou **« Enregistrer les notes »** en bas de tableau).

### Filtres

- Classe.
- Trimestre.
- Matière (filtrée selon le niveau de la classe, avec coefficient affiché).

### Indicateurs

- Nombre d’élèves dans la classe.
- Nombre de notes saisies sur le total attendu.
- Moyenne de la matière.

### Tableau de saisie

Colonnes : Élève (avatar, nom, matricule), Devoir /20, Composition /20, Moyenne matière.

- Chaque note accepte une valeur entre **0 et 20** (pas de 0,25).
- Une note inférieure à 10 est signalée en rouge.
- Laisser un champ vide **supprime** la note existante à l’enregistrement.
- La composition est pondérée **×2** dans la moyenne de la matière.
- Sans droit de gestion, les champs sont désactivés et le badge indique « Lecture seule ».

### Enregistrement et erreurs

- Une note non numérique affiche une erreur avec le nom de l’élève et le type d’évaluation.
- Une note hors 0–20 est refusée.
- Le message de succès indique le nombre de notes enregistrées et la classe.

---

## 10. Classements

**Accès :** permission « Consulter les classes et matières ».

### En-tête

- **« Exporter Excel »** : exporte le classement (rang, élève, matricule, classe, trimestre, moyenne, mention, décision). Désactivé si aucun résultat.

### Filtres

- Classe.
- Trimestre.

### Indicateurs

- Moyenne de la classe et nombre d’élèves évalués.
- Meilleure moyenne et nom du premier.
- Taux de réussite (élèves ≥ 10/20).
- Période sélectionnée.

### Podium et tableau

- Podium des 3 premiers (avatar, rang, mention, moyenne).
- Tableau : rang, élève, moyenne, mention, décision (Admis / Insuffisant / Non évalué), action œil vers la fiche élève.
- Si aucune note : message « Aucun résultat ».

---

## 11. Bulletins scolaires

**Accès :** permission « Consulter les classes et matières ».

### En-tête

- **« Toute la classe »** : retire la sélection individuelle et affiche tous les bulletins de la classe. Désactivé si aucun élève n’est sélectionné.
- **« Imprimer »** : ouvre l’impression du navigateur. Désactivé si aucun bulletin n’est disponible.

### Filtres

- Classe.
- Trimestre.
- Élève : « Toute la classe (N) » ou un élève précis.

Un bandeau indique la classe, le trimestre, la moyenne de la sélection et, le cas échéant, le matricule de l’élève.

### Contenu d’un bulletin

- En-tête de l’établissement (logo ou initiales, nom, adresse, contacts, devise).
- Mention « Bulletin de notes », année et trimestre.
- Identité de l’élève (nom, matricule, classe).
- Détail des matières, moyennes, coefficients, appréciations.
- Moyenne générale, rang, effectif, absences, mention.
- Pied de page défini dans les paramètres d’impression.

Chaque bulletin est paginé séparément à l’impression. L’enregistrement en PDF se fait via la boîte de dialogue d’impression du navigateur (« Enregistrer au format PDF »).

---

## 12. Présences

**Accès :** permission « Consulter les présences ».

### En-tête

- Onglet « Appel du jour » : **« Enregistrer l’appel »** (désactivé sans droit de saisie).
- Onglet « Historique » : **« Réinitialiser »** les filtres.

### Onglets

#### Appel du jour

- Sélecteur de classe.
- Date de l’appel (pas de date future).
- Taux de présence.
- Cartes : présents, absents, retards, justifiés.
- Liste d’appel : avatar, nom, matricule, quatre boutons de statut **Présent / Absent / Retard / Justifié**.
- Si « Retard » : champ « minutes » (1 à 240).
- Si « Justifié » : champ « Motif du justificatif ».
- **« Enregistrer l’appel »** enregistre la session complète.
- Sans élèves actifs : message « Aucun élève actif ».

#### Historique

Filtres : recherche élève/matricule, classe, statut, date de début, date de fin.

Tableau : date, élève, classe, statut, retard, justificatif, actions.

- Action **« Justifier »** (bouclier) sur une ligne non justifiée.
- Fenêtre « Justifier une absence » : champ « Motif du justificatif » (obligatoire), **« Annuler »**, **« Enregistrer le justificatif »**.
- Le motif et l’auteur sont conservés dans l’historique et sur la fiche élève.

---

## 13. Emploi du temps

**Accès :** permission « Consulter l’emploi du temps ».

### En-tête

- **« Actualiser »**.
- **« Nouveau créneau »** (si droit de gestion ; désactivé sans classe ou sans matière).

### Sélection et synthèse

- Sélecteur de classe.
- Badges : nombre de créneaux, salle de la classe, nombre de matières.

### Grille hebdomadaire

- Colonnes : horaire, lundi à vendredi.
- Chaque cours affiche matière, enseignant et salle.
- Au survol d’un cours, deux actions apparaissent : **« Modifier »** (crayon) et **« Supprimer »** (corbeille).
- Sans créneaux : « Aucun créneau défini » avec **« Ajouter un cours »**.

### Fenêtre de créneau

- Jour, salle, heure de début, heure de fin (obligatoires).
- Matière (obligatoire).
- Enseignant (obligatoire).
- **« Annuler »**, **« Enregistrer »**.

Les conflits d’enseignant, de salle ou de classe sont bloqués par le serveur avec un message explicite.

---

## 14. Discipline

**Accès :** permission « Consulter la discipline ».

### En-tête

- **« Actualiser »** (réinitialise la recherche).
- **« Nouveau fait »** (si droit de gestion ; désactivé sans élève).

### Filtres

- Recherche par élève, fait ou description.
- Classe.
- Type : Incident, Sanction, Observation.
- Suivi : Ouvert / Traité.

### Tableau

Colonnes : élève, date, type, fait (catégorie et description), gravité, suivi, actions.

Actions (si droit de gestion) :

- **« Marquer comme traité »** ou **« Réouvrir »** (icône coche) ;
- **« Modifier »** ;
- **« Supprimer »** avec confirmation.

### Formulaire

- Élève (obligatoire), date.
- Type : Incident, Sanction, Observation.
- Gravité : Faible, Moyenne, Élevée.
- Statut : Ouvert / Traité.
- Catégorie / motif (avec suggestions selon le type).
- Description des faits.
- Décision / action.
- **« Annuler »**, **« Enregistrer »**.

---

## 15. Finances

**Accès :** permission « Consulter les finances ». Les actions d’écriture nécessitent « Encaisser et gérer les dépenses ».

### Sous-navigation

Le menu Finances contient :

1. Tableau de bord
2. Facturation
3. Paiements
4. Reçus
5. Dettes
6. Tarification
7. Échéanciers
8. Réductions
9. Dépenses
10. Caisse
11. Rapports

### Règles financières visibles

- Une facture **émise ne se modifie jamais** rétroactivement.
- Un paiement **ne se supprime jamais** : il s’annule avec un motif, reste dans l’historique et les soldes sont recalculés.
- Une facture peut être partiellement payée ; une facture partiellement payée dont l’échéance est dépassée est incluse dans le filtre « En retard ».
- Les montants sont recalculés à partir des opérations, jamais saisis manuellement comme solde.
- Les annulations (facture, paiement, échéancier) exigent un **motif**.

---

### 15.1 Tableau de bord financier

#### En-tête

- **« Générer la facturation »** : génère les factures des élèves inscrits selon les tarifs de l’année sélectionnée. Un message indique le nombre de factures et d’élèves. Les doublons sont évités.
- **« Facture individuelle »** : ouvre la création d’une facture pour un élève.
- **« Encaisser »** : ouvre la fenêtre de paiement.

#### Filtres

Année, trimestre, mois (12 derniers mois), niveau, classe, catégorie. Choisir un trimestre efface le mois, et inversement.

#### Indicateurs

Total facturé, total encaissé (avec taux de recouvrement), restant à recouvrer (et nombre d’élèves), retards, réductions accordées, recettes du jour (et du mois), dépenses, solde financier (encaissements − dépenses).

#### Graphiques et tableaux

- Évolution des recettes et dépenses sur 12 mois.
- Modes de paiement.
- État des factures par statut.
- Recouvrement par classe avec lien **« Dettes »**.
- Derniers encaissements avec lien **« Tous les paiements »**.
- Journal financier (dernières opérations).
- Facturation par catégorie.
- Derniers reçus.

---

### 15.2 Facturation

#### En-tête

- **« Exporter »** : Excel des factures affichées (élève, matricule, classe, facture, catégorie, échéance, brut, réduction, net, payé, solde, statut).
- **« Nouvelle facture »** : facture individuelle.

#### Indicateurs

Facturé net, encaissé, solde restant, réductions.

#### Filtres

Recherche (élève, matricule, facture), année, niveau, classe, statut (Brouillon, Émise, Partiellement payée, Payée, En retard, Annulée).

#### Actions par facture

| Action | Condition | Effet |
|---|---|---|
| Icône imprimante « Imprimer / PDF » | Toujours | Ouvre la facture dans une fenêtre d’impression. |
| Icône avion « Émettre la facture » | Facture en brouillon et droit de gestion | Passe la facture de brouillon à émise. |
| **« Encaisser »** | Facture avec solde | Ouvre le paiement prérempli pour cette facture. |
| Icône croix « Annuler » | Facture en brouillon et droit de gestion | Ouvre la fenêtre d’annulation avec motif obligatoire. |

#### Facture individuelle

Fenêtre « Nouvelle facture individuelle » :

- Élève (obligatoire), année scolaire (obligatoire), catégorie (facultative).
- Intitulé (obligatoire).
- Lignes de facture : désignation et montant ; bouton d’ajout de ligne ; bouton de retrait (une ligne minimum).
- Réduction (FCFA).
- Échéance.
- Statut initial : « Émise immédiatement » ou « Brouillon ».
- **« Annuler »**, **« Créer la facture »**.

Le total net est calculé à partir des lignes moins la réduction.

---

### 15.3 Paiements et encaissements

#### En-tête

- **« Exporter »** : Excel des paiements (reçu, date, élève, matricule, classe, imputations, mode, montant, statut, motif d’annulation).
- **« Encaisser un paiement »**.

#### Indicateurs

Paiements valides, total encaissé, encaissé aujourd’hui, paiements annulés (conservés pour audit).

#### Filtres

Recherche (élève, reçu, matricule), mode de paiement, date « Du », date « Au ».

#### Actions par paiement

- **« Imprimer le reçu »**.
- **« Annuler le paiement »** (si non annulé et droit de gestion) : ouvre une fenêtre avec motif obligatoire.

#### Fenêtre d’encaissement

- Élève (obligatoire).
- Liste des **factures ouvertes** avec case à cocher, intitulé, échéance, reste à payer, badge « En retard ».
- Bouton **« Tout régler »** : sélectionne toutes les factures ouvertes.
- Montant ajustable par facture (maximum = solde de la facture).
- Mode de paiement : Espèces, Mobile money, Virement bancaire, Chèque, Autre moyen.
- Si « Autre moyen » : champ « Précisez le moyen » obligatoire.
- Date du paiement (obligatoire).
- Note.
- **« Annuler »**, **« Encaisser »**.

Un paiement peut couvrir **plusieurs factures**. Un reçu unique est généré. Le total saisi ne peut pas dépasser le total des soldes sélectionnés ; le serveur refuse le trop-perçu.

---

### 15.4 Reçus

#### En-tête

- **« Exporter »** : Excel des reçus (reçu, date, élève, matricule, classe, mode, montant, encaissé par). Désactivé si vide.

#### Indicateurs

Reçus émis, montant total, année scolaire.

#### Filtres

Recherche, mode de paiement, date « Du », date « Au ».

#### Tableau

Colonnes : reçu, date, élève, classe, mode, montant, encaissé par, action.

- **« Imprimer / PDF »** : imprime le reçu.
- Les reçus annulés ne figurent pas sur cette page.

---

### 15.5 Dettes et recouvrement

#### En-tête

- **« Exporter »** : Excel des dettes (élève, matricule, classe, responsable, téléphone, facture, échéance, jours de retard, net, payé, solde).

#### Indicateurs

Encours filtré, total dettes, dont échu, élèves concernés.

#### Tranches d’ancienneté

Cartes cliquables (par ex. non échu, 1–30 jours, 31–60 jours, etc.) : un clic filtre les dettes sur la tranche ; un second clic retire le filtre.

#### Filtres

Recherche (élève, matricule, responsable), année, niveau, classe.

#### Actions par ligne

- **« Relancer »** : ouvre la fenêtre de relance.
- **« Encaisser »** : ouvre le paiement prérempli pour la facture.

#### Fenêtre de relance

- Canal : Appel téléphonique, SMS, E-mail, Courrier, WhatsApp.
- Date (affichée, non modifiable).
- Message (obligatoire, prérempli, modifiable).
- **« Annuler »**, **« Enregistrer la relance »**.

L’historique des relances (date, canal, message, émetteur) est conservé sous le tableau.

---

### 15.6 Tarification

Trois onglets : « Tarifs standards », « Tarifs individuels », « Catégories ».

#### Indicateurs

Tarifs standards actifs, somme des tarifs actifs, tarifs individuels, somme des tarifs individuels.

#### Barre de filtres

- Recherche (tarif, élève ou catégorie selon l’onglet).
- Année scolaire pour les deux premiers onglets.
- Onglet Catégories : aucun filtre d’année ; un texte indique le nombre de catégories actives et rappelle que les inactives ne sont plus proposées à la création d’un tarif.

#### Tarifs standards

Tableau : tarif (intitulé et catégorie), portée (niveau · classe), montant, périodicité, échéances, première échéance, statut, actions Modifier / Supprimer.

Suppression : « Ce tarif ne sera plus appliqué aux prochaines générations. Les factures déjà émises restent intactes. »

#### Tarifs individuels

Tableau : élève (nom, matricule), tarif, montant, périodicité, échéances, première échéance, obligatoire, actions Modifier / Supprimer.

Suppression : les factures déjà émises restent conservées.

#### Catégories

Tableau : catégorie (nom, description), périodicité par défaut, nombre de tarifs associés, statut actif/inactif, actions Modifier / Supprimer.

- Le bouton d’en-tête devient **« Nouvelle catégorie »**.
- La suppression est refusée si un tarif utilise la catégorie ; il faut alors la désactiver.
- Les catégories inactives ne sont plus proposées lors de la création d’un tarif, mais restent visibles pour un tarif existant.

#### Formulaire de tarif

Titre « Nouveau tarif standard », « Nouveau tarif individuel » ou « Modifier le tarif ».

- Élève (tarif individuel uniquement, obligatoire).
- Catégorie (obligatoire ; seules les catégories actives sont proposées).
- Année scolaire (obligatoire).
- Niveau et classe (tarif standard uniquement ; vide = tous niveaux / toutes classes).
- Intitulé (obligatoire).
- Montant (FCFA).
- Périodicité : Paiement unique, Mensuel, Trimestriel, Annuel.
- Nombre d’échéances (valeur par défaut selon la périodicité).
- Première échéance.
- Obligatoire : Facultatif / Obligatoire.
- Statut du tarif (tarif standard) : Actif / Inactif.
- En modification : case **« Appliquer ce changement aux factures impayées de l’année »**. Les factures impayées sont annulées puis régénérées ; les factures payées ou partiellement payées ne sont jamais modifiées.
- **« Annuler »**, **« Enregistrer »**.

La création d’un tarif individuel génère immédiatement les factures correspondantes.

#### Formulaire de catégorie

- Nom (obligatoire).
- Périodicité par défaut.
- Statut (en modification) : Active / Inactive.
- Description.
- **« Annuler »**, **« Enregistrer »**.

---

### 15.7 Échéanciers

#### En-tête

- **« Nouvel échéancier »** (droit de gestion).

#### Indicateurs

Échéanciers actifs, montant échelonné, déjà payé, reste à payer.

#### Filtres

Recherche (élève, libellé), année, statut (Actif, Terminé, Annulé).

#### Actions par échéancier

- Icône œil **« Voir les tranches »** : ouvre le détail.
- Icône interdiction **« Annuler l’échéancier »** (si actif et droit de gestion).

#### Détail

Liste des tranches : numéro, libellé, montant, échéance, facture liée, payé, solde, statut. Le motif d’annulation s’affiche si l’échéancier est annulé. Bouton **« Fermer »**.

#### Nouvel échéancier

- Élève (obligatoire), année scolaire (obligatoire).
- Liste des **factures ouvertes** : cocher celles à rééchelonner. Les factures déjà partiellement payées sont désactivées avec la mention « déjà partiellement payée, non rééchelonnable ».
- Nombre de tranches (1 à 24).
- Première échéance.
- Libellé (facultatif).
- Note.
- **« Annuler »**, **« Créer l’échéancier »**.

Les factures sélectionnées sont annulées de façon traçable et remplacées par les tranches.

#### Annulation d’un échéancier

Fenêtre avec motif obligatoire. Les tranches non payées sont annulées. Le bouton de confirmation dépend du contexte (« Annuler l’échéancier »).

---

### 15.8 Réductions et bourses

#### En-tête

- **« Exporter »** : Excel des réductions filtrées (élève, matricule, type, valeur, catégorie, motif, validité, accordée par).
- **« Accorder une réduction »** (droit de gestion).

#### Indicateurs

Réductions accordées, réductions en pourcentage, bourses/exonérations, réductions en montant.

#### Filtres

Recherche (élève, matricule, motif), année scolaire.

#### Tableau

Colonnes : élève, type, valeur, catégorie, motif, validité, accordée par, action Supprimer (avec confirmation).

#### Formulaire de réduction

- Élève (obligatoire), année scolaire (obligatoire).
- Catégorie (facultative ; vide = toutes les catégories).
- Type : Pourcentage, Montant fixe, Bourse, Exonération.
- Valeur : pourcentage ou montant ; désactivée pour une bourse/exonération (prise en charge à 100 %).
- Valide à partir du, Valide jusqu’au (vide = sans limite).
- Motif (obligatoire).
- Case **« Annuler et régénérer immédiatement les factures impayées concernées »** (cochée par défaut). Les factures partiellement ou totalement payées ne sont pas touchées.
- **« Annuler »**, **« Accorder »**.

---

### 15.9 Dépenses

#### En-tête

- **« Exporter »** : Excel des dépenses (date, libellé, catégorie, montant, mode, enregistrée par, note).
- **« Nouvelle dépense »** (droit de gestion).

#### Indicateurs

Dépenses de la période, dépenses du mois, nombre d’opérations, catégories utilisées.

#### Filtres

Recherche (libellé, catégorie), catégorie, date « Du », date « Au ».

Catégories disponibles : Salaires, Fournitures, Entretien, Transport, Électricité et eau, Loyer, Cantine, Équipement, Autres.

#### Actions par dépense

- **« Modifier »**.
- **« Supprimer »** avec confirmation.

#### Formulaire de dépense

- Libellé (obligatoire), catégorie (obligatoire).
- Montant (FCFA, obligatoire), date (obligatoire).
- Mode de règlement : Espèces, Mobile money, Virement bancaire, Chèque, Autre moyen.
- Note / justificatif.
- **« Annuler »**, **« Enregistrer »**.

---

### 15.10 Caisse

#### En-tête

- Sélecteur d’année (« Toutes les années » ou une année).

#### Indicateurs

Entrées du jour, sorties du jour, solde de caisse, restant à recouvrer.

#### Contenu

- Répartition des encaissements par mode de paiement.
- Derniers encaissements (total de la période).
- Dernières dépenses (total de la période).

La page est consultative : les encaissements et dépenses se créent depuis leurs pages dédiées.

---

### 15.11 Rapports financiers

#### En-tête

- **« Imprimer »** : impression de la page.
- **« Exporter »** : Excel de la synthèse (facturé net, réductions, encaissé, restant dû, dont échu, taux de recouvrement, dépenses, solde, nombre de factures, nombre d’élèves).

#### Filtres

Année, trimestre, mois (le trimestre et le mois s’excluent), niveau, classe, catégorie.

#### Indicateurs

Facturé net (nombre de factures), encaissé (taux), restant dû (dont échu), solde de trésorerie (dépenses).

#### Tableaux

- Recettes et dépenses par mois.
- Facturation par catégorie.
- Facturation par classe.
- Statuts des factures.
- Modes de paiement.
- Dépenses par catégorie.

Une période explicite (« Du … au … ») et un badge d’année sont affichés.

---

## 16. Documents

**Accès :** permission « Générer des documents ».

### En-tête

- **« Imprimer le document »** : lance l’impression du document affiché. Désactivé si aucun élément n’est sélectionnable.

### Onglets

1. **« Certificat »** : sélection d’un élève ; atteste son inscription pour l’année active.
2. **« Reçu »** (si permission financière) : sélection d’un paiement ; justificatif numéroté.
3. **« Liste »** : sélection d’une classe ; liste nominative des élèves actifs.

### Aperçu

L’aperçu reprend l’en-tête (pays, type, nom, en-tête personnalisé, adresse, ville, téléphone), le contenu du document, la date, la signature (Directeur ou Comptable) et le pied de page défini dans les paramètres d’impression.

Le document est imprimé ou enregistré en PDF via la boîte de dialogue du navigateur.

---

## 17. Paramètres

**Accès :** permission « Voir les paramètres de l’établissement ».

### 17.1 Établissement

#### En-tête

- **« Enregistrer »** (droit de modification).

#### Sections

**Identité de l’établissement**

- Nom complet (obligatoire), Sigle / nom court (obligatoire).
- Type d’établissement.
- Devise / slogan.

**Coordonnées**

- Adresse, Ville, Pays, Téléphone, E-mail, Site web.

**Direction & préférences**

- Directeur / Proviseur.
- Devise monétaire.
- Format de date : JJ/MM/AAAA, MM/JJ/AAAA ou AAAA-MM-JJ.

L’affichage du logo sur les documents se règle dans « Paramètres → Impression ».

**Sauvegarde des données**

- **« Exporter la base »** : télécharge une sauvegarde JSON (`eduflow-sauvegarde-AAAA-MM-JJ.json`).
- **« Importer une sauvegarde »** : ouvre un fichier JSON après confirmation ; les données actuelles sont remplacées.
- **« Réinitialiser »** : efface toutes les données du serveur sauf le compte administrateur, après confirmation.
- Ces trois actions sont réservées aux détenteurs de la permission « Gérer les utilisateurs ».

### 17.2 Utilisateurs

**Accès :** permission « Gérer les utilisateurs ».

#### En-tête

- **« Nouvel utilisateur »**.

#### Bandeau

Badges : nombre total, comptes actifs, administrateurs.

#### Filtres

Recherche (nom, identifiant, e-mail), rôle, **« Réinitialiser »**.

#### Tableau

Colonnes : utilisateur, identifiant, rôle, contact, statut, dernière connexion, actions Modifier / Supprimer.

#### Formulaire

- Nom complet (obligatoire).
- Identifiant (obligatoire, utilisé pour la connexion).
- Rôle : Administrateur, Directeur, Secrétaire, Comptable, Enseignant.
- E-mail (obligatoire), Téléphone.
- Mot de passe (obligatoire à la création ; facultatif en modification, au moins 8 caractères).
- Case « Compte actif (autorisé à se connecter) ».
- **« Annuler »**, **« Créer le compte »** ou **« Enregistrer »**.

La suppression d’un compte est confirmée. Votre propre compte ne peut pas être supprimé : le serveur renvoie « Impossible de supprimer votre propre compte. »

### 17.3 Rôles & permissions

**Accès :** permission « Modifier les paramètres ».

#### En-tête

- **« Droits par défaut »** : restaure la matrice par défaut du rôle sélectionné, après confirmation.
- **« Enregistrer »**.

#### Cartes de rôles

Cinq cartes : Administrateur, Directeur, Secrétaire, Comptable, Enseignant, avec le nombre de permissions accordées. Un clic sélectionne le rôle.

#### Matrice

Les permissions sont regroupées par domaine (Général, Élèves, Personnel, Académique, Vie scolaire, Finances, Documents, Paramètres). Chaque permission possède une case à cocher, son libellé et sa clé technique.

Un avertissement s’affiche pour le rôle Administrateur : retirer le dernier droit d’administration peut bloquer l’accès aux paramètres.

Le super-administrateur n’est pas modifiable depuis cette page.

### 17.4 Impression

**Accès :** permission « Voir les paramètres de l’établissement ».

#### En-tête

- **« Enregistrer »** (droit de modification).

#### Champs

- En-tête des documents.
- Pied de page.
- Format du papier : A4 ou A5.
- URL du logo.
- Interrupteur « Afficher le logo sur les documents ».

#### Aperçu

Aperçu simplifié de l’en-tête et du pied de page avec le logo, les coordonnées et un exemple de document.

---

## 18. Plateforme : établissements

**Accès :** super-administrateur uniquement.

### En-tête

- **« Nouvel établissement »**.

### Bandeau

Badges : nombre d’établissements, établissements actifs, total d’élèves, total d’administrateurs.
Mention « Connecté en tant que … ».

### Cartes d’établissement

Chaque carte affiche :

- nom, code, badge Actif/Désactivé ;
- ville/pays et type ;
- statistiques : élèves, classes, personnel ;
- liste des administrateurs (3 premiers, puis « +N autre(s) ») ;
- date de création ;
- bouton **« Ajouter un admin »** ;
- icône **Power** pour désactiver ou réactiver l’établissement, avec confirmation.

La désactivation empêche les comptes de l’établissement de se connecter sans supprimer les données.

### Nouvel établissement

Fenêtre « Nouvel établissement » :

**Établissement**

- Nom (obligatoire), code unique (obligatoire), type.
- Ville, pays, adresse.
- Téléphone, e-mail, directeur/proviseur.

**Compte administrateur**

- Nom complet (obligatoire), identifiant de connexion (obligatoire).
- E-mail, téléphone.
- Mot de passe initial (obligatoire, au moins 8 caractères).

**Boutons** : **« Annuler »**, **« Créer l’établissement »**.

### Ajouter un administrateur

Fenêtre « Ajouter un administrateur » :

- Nom complet, identifiant, mot de passe initial (obligatoires).
- E-mail, téléphone.
- **« Annuler »**, **« Créer le compte »**.

Le compte créé est automatiquement limité aux données de l’établissement concerné.

### Absence d’établissement

Si la plateforme ne contient aucun établissement, un écran vide propose **« Créer un établissement »**.

---

## 19. Parcours types

### 19.1 Première mise en service

1. Se connecter avec le compte super-administrateur initial (`admin` / `admin123`).
2. Changer immédiatement le mot de passe via le menu du profil.
3. Créer un établissement et son premier compte administrateur.
4. Se déconnecter, puis se connecter avec le compte administrateur de l’établissement.
5. Renseigner « Paramètres → Établissement » et « Paramètres → Impression ».
6. Configurer l’année scolaire active, les trimestres, niveaux, classes et matières.
7. Créer les catégories de frais et la grille tarifaire.
8. Ajouter ou importer les élèves.
9. Générer la facturation, puis encaisser les paiements.

### 19.2 Inscrire un élève

1. « Élèves » → **« Nouvel élève »**.
2. Remplir l’identité, la classe, le parent/tuteur, puis enregistrer.
3. Le matricule est généré et les frais applicables peuvent être facturés automatiquement.
4. Vérifier la fiche élève, onglet « Finance ».

### 19.3 Encaisser un paiement

1. « Finances → Paiements » → **« Encaisser un paiement »**.
2. Choisir l’élève.
3. Cocher une ou plusieurs factures, ajuster les montants ou cliquer sur **« Tout régler »**.
4. Choisir le mode, la date, ajouter une note.
5. Valider : un reçu unique est généré et les soldes sont recalculés.

### 19.4 Facturer des frais supplémentaires

1. « Finances → Facturation » → **« Nouvelle facture »**.
2. Choisir l’élève, l’année, la catégorie.
3. Saisir l’intitulé et les lignes, une réduction éventuelle, l’échéance.
4. Choisir « Émise immédiatement » ou « Brouillon ».
5. Créer, puis encaisser si nécessaire.

### 19.5 Accorder une réduction ou une bourse

1. « Finances → Réductions » → **« Accorder une réduction »**.
2. Choisir l’élève, l’année, éventuellement la catégorie.
3. Choisir le type et la valeur (ou bourse/exonération à 100 %).
4. Renseigner la validité et le motif.
5. Laisser cochée la régénération des factures impayées si nécessaire.
6. Valider.

### 19.6 Rééchelonner une dette

1. « Finances → Échéanciers » → **« Nouvel échéancier »**.
2. Choisir l’élève et l’année.
3. Cocher uniquement les factures non payées.
4. Indiquer le nombre de tranches, la première échéance, un libellé.
5. Créer : les factures initiales sont annulées et remplacées par les tranches.

### 19.7 Relancer un impayé

1. « Finances → Dettes ».
2. Filtrer éventuellement par ancienneté, classe ou élève.
3. Cliquer sur **« Relancer »** sur la ligne concernée.
4. Choisir le canal, adapter le message, enregistrer.
5. La relance est conservée dans l’historique.

### 19.8 Clôturer une journée / un mois

1. Vérifier « Finances → Caisse » (entrées, sorties, solde).
2. Enregistrer les dépenses du jour dans « Dépenses ».
3. Contrôler « Paiements » et les reçus émis.
4. Consulter « Rapports » pour la synthèse et exporter si nécessaire.

### 19.9 Saisir les notes et éditer les bulletins

1. « Académique → Saisie des notes ».
2. Choisir classe, trimestre et matière.
3. Saisir les devoirs et compositions (0–20), puis **« Enregistrer les notes »**.
4. Consulter « Classements » pour le rang.
5. Ouvrir « Bulletins », choisir classe/trimestre/élève, puis **« Imprimer »**.

### 19.10 Faire l’appel

1. « Présences → Appel du jour ».
2. Choisir la classe et la date.
3. Sélectionner Présent/Absent/Retard/Justifié pour chaque élève.
4. Préciser les minutes de retard ou le motif de justification.
5. **« Enregistrer l’appel »**.

---

## 20. Règles métier importantes

### Facturation

- Une facture **émise** est figée dans l’interface : elle ne peut plus être modifiée. Une facture en **brouillon** peut être annulée avec un motif ; l’annulation est tracée. Une facture déjà payée ne peut pas être annulée avant l’annulation du paiement.
- Une facture **brouillon** peut être émise ; tant qu’elle reste brouillon, elle n’est pas une facture émise.
- Les statuts affichés sont : Brouillon, Émise, Partiellement payée, Payée, En retard, Annulée.
- Une facture partiellement payée en retard reste identifiable via le filtre « En retard ».
- La génération évite les doublons : relancer la génération ne recrée pas une facture déjà existante pour le même élève, la même année et le même tarif.
- La réinscription est idempotente : elle ne duplique pas les factures déjà générées pour l’année.

### Paiements

- Un paiement ne peut jamais être supprimé.
- L’annulation d’un paiement exige un motif et reste visible dans l’historique.
- Les soldes des factures sont recalculés après annulation.
- Un paiement peut couvrir plusieurs factures ; un reçu unique est émis.
- Le montant encaissé ne peut pas dépasser le solde des factures sélectionnées.

### Tarifs et réductions

- Modifier un tarif ne modifie jamais les factures déjà payées. Avec l’option « Appliquer ce changement aux factures impayées de l’année », les factures impayées de l’année sont annulées puis régénérées.
- Cette option ne touche jamais les factures payées ou partiellement payées.
- Une réduction s’applique à la génération des factures. La régénération des factures impayées est possible via la case dédiée.
- Une bourse ou une exonération prend en charge 100 % du montant concerné.
- Une catégorie utilisée par un tarif ne peut pas être supprimée ; elle doit être désactivée.

### Échéanciers

- Un échéancier remplace des factures **non payées** par des tranches.
- Une facture partiellement payée ne peut pas être rééchelonnée.
- L’annulation d’un échéancier annule les tranches non payées et conserve la trace du motif.

### Suppressions et intégrité

- Les suppressions d’années, niveaux, classes, matières, catégories, tarifs, élèves, membres du personnel, utilisateurs, dépenses et faits disciplinaires demandent une confirmation.
- Le serveur refuse une suppression lorsque des données liées l’empêchent (par exemple une classe contenant des élèves) et renvoie un message explicite.
- La suppression d’un élève supprime son dossier, ses notes, ses présences et ses faits disciplinaires ; **l’historique financier est conservé** (factures, paiements, reçus, réductions, échéanciers).

### Sécurité et isolation

- Chaque établissement ne voit que ses propres données.
- Le super-administrateur gère les établissements mais n’accède pas aux écrans scolaires.
- Les permissions sont vérifiées côté interface **et** côté serveur.
- Toute opération d’écriture recharge automatiquement les écrans concernés.

### Impression et PDF

- L’application ne génère pas de fichier PDF directement : elle ouvre la fenêtre d’impression du navigateur, où l’on choisit « Enregistrer au format PDF ».
- L’en-tête, le pied de page, le logo et le format A4/A5 proviennent des paramètres d’impression.

---

## 21. Dépannage

| Problème | Cause probable | Solution |
|---|---|---|
| « Serveur EDUFLOW injoignable » | API arrêtée ou réseau coupé | Vérifier le serveur, puis « Vérifier maintenant » dans le menu de connexion. Les écritures restent indisponibles tant que le serveur ne répond pas. |
| « Accès non autorisé » | Permission absente pour le rôle | Demander à un administrateur d’ajuster le rôle dans « Rôles & permissions ». |
| Boutons grisés | Droit de consultation seulement | Le rôle doit disposer de la permission de gestion correspondante. |
| Aucun établissement | Plateforme vide | Se connecter en super-administrateur et créer un établissement. |
| Aucune classe / aucun élève | Configuration incomplète | Créer les niveaux et classes, puis inscrire ou importer les élèves. |
| Aucune catégorie dans le formulaire de tarif | Aucune catégorie active | Créer une catégorie dans « Tarification → Catégories ». |
| Aucune facture générée | Pas de tarif actif applicable, mauvaise année ou aucun élève affecté | Vérifier les tarifs, l’année et les classes des élèves. |
| Suppression refusée | Données rattachées | Désactiver l’élément ou supprimer d’abord les données liées. |
| Impossible de rééchelonner | Facture partiellement payée | L’échéancier n’accepte que les factures totalement impayées. |
| Reçu introuvable | Paiement annulé | Les reçus annulés sont exclus de la page Reçus ; consulter l’historique des paiements. |
| Impression sans logo | Option désactivée ou URL vide | Vérifier « Paramètres → Impression ». |
| PDF souhaité | Aucun export PDF direct | Dans la boîte d’impression, choisir « Enregistrer au format PDF ». |

---

## 22. Lexique

| Terme | Définition |
|---|---|
| **Année active** | Année scolaire utilisée par défaut pour les écrans et les opérations courantes. Une seule année peut être active. |
| **Trimestre** | Période d’évaluation rattachée à une année scolaire. |
| **Niveau** | Étape du cursus (CP1, 6ème, Terminale). Les classes et matières s’y rattachent. |
| **Classe** | Groupe d’élèves d’un niveau pour une année donnée. |
| **Catégorie de frais** | Famille de frais (scolarité, cantine, transport…). |
| **Tarif standard** | Tarif appliqué à un niveau et/ou une classe. |
| **Tarif individuel** | Tarif propre à un élève. |
| **Facture** | Document de facturation avec lignes, réduction, net, échéance et statut. |
| **Brouillon** | Facture créée mais non émise ; elle n’est pas encore due. |
| **Émise** | Facture validée et figée. |
| **Partiellement payée** | Facture dont une partie du net a été encaissée. |
| **En retard** | Facture dont l’échéance est dépassée et dont le solde reste dû. |
| **Allocation** | Répartition d’un paiement sur une ou plusieurs factures. |
| **Reçu** | Justificatif numéroté généré par un paiement. |
| **Échéancier** | Plan de fractionnement de dettes non payées en tranches. |
| **Réduction** | Pourcentage, montant fixe, bourse ou exonération accordé à un élève. |
| **Relance** | Trace d’un contact auprès du responsable pour un impayé. |
| **Solde** | Montant restant dû après paiements et annulations. |
| **Taux de recouvrement** | Part du facturé effectivement encaissée. |
| **Journal financier** | Historique des opérations financières (création, émission, paiement, annulation, dépense…). |
| **Permission** | Droit élémentaire attribué à un rôle (`finance.view`, `students.manage`, etc.). |

---

*Fin du guide utilisateur EDUFLOW.*
