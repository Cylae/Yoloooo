# 🚀 Tracker BitTorrent Décentralisé et Sécurisé

Bienvenue sur le dépôt de notre tracker BitTorrent privé, conçu pour offrir des performances optimales et une sécurité renforcée. Développé avec Node.js, Express et better-sqlite3, cet outil assure une gestion efficace des transferts tout en garantissant l'intégrité de l'infrastructure. 🛡️

## 🌟 Fonctionnalités Clés et Architecture

L'architecture a été pensée pour répondre aux exigences des environnements à haute concurrence :

### 🏗️ Architecture et Développement
- **Framework Performant :** Basé sur Node.js et Express, le backend est optimisé pour traiter un volume important de requêtes simultanées avec une latence minimale. ⚡
- **Base de Données Robuste :** L'utilisation de `better-sqlite3` avec le mode Write-Ahead Logging (WAL) assure une exécution rapide et synchrone des transactions. 🧱
- **Décentralisation :** L'infrastructure est conçue pour garantir l'autonomie totale du tracker, éliminant ainsi les points de défaillance uniques. 🌐
- **API Extensible :** Une API structurée permet des intégrations externes facilitées, complétée par un accès sFTP sécurisé pour l'administration des fichiers. ⚙️

### 🎉 Fonctionnalités Utilisateurs
- **Suivi des Métriques :** Tableaux de bord personnalisés pour le suivi en temps réel du ratio et des statistiques de transfert. 📊
- **Système Économique :** Intégration d'un système de points (seedbonus) pour récompenser le maintien des fichiers en seed. 💰
- **Communication :** Chatbox globale intégrée pour faciliter les échanges entre les membres de la plateforme. 💬
- **Système d'Invitations :** Gestion stricte des inscriptions via un système de codes d'invitation pour maintenir la qualité de la base utilisateur. 🎟️

### 🔒 Sécurité et Anonymat
- **Révocation d'Urgence :** Fonctionnalité de réinitialisation immédiate du passkey en cas de compromission suspectée. 🚨
- **Authentification Forte (2FA) :** Authentification à deux facteurs obligatoire basée sur `otplib` pour sécuriser l'accès aux comptes. 🔐
- **Protection Contre les Menaces :** Implémentation de mesures strictes contre les attaques courantes (SQLi, XSS, CSRF, DDoS) via Helmet, Express-Rate-Limit et LRU-Cache. 🛡️
- **Confidentialité :** Politique stricte de "zéro log IP" pour préserver l'anonymat. Les mots de passe sont hachés de manière sécurisée en utilisant `argon2id`. 🕵️‍♂️

### 🛠️ Administration et Modération
- **Contrôle d'Accès Basé sur les Rôles (RBAC) :** Interface d'administration permettant une gestion granulaire des permissions utilisateurs. 🛡️
- **Outils de Gestion :** Fonctionnalités avancées pour la modération des utilisateurs et des torrents, complétées par des journaux d'audit détaillés. 👁️‍🗨️

### 🏎️ Moteur de Tracker
- **Optimisation des Requêtes :** Les index de la base de données sont optimisés pour garantir des temps de réponse minimaux lors des requêtes `announce` et `scrape`. ⚡
- **Heuristiques Anti-Triche :** Algorithmes d'empreinte comportementale pour détecter et bloquer les manipulations de ratio, l'usurpation d'identité ou l'utilisation de clients non autorisés. 🚫

---

## 🚀 Déploiement Automatisé

Un script est fourni pour simplifier le processus de déploiement initial :

1. Clonez ce dépôt.
2. Assurez-vous que le script de démarrage possède les droits d'exécution (`chmod +x start.sh`).
3. Exécutez le script :

```bash
./start.sh
```

Le script se chargera de l'installation des dépendances via `npm install` et du lancement du serveur `node server.js`.

---

## 🛠️ Déploiement Manuel

Pour un contrôle complet sur le processus d'installation, suivez ces étapes :

### 1. Prérequis
- Node.js et npm doivent être installés sur le système.

### 2. Installation des dépendances
```bash
npm install
```

### 3. Variables d'Environnement
Configurez les variables suivantes dans l'environnement ou via un fichier `.env` à la racine :
- `JWT_SECRET` : Clé cryptographique pour la signature des tokens JWT. 🔑
- `PORT` : Port d'écoute du serveur (par défaut : 3000). 🚪

### 4. Initialisation de la Base de Données
La base de données SQLite (`tracker.db`) est automatiquement provisionnée lors du premier démarrage. Un utilisateur administrateur de base (Genesis) est créé à cette occasion. 🪄

### 5. Lancement de l'Application
```bash
node server.js
```

---

## 🤝 Contribution

Les contributions pour améliorer la sécurité, les performances ou ajouter de nouvelles fonctionnalités sont appréciées.
Vous pouvez forker le dépôt, soumettre des Pull Requests ou signaler des anomalies via les issues.

## 📜 Licence

Ce projet est sous licence ISC. Faites-en bon usage ! 😉
