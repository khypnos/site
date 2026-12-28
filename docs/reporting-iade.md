# Reporting pédagogique IADE

Dans Administration → Reporting étudiants, choisir un mois et un profil infirmier actuellement actif, puis générer son PDF ou un ZIP de PDF individuels pour tous les profils admissibles. Aucun envoi automatique ; les PDF/ZIP sont produits et téléchargés dans le navigateur. Les données sont confidentielles.

## Sources et limites

- `iade_reporting_events` : événements du nouveau suivi de l'application QCM. Le suivi doit être déployé côté application ; il ne reconstitue pas le passé et peut être incomplet. Jours actifs = jours de Paris avec au moins un événement enregistré, pas nombre de connexions. QCM et QROC affichés comptent les affichages répétés ; QROC non notées. Moyenne QCM = moyenne des ratios disponibles des corrections enregistrées, non pondérée. Un mois sans événement est noté N/D ; zéro signifie aucun affichage de ce type enregistré pendant un mois ayant au moins un événement.
- Le rapport présente, parmi les 12 mois jusqu'au mois choisi, uniquement les mois avec des événements ; en leur absence, il affiche les trois derniers mois en N/D. Le graphique et le tableau suivent la même règle. Une répartition est fournie par source et par domaine.
- Vidéos : nombre de vidéos IADE actuellement marquées vues sur le catalogue IADE actuel (`videos_cache`, `watch_history`). C'est un état au moment de la génération, même pour un rapport ancien, pas une donnée historique.
- Périmètre des étudiants : `profiles.user_type = 'infirmier'` et `subscription_status = 'active'` au moment de la génération. Ce n'est pas une liste historique. Le nom est rapproché de `students` par email ; l'identifiant et l'email complètent le rapport.

## Composants et sécurité

- `admin-v2.html`, `admin-reporting-iade-v2.css`, `admin-reporting-iade-v2.js`, `iade-report-pdf-v2.js` : interface et rendu. Le logo est chargé depuis `/img/KhypnosLogo.png` et conserve ses proportions. jsPDF et JSZip sont chargés depuis cdnjs uniquement à la demande avec une empreinte SRI ; une connexion est nécessaire.
- Migration `20261228180000_iade_reporting_admin.sql` : fonctions d'agrégation en lecture, exécutables uniquement par `service_role`, non par `anon` ou `authenticated`.
- Edge Function `admin-iade-reporting` : exige un JWT valide et vérifie côté serveur l'identifiant contre `ANNALES_V2_ADMIN_USER_IDS`, comme `get-admin-access-v2`. Seuls les agrégats sont renvoyés ; aucun PDF, réponse ou texte de question n'est stocké par cette fonction.
- Les modifications du site sont sur la branche de développement et nécessitent le déploiement séparé du site. Le suivi dans `khypnos-qcm` nécessite aussi fusion et déploiement séparés ; vérifier le déploiement effectif et la mise à jour de l'application avant d'attendre des événements.
