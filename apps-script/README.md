# Passerelle sécurisée Gym Library → Google Sheets

Ce code ajoute des lignes à l'onglet **Historique** uniquement après validation du mot de passe personnel. Aucun mot de passe ni hash n'est inclus dans le dépôt.

## Installation unique

1. Ouvre le classeur Google Sheets utilisé par Gym Library.
2. **Extensions → Apps Script**.
3. Remplace le contenu de `Code.gs` par le contenu de ce fichier.
4. Enregistre.
5. Dans `setupPersonalPassword`, remplace temporairement `A_REMPLACER` par un mot de passe personnel d'au moins 12 caractères (garde les apostrophes autour).
6. Enregistre, sélectionne `setupPersonalPassword` dans la liste des fonctions et clique sur **Exécuter**.
7. Si l'exécution se termine sans erreur, remets immédiatement la constante à `'A_REMPLACER'` et enregistre à nouveau. Le mot de passe n'est alors plus présent dans le code ; seul son hash salé reste dans les propriétés privées du script.
8. Ne partage jamais une capture ou une copie du code pendant que ton vrai mot de passe y figure.
9. **Déployer → Nouveau déploiement → Application Web**.
10. Choisis **Exécuter en tant que : Moi** et **Qui a accès : Tout le monde**. Le script ne permet aucune écriture sans le mot de passe valide.
11. Déploie et copie l'URL qui se termine par `/exec`. Elle sera à renseigner dans l'application.

## Protections intégrées

- Mot de passe stocké sous forme de hash salé dans les propriétés privées du script.
- Blocage temporaire de 15 minutes après cinq mots de passe erronés.
- Verrouillage des écritures simultanées.
- Identifiant unique de séance pour empêcher un double ajout lors d'une nouvelle tentative.
- Écriture uniquement en ajout de lignes après les données existantes.

Le mot de passe ne doit jamais être ajouté au dépôt GitHub. La saisie temporaire se fait uniquement dans ton éditeur Apps Script, puis doit être retirée juste après l'exécution.
