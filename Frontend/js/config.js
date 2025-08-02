// Configuration globale de l'application
const CONFIG = {
  // URL de l'API backend
  API_BASE_URL: "https://ton-backend-vercel.vercel.app/api", // Remplace par l'URL Vercel de ton backend

  // Endpoints de l'API
  ENDPOINTS: {
    // Authentification
    AUTH: {
      LOGIN: "/auth/login",
      REGISTER: "/auth/register",
      USER: "/auth/user",
      PROFILE: "/auth/profile",
      CHANGE_PASSWORD: "/auth/change-password",
    },

    // Membres de la famille
    MEMBERS: {
      LIST: "/members",
      CREATE: "/members",
      GET: "/members",
      UPDATE: "/members",
      DELETE: "/members",
      STATS: "/members/stats",
      UPLOAD_PHOTO: "/members",
    },

    // Événements
    EVENTS: {
      LIST: "/events",
      CREATE: "/events",
      GET: "/events",
      UPDATE: "/events",
      DELETE: "/events",
      STATS: "/events/stats",
      ATTEND: "/events",
    },

    // Photos
    PHOTOS: {
      LIST: "/photos",
      CREATE: "/photos",
      GET: "/photos",
      UPDATE: "/photos",
      DELETE: "/photos",
      STATS: "/photos/stats",
      ALBUMS: "/photos/albums",
      LIKE: "/photos",
    },

    // Documents
    DOCUMENTS: {
      LIST: "/documents",
      CREATE: "/documents",
      GET: "/documents",
      UPDATE: "/documents",
      DELETE: "/documents",
      STATS: "/documents/stats",
      DOWNLOAD: "/documents",
    },

    // Messages
    MESSAGES: {
      LIST: "/messages",
      CREATE: "/messages",
      GET: "/messages",
      UPDATE: "/messages",
      DELETE: "/messages",
      STATS: "/messages/stats",
      REPLY: "/messages",
      READ: "/messages",
    },

    // Généalogie
    GENEALOGY: {
      TREE: "/genealogy/tree",
      STATS: "/genealogy/stats",
      RELATIONSHIP: "/genealogy/relationship",
      RELATIVES: "/genealogy/member",
    },
  },

  // Configuration des tokens
  TOKEN_KEY: "famille_sidibe_token",
  USER_KEY: "famille_sidibe_user",

  // Configuration des uploads
  UPLOAD: {
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/gif"],
    ALLOWED_DOCUMENT_TYPES: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ],
  },

  // Messages de l'application
  MESSAGES: {
    SUCCESS: {
      LOGIN: "Connexion réussie !",
      REGISTER: "Inscription réussie !",
      MEMBER_CREATED: "Membre ajouté avec succès !",
      MEMBER_UPDATED: "Membre modifié avec succès !",
      MEMBER_DELETED: "Membre supprimé avec succès !",
      EVENT_CREATED: "Événement créé avec succès !",
      PHOTO_UPLOADED: "Photo uploadée avec succès !",
      DOCUMENT_UPLOADED: "Document uploadé avec succès !",
      MESSAGE_SENT: "Message envoyé avec succès !",
    },
    ERROR: {
      NETWORK: "Erreur de connexion. Vérifiez votre connexion internet.",
      UNAUTHORIZED: "Session expirée. Veuillez vous reconnecter.",
      FORBIDDEN: "Vous n'avez pas les permissions nécessaires.",
      NOT_FOUND: "Ressource non trouvée.",
      VALIDATION: "Données invalides. Vérifiez vos informations.",
      SERVER: "Erreur serveur. Veuillez réessayer plus tard.",
      FILE_SIZE: "Fichier trop volumineux. Taille maximale : 10MB",
      FILE_TYPE: "Type de fichier non autorisé.",
    },
  },

  // Configuration de pagination
  PAGINATION: {
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 50,
  },

  // Configuration des notifications
  NOTIFICATION: {
    DURATION: 5000, // 5 secondes
    POSITION: "top-right",
  },
}

// Utilitaires pour l'API
const ApiUtils = {
  // Construire l'URL complète
  buildUrl: (endpoint, params = {}) => {
    let url = CONFIG.API_BASE_URL + endpoint

    // Ajouter les paramètres de requête
    const queryParams = new URLSearchParams()
    Object.keys(params).forEach((key) => {
      if (params[key] !== null && params[key] !== undefined) {
        queryParams.append(key, params[key])
      }
    })

    const queryString = queryParams.toString()
    if (queryString) {
      url += "?" + queryString
    }

    return url
  },

  // Obtenir les headers par défaut
  getHeaders: (includeAuth = true) => {
    const headers = {
      "Content-Type": "application/json",
    }

    if (includeAuth) {
      const token = localStorage.getItem(CONFIG.TOKEN_KEY)
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }
    }

    return headers
  },

  // Obtenir les headers pour upload de fichiers
  getUploadHeaders: () => {
    const headers = {}
    const token = localStorage.getItem(CONFIG.TOKEN_KEY)
    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }
    return headers
  },

  // Gérer les erreurs de l'API
  handleApiError: (error, response = null) => {
    console.error("API Error:", error)

    if (!response) {
      return CONFIG.MESSAGES.ERROR.NETWORK
    }

    switch (response.status) {
      case 401:
        // Session expirée, rediriger vers la page de connexion
        localStorage.removeItem(CONFIG.TOKEN_KEY)
        localStorage.removeItem(CONFIG.USER_KEY)
        window.location.href = "auth.html"
        return CONFIG.MESSAGES.ERROR.UNAUTHORIZED

      case 403:
        return CONFIG.MESSAGES.ERROR.FORBIDDEN

      case 404:
        return CONFIG.MESSAGES.ERROR.NOT_FOUND

      case 400:
        return CONFIG.MESSAGES.ERROR.VALIDATION

      case 500:
      default:
        return CONFIG.MESSAGES.ERROR.SERVER
    }
  },
}

// Utilitaires pour le stockage local
const StorageUtils = {
  // Sauvegarder le token
  saveToken: (token) => {
    localStorage.setItem(CONFIG.TOKEN_KEY, token)
  },

  // Obtenir le token
  getToken: () => {
    return localStorage.getItem(CONFIG.TOKEN_KEY)
  },

  // Supprimer le token
  removeToken: () => {
    localStorage.removeItem(CONFIG.TOKEN_KEY)
  },

  // Sauvegarder les données utilisateur
  saveUser: (user) => {
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(user))
  },

  // Obtenir les données utilisateur
  getUser: () => {
    const userData = localStorage.getItem(CONFIG.USER_KEY)
    return userData ? JSON.parse(userData) : null
  },

  // Supprimer les données utilisateur
  removeUser: () => {
    localStorage.removeItem(CONFIG.USER_KEY)
  },

  // Vérifier si l'utilisateur est connecté
  isLoggedIn: () => {
    return !!localStorage.getItem(CONFIG.TOKEN_KEY)
  },

  // Déconnexion complète
  logout: () => {
    localStorage.removeItem(CONFIG.TOKEN_KEY)
    localStorage.removeItem(CONFIG.USER_KEY)
    window.location.href = "auth.html"
  },
}

// Utilitaires pour les notifications
const NotificationUtils = {
  // Afficher une notification de succès
  showSuccess: (message) => {
    NotificationUtils.show(message, "success")
  },

  // Afficher une notification d'erreur
  showError: (message) => {
    NotificationUtils.show(message, "error")
  },

  // Afficher une notification d'information
  showInfo: (message) => {
    NotificationUtils.show(message, "info")
  },

  // Afficher une notification
  show: (message, type = "info") => {
    // Créer l'élément de notification
    const notification = document.createElement("div")
    notification.className = `notification notification-${type}`
    notification.innerHTML = `
      <div class="notification-content">
        <i class="fas fa-${NotificationUtils.getIcon(type)}"></i>
        <span>${message}</span>
        <button class="notification-close">&times;</button>
      </div>
    `

    // Ajouter au DOM
    document.body.appendChild(notification)

    // Animer l'apparition
    setTimeout(() => {
      notification.classList.add("show")
    }, 100)

    // Gérer la fermeture
    const closeBtn = notification.querySelector(".notification-close")
    closeBtn.addEventListener("click", () => {
      NotificationUtils.hide(notification)
    })

    // Auto-fermeture
    setTimeout(() => {
      NotificationUtils.hide(notification)
    }, CONFIG.NOTIFICATION.DURATION)
  },

  // Masquer une notification
  hide: (notification) => {
    notification.classList.remove("show")
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification)
      }
    }, 300)
  },

  // Obtenir l'icône selon le type
  getIcon: (type) => {
    switch (type) {
      case "success":
        return "check-circle"
      case "error":
        return "exclamation-circle"
      case "warning":
        return "exclamation-triangle"
      case "info":
      default:
        return "info-circle"
    }
  },
}

// Utilitaires pour la validation
const ValidationUtils = {
  // Valider un email
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  },

  // Valider un mot de passe
  isValidPassword: (password) => {
    return password && password.length >= 6
  },

  // Valider un numéro de téléphone
  isValidPhone: (phone) => {
    const phoneRegex = /^[+]?[0-9\s\-$$$$]{10,}$/
    return phoneRegex.test(phone)
  },

  // Valider la taille d'un fichier
  isValidFileSize: (file) => {
    return file.size <= CONFIG.UPLOAD.MAX_FILE_SIZE
  },

  // Valider le type d'un fichier image
  isValidImageType: (file) => {
    return CONFIG.UPLOAD.ALLOWED_IMAGE_TYPES.includes(file.type)
  },

  // Valider le type d'un fichier document
  isValidDocumentType: (file) => {
    return CONFIG.UPLOAD.ALLOWED_DOCUMENT_TYPES.includes(file.type)
  },
}

// Utilitaires pour le formatage
const FormatUtils = {
  // Formater une date
  formatDate: (dateString, options = {}) => {
    const date = new Date(dateString)
    const defaultOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    }

    return date.toLocaleDateString("fr-FR", { ...defaultOptions, ...options })
  },

  // Formater une heure
  formatTime: (timeString) => {
    if (!timeString) return ""
    return timeString.substring(0, 5) // HH:MM
  },

  // Formater la taille d'un fichier
  formatFileSize: (bytes) => {
    if (bytes === 0) return "0 Bytes"

    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  },

  // Capitaliser la première lettre
  capitalize: (str) => {
    return str.charAt(0).toUpperCase() + str.slice(1)
  },

  // Tronquer un texte
  truncate: (str, length = 100) => {
    if (str.length <= length) return str
    return str.substring(0, length) + "..."
  },
}

// Exporter la configuration globale
window.CONFIG = CONFIG
window.ApiUtils = ApiUtils
window.StorageUtils = StorageUtils
window.NotificationUtils = NotificationUtils
window.ValidationUtils = ValidationUtils
window.FormatUtils = FormatUtils
