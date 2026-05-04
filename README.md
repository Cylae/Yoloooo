# 🚀 Tracker BitTorrent Décentralisé et Autonome 🚀

Salut tout le monde ! 👋 Bienvenue sur le repo de notre super tracker BitTorrent privé, ultra sécurisé et 100% autonome. Construit avec Node.js, Express et better-sqlite3, c'est l'outil parfait pour gérer vos transferts avec un max de performance et une sécurité de fer ! 🛡️

## 🌟 Pourquoi ce projet est génial ? (Fonctionnalités Clés)

On a mis le paquet pour vous offrir une expérience incroyable, que vous soyez admin ou utilisateur :

### 🏗️ Architecture et Développement de Fou
- **Framework Turbo :** Propulsé par Node.js et Express, notre backend est taillé pour la vitesse et peut gérer des tonnes de requêtes en même temps sans transpirer. 🏎️💨
- **Base de Données Robuste :** On utilise `better-sqlite3` avec le Write-Ahead Logging (WAL) pour une exécution ultra rapide et synchrone. C'est du solide ! 🧱
- **Décentralisation au Top :** L'infrastructure garantit que le tracker reste totalement autonome. Pas de point de défaillance unique ici ! 🌐
- **API et Connectivité Flexibles :** Une API super configurable pour vos intégrations externes, et un accès sFTP sécurisé pour les admins qui aiment gérer les fichiers en mode boss. 👔

### 🎉 Pour la Communauté et les Utilisateurs
- **Profils Personnalisés :** Suivez vos ratios et vos stats en temps réel. Devenez le roi du seed ! 👑
- **Économie Intégrée :** Gagnez des points bonus (seedbonus) et profitez d'un système économique complet. 💰
- **Espace de Discussion :** Une chatbox mondiale et des forums super bien structurés pour échanger avec la commu'. 💬
- **Inscription Sélect' :** Un système d'invitations sécurisé pour garder une communauté soudée et de qualité. 🎟️

### 🔒 Sécurité Impénétrable (On rigole pas avec ça !)
- **Bouton d'Urgence :** Révocation et réinitialisation de votre passkey en un clic si vous pensez qu'il y a eu une fuite. 🚨
- **Double Facteur (2FA) :** Authentification à deux facteurs obligatoire via `otplib` pour blinder votre compte. 🔐
- **Bouclier Anti-Vulnérabilités :** Protection absolue contre les attaques (SQLi, XSS, CSRF, DDoS) grâce à Helmet, Express-Rate-Limit et LRU-Cache. Vous êtes à l'abri ! 🛡️
- **Anonymat Garanti :** Une politique stricte de "zéro log IP". On protège votre identité. Et vos mots de passe ? Hachés avec amour par `argon2id`. 🕵️‍♂️

### 🛠️ Panneau d'Administration de Chef
- **Contrôle d'Accès (RBAC) :** Un panel puissant où vous pouvez définir qui a le droit de faire quoi. 👑
- **Outils de Modération :** Gérez les utilisateurs, modérez les torrents et consultez des logs d'audit détaillés pour tout garder sous contrôle. 👁️‍🗨️

### 🏎️ Le Moteur du Tracker (Ça pulse !)
- **Performances Extrêmes :** Un moteur ultra-rapide et économe en ressources, avec des index de base de données optimisés pour que les requêtes `announce` et `scrape` filent à la vitesse de la lumière ! ⚡
- **Anti-Triche Intransigeant :** Des algorithmes qui détectent, signalent et bloquent direct la manipulation de ratio, le spoofing ou les clients BitTorrent non autorisés. Pas de tricheurs chez nous ! 🚫👾

---

## 🚀 Installation "En Un Clic" (Trop Facile !)

Vous voulez démarrer tout de suite sans vous prendre la tête ? Utilisez notre script magique ! ✨

1. Clonez ce repo.
2. Assurez-vous d'avoir rendu le script exécutable (on l'a déjà fait normalement, mais au cas où : `chmod +x start.sh`).
3. Lancez la magie :

```bash
./start.sh
```

C'est tout ! 🎉 Le script s'occupe d'installer les dépendances (`npm install`) et de lancer le serveur (`node server.js`). Posez-vous et prenez un café ! ☕

---

## 🛠️ Configuration Manuelle (Pour les curieux)

Si vous préférez tout faire à la main (on respecte !), voici les étapes :

### 1. Prérequis
- Avoir Node.js et npm installés.

### 2. Installation des dépendances
```bash
npm install
```

### 3. Variables d'Environnement
Créez un fichier `.env` à la racine (ou définissez-les dans votre système) avec :
- `JWT_SECRET` : Votre clé secrète super complexe pour les tokens JWT. 🔑
- `PORT` : Le port sur lequel le serveur va tourner (par défaut, c'est 3000, tranquille). 🚪

### 4. Base de Données
Ne vous inquiétez pas pour ça ! La base de données SQLite (`tracker.db`) se crée toute seule comme une grande et initialise l'utilisateur "genesis" lors du premier lancement. Magique ! 🪄

### 5. Démarrage du Serveur
```bash
node server.js
```
Et boom, c'est en ligne ! 🚀

---

## 📈 Les Dernières Nouveautés (Parce qu'on s'améliore tout le temps)

- **Sécurité Boostée :** Intégration d'Argon2id pour le hashage des mots de passe. Limite de requêtes ultra-stricte avec cache LRU pour bloquer les attaques DDoS (adieu les OOM !). 🦾
- **Performances Optimisées :** Ajout de PRAGMA SQLite (WAL, clés étrangères, busy timeout) pour que le tracker carbure encore plus vite et gère plein de monde en même temps. 🏎️
- **Interface Magnifique :** Une toute nouvelle interface moderne, responsive, avec Tailwind CSS et des super graphiques Chart.js. C'est beau, c'est propre ! 🎨✨

---

## 🤝 Comment Contribuer ?

Vous adorez le projet et vous voulez nous aider ? Vous êtes les bienvenus ! 😍
N'hésitez pas à forker le repo, proposer des Pull Requests, ou ouvrir des issues si vous avez des super idées ou si vous trouvez un bug (mais il n'y en a pas, c'est sûr 😎).

## 📜 Licence

Ce projet est sous licence ISC. Faites-en bon usage ! 😉
