# Kotoba Nikki

## GitHub Pages

Dans Settings → Pages, choisir Deploy from a branch, main, / (root). Le site utilise des chemins relatifs. Aucune compilation nécessaire. Les images des mangas sont servies par Pages. Vérifier les droits de diffusion avant activation. Le site et ses fichiers peuvent être publics même si le dépôt est privé. La connexion à Supabase protège la progression, pas le contenu du site.

## Progression sur Supabase

1. Créer un projet Supabase personnel. Dans SQL Editor, exécuter supabase.sql. La table kotoba_progress conserve une sauvegarde par utilisateur. Les politiques RLS limitent la lecture et les modifications au propriétaire.
2. Dans Authentication → Users, créer un utilisateur avec adresse e-mail et mot de passe, confirmé. Pour un usage personnel, désactiver les inscriptions ouvertes. Aucun formulaire d’inscription dans l’application.
3. Depuis Connect ou Settings → API Keys, copier la Project URL et la clé publique sb_publishable_… dans les champs url et key de config.js. URL sans barre finale. Ne jamais utiliser de clé secrète, service_role ou mot de passe dans le dépôt. Laisser KOTOBA_PAGES vide.
4. Si tu as déjà travaillé hors ligne, exporter ta sauvegarde depuis les réglages de l’ancienne version puis l’importer dans les réglages du site avant la première connexion. Un changement de domaine ne transfère pas le stockage du navigateur.
5. Ouvrir le nuage sur le premier appareil, se connecter, attendre « À jour ». La première connexion envoie la progression locale si le compte ne contient aucune sauvegarde. Sur le deuxième appareil, se connecter avec le même compte et choisir « Charger le cloud » si les versions diffèrent.

## Utilisation

Le site conserve une copie locale sous kotoba-nikki-v1. La session Supabase reste dans l’onglet et survit à un rechargement. Se reconnecter en ouvrant un nouvel onglet. Utiliser uniquement des appareils personnels. La déconnexion ne supprime pas les données locales. La synchronisation comprend les notes, les préférences, les imports, les lectures et les révisions. Une sauvegarde remplace l’ensemble des données, sans fusion. Synchroniser avant de changer d’appareil et vérifier le statut. En cas de divergence, une copie de secours de la version remplacée est proposée au téléchargement.

En l’absence de configuration ou de réseau, le stockage local continue à fonctionner. Pour tester en local, lancer python -m http.server 8017 et ouvrir http://localhost:8017/.