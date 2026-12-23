# Passerelle sécurisée Gym Library → Google Sheets

Ce code ajoute des lignes à l'onglet **Historique** uniquement après validation du mot de passe personnel. Aucun mot de passe ni hash n'est inclus dans le dépôt.

## Installation unique

1. Ouvre le classeur Google Sheets utilisé par Gym Library.
2. **Extensions → Apps Script**.
3. Remplace le contenu de `Code.gs` par le contenu de ce fichier.
4. Enregistre.
5. Sélectionne `setupPersonalPassword` dans la liste des fonctions et clique sur **Exécuter**.
6. Accepte les autorisations Google, puis choisis un mot de passe d'au moins 12 caractères dans la fenêtre du tableur.
7. **Déployer → Nouveau déploiement → Application Web**.
8. Choisis **Exécuter en tant que : Moi** et **Qui a accès : Tout le monde**. Le script ne permet aucune écriture sans le mot de passe valide.
9. Déploie et copie l'URL qui se termine par `/exec`. Elle sera à renseigner dans l'application.

## Protections intégrées

- Mot de passe stocké sous forme de hash salé dans les propriétés privées du script.
- Blocage temporaire de 15 minutes après cinq mots de passe erronés.
- Verrouillage des écritures simultanées.
- Identifiant unique de séance pour empêcher un double ajout lors d'une nouvelle tentative.
- Écriture uniquement en ajout de lignes après les données existantes.

Ne saisis jamais ton mot de passe dans le code ou dans GitHub.
