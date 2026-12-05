# Mini-bibliothèque universitaire (BiblioPrêt)

## CONTEXTE
- Livres physiques : les emprunts se font uniquement sur place, au guichet, par double scan QR (d'abord l'exemplaire, puis la carte étudiante) avec saisie/recherche de secours au clavier.
- AUCUNE réservation, AUCUNE file ni liste d'attente.
- Priorité : le gestionnaire saisit le moins possible (scan caméra `jsQR`, import CSV, recherche ISBN, remplissage en lot Google Books, rappels groupés via messagerie).

## RÔLES & AUTHENTIFICATION
- **Gestionnaire** : connexion simple via la modale « Connexion Gestionnaire » (`admin`, `1234`, champ vide ou bouton « Accès rapide immédiat (Démo) »).
- **Étudiant** : accède à l'application via une authentification Google réelle (`signInWithPopup` Firebase Auth, aucun mot de passe géré par l'application), puis consulte le catalogue en lecture seule et son historique d'emprunts.
- **Domaines e-mail autorisés** :
  - **Par défaut, les adresses Google `@gmail.com` (ainsi que `@googlemail.com`) sont acceptées.**
  - Le gestionnaire peut modifier les domaines autorisés dans **Réglages** (`@gmail.com`, `@gmail.com, @usmba.ac.ma`, `@usmba.ac.ma`, tout domaine personnalisé séparé par des virgules, ou `*` pour autoriser tous les comptes Google).
  - Tout compte Google n'appartenant pas au(x) domaine(s) configuré(s) est immédiatement déconnecté avec un message d'erreur explicite indiquant le domaine attendu.
  - Si le domaine d'hébergement n'est pas autorisé dans Firebase Authentication (`auth/unauthorized-domain`), l'écran d'accueil affiche un guide avec copie directe du nom de domaine à ajouter dans la console Firebase.
  - Lors d'une connexion Google réussie, si l'étudiant n'existe pas encore dans la liste des adhérents, `ensureStudentAdherent` lui crée automatiquement une fiche `actif` (`ETU-XXX`, valable jusqu'au `31/08` de l'année universitaire en cours).

## DONNÉES & PERSISTANCE
- **Ouvrage** : `isbn`, `titre`, `auteur`, `editeur`, `anneeEdition`, `categorie` (10 disciplines), `cote`, `pagination`, `resume` (résumés détaillés de 5 phrases sur les 20 ouvrages initiaux, extensibles dans l'interface), `coverUrl`, `sommaire`, `empruntable` (`false` = consultation sur place uniquement).
- **Exemplaire** : `codeQR` unique (`EX-xxxx`), `emplacement` (`tiroir`, `rangee`), `statut` (`DISPONIBLE | EMPRUNTE | PERDU`).
- **Adhérent** : `numeroEtudiant` unique (`ETU-XXX`), `nom`, `prenom`, `emailAcademique`, `filiere` (facultatif), `niveau` (facultatif), `dateInscription`, `dateExpiration` (fin d'année universitaire `YYYY-08-31`), `statut` (`actif` ou `resilie`). Pas de téléphone. La bibliothèque n'imprime pas de carte étudiante (utilisation du numéro/QR étudiant).
- **Emprunt** : `loanNumber` (`PRT-YYYY-xxxx`), `adherentId`, `exemplaireId`, `ouvrageId`, `dateEmprunt`, `dateRetourPrevue`, `dateRetourEffective`, `nbRappels`, `dateDernierRappel`, `dernierNiveauMessage`, `dernierJourRetardMessage`, `contacte`, `dateContact`, `annule`, `statut` (`en_cours | rendu | perdu`), `reclasse`, `notes`.
- **Persistance** :
  - Données métier persistées localement dans `localStorage` (`unilib_*_v8`, session étudiant `biblio_student_session`, domaine `biblio_academic_domain`), avec export JSON et réinitialisation dans **Réglages** (jeu initial : 21 ouvrages, 42 exemplaires dont 1 `PERDU`, 40 adhérents, 21 emprunts, 12 notifications).
  - Firebase Auth + Firestore (`users/{userId}` pour les profils authentifiés, `ouvrages/{ouvrageId}` pour la synchronisation des couvertures locales).

## RÈGLES MÉTIER
1. **Adhérents (import CSV & connexion Google)** : l'import en masse se fait par fichier CSV/TSV (séparateur `,`, `;` ou tabulation) exigeant les colonnes `Numéro d'étudiant`, `Nom`, `Prénom`, `E-mail académique` (`filiere` et `niveau` sont facultatifs ; un numéro d'étudiant vide ou une colonne obligatoire manquante rejette tout le fichier). Le numéro d'étudiant est la clé : existant = mise à jour et renouvellement au `31/08`, nouveau = création, absent de la nouvelle liste = passé au statut `resilie`. Aucune création manuelle unitaire côté gestionnaire (hors création automatique à la connexion Google étudiante).
2. **Emprunt (double scan au guichet)** : refusé avec motif affiché si l'exemplaire n'est pas `DISPONIBLE`, si l'ouvrage n'est pas `empruntable`, si l'étudiant est absent/résilié/expiré, ou s'il a au moins un emprunt en retard non restitué. Sinon : `dateRetourPrevue = dateEmprunt + 15 jours`, exemplaire `EMPRUNTE`, sans prolongation ni quota. Un emprunt peut être annulé avant la validation finale ou juste après son enregistrement (erreur de scan) : il passe à `annule: true` (jamais supprimé), l'exemplaire redevient `DISPONIBLE` et l'emprunt n'entre dans aucun calcul de retard ou de rappel.
3. **Retour (scan simple de l'exemplaire)** : toujours possible, même si l'adhérent est en retard ou résilié, sans choix d'état. Clôture l'emprunt actif éventuel (`rendu`), remet l'exemplaire à `DISPONIBLE` et affiche la consigne « Ranger : tiroir X, rangée Y » avec confirmation « Reclasser » (pour un livre lu sur place sans emprunt actif, affiche directement la consigne et « Reclasser »). Aucune notification au retour.
4. **Vie des exemplaires** : aucun dommage n'est géré. Seules actions physiques : déclarer perdu (`PERDU`) et déclarer retrouvé (`DISPONIBLE`, réversible).
5. **Retards et rappels** : calculés dynamiquement à la volée à partir de la date du jour, jamais stockés. Aucune amende ni envoi automatique. Tous les emprunts en retard (dès `J+1`) figurent dans **À traiter** ; les rappels sont regroupés par paliers (`J+1`, `J+2`, `J+3-4`, `J+5`, `J+6`, `J+7+`) et ouverts dans la messagerie du gestionnaire (`mailto:?bcc=...` par lots) avant confirmation manuelle (« Envoyé »). À partir de `J+7`, ils apparaissent également dans **À contacter** (suivi hors application).
6. **Traçabilité** : jamais de suppression physique (uniquement des statuts ou `annule`), notifications journalisées, interface entièrement en français.

## COUVERTURES & CATALOGUE
1. **Couvertures locales et distantes** :
   - Les 20 ouvrages initiaux utilisent des couvertures locales servies depuis `/covers/` (`public/covers/`), acceptées directement sans appel API externe et synchronisables avec Firestore depuis **Réglages**.
   - Lors de l'ajout manuel d'un ouvrage, le gestionnaire peut chercher par ISBN (Google Books / Open Library) ou téléverser une photo locale (redimensionnée en JPEG max 400 px).
   - `coverResolver.ts` et `BookCover.tsx` valident les URLs (`/covers/`, Firebase Storage, Google Books, `data:image/`, `blob:`), ignorent strictement `openlibrary.org` pour éviter les erreurs `OpaqueResponseBlocking`, et utilisent en dernier recours une recherche Google Books séquencée (file de 150 ms, `maxResults=5`) ou une couverture générée par discipline.
2. **Remplissage en lot** : le catalogue gestionnaire permet l'ajout en lot par recherche Google Books ou remplissage automatique multi-disciplines (jusqu'à 30 ouvrages, 5 max par discipline), avec contrôle anti-doublon ISBN et génération automatique des cotes, exemplaires (1 à 3), codes QR et emplacements. Le catalogue étudiant ne fait pas d'appel API pour la recherche en catalogue.
3. **Étiquettes & Reçus QR** : génération de planches d'étiquettes QR imprimables pour les exemplaires et ticket d'emprunt QR imprimable ; scan en direct par webcam (`jsQR`) + saisie manuelle de secours (sans import d'image QR dans les modales de scan).

## ESPACE ÉTUDIANT
- Barre supérieure : menu tiroir à gauche (**Mon historique**, **Accès Gestionnaire**, **Se déconnecter**), titre, menu utilisateur en haut à droite (**Se déconnecter**).
- Catalogue paginé (12 ouvrages par page) avec recherche multi-mots, filtres avancés (Titre, Auteur, Discipline, Tri par ordre d'ajout/titre/auteur/récence/cote ou pertinence automatique), affichage de disponibilité et d'emplacement (`Tiroir · Rangée`), et fiche détaillée avec résumé complet dépliable (« Lire la suite... / Réduire le résumé »).
- Bouton **Mon historique** listant tous les emprunts de l'étudiant connecté (titre, cote/exemplaire, date d'emprunt, date de retour ou badge de retard `J+N`).

## ESPACE GESTIONNAIRE
- Barre latérale bleu marine fixe (`>= 1280px`) / tiroir hamburger (`< 1280px`) avec : **Accueil**, **Prêts**, **Catalogue**, **Étudiants**, **Historique**, **Alertes** (avec badge rouge du nombre de retards), et en bas **Réglages** et retour vers l'**Espace Étudiant**.
- Barre supérieure fine : titre de page, date du jour, recherche globale (`Ctrl+K`), boutons **Scanner un retour** et **Scanner un emprunt**.
- **Accueil** : 4 indicateurs cliquables (Emprunts en cours, Exemplaires disponibles, Adhérents actifs, Retards à traiter) + bloc **À traiter** (max 5 lignes affichées, sélection groupée pour envoi des rappels).
- **Étudiants** : filtre par défaut sur **Ayant emprunté** (bascule vers **Tous**), tri alphabétique, pagination par 20, import CSV et fiche détaillée par étudiant.
- **Historique** : activité chronologique récente et tableau des retours avec export CSV.

