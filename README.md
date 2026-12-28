# Kotoba Nikki · GitHub Pages et Firebase

GitHub Pages sert les fichiers à partir de main, / (root), sans compilation. Les images restent dans assets/pages. Firebase sert uniquement à la connexion et à la synchronisation de la progression. Le site et les contenus peuvent être publics même si le dépôt est privé. Vérifier les droits de diffusion avant activation.

## Configuration unique dans Firebase

1. Dans le projet japapp-6e337, ouvrir Authentication → Sign-in method. Activer E-mail/Mot de passe. Dans Users, ajouter ton compte personnel.
2. Dans Firestore Database, créer la base (default) en mode production si elle n’existe pas. Dans Rules, publier le contenu de firestore.rules. Si la base est partagée avec une autre application, intégrer uniquement le bloc kotoba_progress aux règles existantes et vérifier qu’aucune règle plus large ne donne accès à cette collection.
3. La collection kotoba_progress est créée à la première sauvegarde. Chaque compte peut lire et écrire uniquement son propre document. Aucune clé de compte de service, aucun secret GitHub et aucun Firebase Hosting nécessaires.

## Première connexion

Exporter la sauvegarde locale de l’ancienne version puis l’importer dans les réglages du site avant la première connexion. Ouvrir le nuage et coller la clé API Web depuis Paramètres du projet → Général → application Web → apiKey. Saisir l’e-mail et le mot de passe. Confirmer la première sauvegarde et attendre « À jour ». Sur un autre appareil, se connecter avec le même compte et choisir « Charger le cloud » si les versions diffèrent.

## Stockage

La clé Web est mémorisée dans le stockage local du navigateur après connexion. Elle est accessible aux scripts de la même origine et dans les requêtes Firebase. Elle ne sert pas de contrôle d’accès. La session est limitée à l’onglet. Après déconnexion, utiliser « Oublier la clé » pour l’effacer. La copie locale de la progression reste accessible sur l’appareil. Utiliser uniquement des appareils personnels.

Les notes, les préférences, les imports, les lectures et les révisions sont sauvegardés ensemble. Synchroniser avant de changer d’appareil. En cas de divergence, choisir la version à conserver. Une copie de secours est proposée avant remplacement. Au-delà de 1 000 000 octets par sauvegarde, l’app affiche une erreur et conserve la progression locale. Utiliser l’export dans les réglages pour conserver une copie indépendante.