# Backend - Famille Sidibé

## Configuration de la base de données

### 1. Installation des dépendances
```bash
npm install
```

### 2. Configuration MongoDB

Assurez-vous que MongoDB est installé et en cours d'exécution sur votre machine.

### 3. Initialisation de la base de données

Pour créer la base de données et ajouter des données de test :

```bash
npm run init-db
```

Cette commande va :
- Créer la base de données `famille-sidibe`
- Créer les collections nécessaires
- Ajouter des données de test (membres de famille, utilisateurs, événements, etc.)

### 4. Démarrage du serveur

```bash
npm start
```

ou en mode développement :

```bash
npm run dev
```

## Base de données

### URL de connexion MongoDB Compass
```
mongodb://localhost:27017/famille-sidibe
```

### Collections créées
- `users` - Utilisateurs de l'application
- `familymembers` - Membres de la famille
- `events` - Événements familiaux
- `photos` - Photos de famille
- `documents` - Documents partagés
- `messages` - Messages entre membres
- `familyrelationships` - Relations familiales

### Comptes de test créés

#### Administrateurs
- **Email:** mamadou.sidibe@email.com
- **Mot de passe:** password123
- **Rôle:** Admin

- **Email:** aminata.sidibe@email.com
- **Mot de passe:** password123
- **Rôle:** Admin

#### Membres
- **Email:** ibrahim.sidibe@email.com
- **Mot de passe:** password123
- **Rôle:** Membre

- **Email:** fatou.sidibe@email.com
- **Mot de passe:** password123
- **Rôle:** Membre

## Structure de la famille Sidibé

### Membres de la famille
1. **Mamadou Sidibé** - Père, Chef de famille (Bamako, Mali)
2. **Aminata Sidibé** - Mère, Mère de famille (Bamako, Mali)
3. **Ibrahim Sidibé** - Fils aîné (Dakar, Sénégal)
4. **Fatou Sidibé** - Fille (Abidjan, Côte d'Ivoire)
5. **Ousmane Sidibé** - Fils cadet (Bamako, Mali)
6. **Aïssata Sidibé** - Fille cadette (Conakry, Guinée)

### Événements créés
- Anniversaire de Mamadou (15 mars 2024)
- Réunion familiale annuelle (20 avril 2024)
- Mariage de Fatou (12 juin 2024)

### Documents partagés
- Arbre généalogique Sidibé
- Photos historiques
- Recettes traditionnelles

## API Endpoints

### Authentification
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/user` - Informations utilisateur
- `PUT /api/auth/profile` - Mise à jour profil

### Membres de famille
- `GET /api/members` - Liste des membres
- `POST /api/members` - Ajouter un membre
- `PUT /api/members/:id` - Modifier un membre
- `DELETE /api/members/:id` - Supprimer un membre

### Événements
- `GET /api/events` - Liste des événements
- `POST /api/events` - Créer un événement
- `PUT /api/events/:id` - Modifier un événement
- `DELETE /api/events/:id` - Supprimer un événement

### Photos
- `GET /api/photos` - Liste des photos
- `POST /api/photos` - Uploader une photo
- `DELETE /api/photos/:id` - Supprimer une photo

### Documents
- `GET /api/documents` - Liste des documents
- `POST /api/documents` - Uploader un document
- `DELETE /api/documents/:id` - Supprimer un document

### Messages
- `GET /api/messages` - Liste des messages
- `POST /api/messages` - Envoyer un message
- `DELETE /api/messages/:id` - Supprimer un message

### Généalogie
- `GET /api/genealogy/tree` - Arbre généalogique
- `GET /api/genealogy/stats` - Statistiques familiales

## Variables d'environnement

Créez un fichier `.env` à la racine du projet :

```env
# Configuration de la base de données MongoDB
MONGODB_URI=mongodb://localhost:27017/famille-sidibe

# Configuration du serveur
PORT=5002
NODE_ENV=development

# Configuration JWT
JWT_SECRET=famille_sidibe_secret_key_2024

# Configuration des uploads
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
```

## Ports utilisés

- **Backend API:** http://localhost:5002
- **Frontend:** http://localhost:3000 (ou port par défaut)
- **MongoDB:** mongodb://localhost:27017

## Dépendances principales

- **Express.js** - Framework web
- **MongoDB/Mongoose** - Base de données
- **JWT** - Authentification
- **bcryptjs** - Hashage des mots de passe
- **multer** - Upload de fichiers
- **cors** - Cross-Origin Resource Sharing
- **helmet** - Sécurité
- **express-rate-limit** - Limitation de débit 