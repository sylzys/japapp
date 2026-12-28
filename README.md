# Kotoba Nikki sur le Web

Publier le contenu de ce dossier à la racine du site ou dans un sous-dossier. Aucune compilation nécessaire. Pour tester, lancer python -m http.server 8017 depuis ce dossier puis ouvrir http://localhost:8017/.

Les scripts sont locaux. Les images des mangas se chargent au fil de la lecture. Publier ensemble index.html et les fichiers correspondants de assets/. Pour une nouvelle livraison, utiliser la nouvelle archive dans un dossier vide et reporter la configuration personnalisée.

## Images sur Supabase Storage, en option

Pour des images destinées à être publiques, déposer le contenu de assets/pages/ à la racine du bucket public, sans renommer les fichiers. Renseigner config.js avec le préfixe commun des URL publiques, terminé par une barre oblique. Exemple à adapter à l’adresse fournie par Supabase.

    window.KOTOBA_PAGES = "https://PROJECT.supabase.co/storage/v1/object/public/kotoba-pages/";

Vérifier une couverture et une page intérieure avant de retirer assets/pages/ du déploiement. Conserver les originaux. Une chaîne vide réactive les images locales. Aucun secret ni clé de service dans le dépôt. Vérifier les autorisations de diffusion du corpus avant de le publier. Pour un usage personnel, privilégier un hébergement à accès restreint.

## Progression

Les notes, préférences et révisions restent dans le stockage local du navigateur sous kotoba-nikki-v1. Le changement de domaine, de port ou de protocole crée un autre espace de stockage. Exporter la sauvegarde depuis l’ancienne version puis l’importer dans la nouvelle. Aucun compte, transfert de progression ou accès à une base Supabase n’est activé.

Pour une lecture sans connexion, utiliser le fichier autonome Kotoba-Nikki-RWD.html livré séparément.