// Import des utilitaires nécessaires
const StorageUtils = require("./StorageUtils")
const NotificationUtils = require("./NotificationUtils")
const ApiUtils = require("./ApiUtils")
const CONFIG = require("./config")

// Gestion du tableau de bord
document.addEventListener("DOMContentLoaded", () => {
  // Vérifier l'authentification
  if (!StorageUtils.isLoggedIn()) {
    window.location.href = "auth.html"
    return
  }

  // Initialiser le tableau de bord
  initializeDashboard()
  loadDashboardData()
  setupEventListeners()
})

// Initialisation du tableau de bord
function initializeDashboard() {
  // Afficher les informations utilisateur
  const user = StorageUtils.getUser()
  if (user) {
    const userNameElement = document.querySelector(".user-profile span")
    if (userNameElement) {
      userNameElement.textContent = user.name
    }
  }

  // Configurer la sidebar mobile
  setupMobileSidebar()
}

// Configuration de la sidebar mobile
function setupMobileSidebar() {
  const toggleBtn = document.getElementById("toggle-sidebar")
  const sidebar = document.querySelector(".sidebar")

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("active")
    })

    // Fermer la sidebar en cliquant à l'extérieur sur mobile
    document.addEventListener("click", (e) => {
      if (
        window.innerWidth <= 768 &&
        sidebar.classList.contains("active") &&
        !e.target.closest(".sidebar") &&
        !e.target.closest("#toggle-sidebar")
      ) {
        sidebar.classList.remove("active")
      }
    })
  }
}

// Configuration des écouteurs d'événements
function setupEventListeners() {
  // Bouton de déconnexion
  const logoutBtn = document.getElementById("logout-btn")
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      handleLogout()
    })
  }

  // Gestion du redimensionnement de la fenêtre
  window.addEventListener("resize", () => {
    const sidebar = document.querySelector(".sidebar")
    if (window.innerWidth > 768 && sidebar) {
      sidebar.classList.remove("active")
    }
  })
}

// Chargement des données du tableau de bord
async function loadDashboardData() {
  try {
    // Charger les statistiques en parallèle
    const [membersStats, eventsStats, photosStats, documentsStats] = await Promise.all([
      loadMembersStats(),
      loadEventsStats(),
      loadPhotosStats(),
      loadDocumentsStats(),
    ])

    // Mettre à jour les compteurs avec animation
    if (membersStats) {
      animateCounter("members-count", membersStats.totalMembers || 0)
    }
    if (eventsStats) {
      animateCounter("events-count", eventsStats.upcomingEvents || 0)
    }
    if (photosStats) {
      animateCounter("photos-count", photosStats.totalPhotos || 0)
    }
    if (documentsStats) {
      animateCounter("documents-count", documentsStats.totalDocuments || 0)
    }

    // Charger l'activité récente
    await loadRecentActivity()
  } catch (error) {
    console.error("Erreur lors du chargement des données:", error)
    NotificationUtils.showError("Erreur lors du chargement des données du tableau de bord")
  }
}

// Charger les statistiques des membres
async function loadMembersStats() {
  try {
    const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.MEMBERS.STATS), {
      headers: ApiUtils.getHeaders(),
    })

    if (response.ok) {
      return await response.json()
    } else {
      throw new Error("Erreur lors du chargement des statistiques des membres")
    }
  } catch (error) {
    console.error("Erreur membres stats:", error)
    return null
  }
}

// Charger les statistiques des événements
async function loadEventsStats() {
  try {
    const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.EVENTS.STATS), {
      headers: ApiUtils.getHeaders(),
    })

    if (response.ok) {
      return await response.json()
    } else {
      throw new Error("Erreur lors du chargement des statistiques des événements")
    }
  } catch (error) {
    console.error("Erreur events stats:", error)
    return null
  }
}

// Charger les statistiques des photos
async function loadPhotosStats() {
  try {
    const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.PHOTOS.STATS), {
      headers: ApiUtils.getHeaders(),
    })

    if (response.ok) {
      return await response.json()
    } else {
      throw new Error("Erreur lors du chargement des statistiques des photos")
    }
  } catch (error) {
    console.error("Erreur photos stats:", error)
    return null
  }
}

// Charger les statistiques des documents
async function loadDocumentsStats() {
  try {
    const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.DOCUMENTS.STATS), {
      headers: ApiUtils.getHeaders(),
    })

    if (response.ok) {
      return await response.json()
    } else {
      throw new Error("Erreur lors du chargement des statistiques des documents")
    }
  } catch (error) {
    console.error("Erreur documents stats:", error)
    return null
  }
}

// Charger l'activité récente
async function loadRecentActivity() {
  const activityList = document.getElementById("activity-list")
  if (!activityList) return

  try {
    // Simuler des données d'activité récente
    // Dans une vraie application, cela viendrait de l'API
    const activities = [
      {
        type: "member",
        icon: "fas fa-user-plus",
        color: "blue",
        message: "<strong>Aminata Sidibé</strong> a mis à jour son profil",
        time: "Il y a 2 heures",
      },
      {
        type: "event",
        icon: "fas fa-calendar-plus",
        color: "green",
        message: "<strong>Mamadou Sidibé</strong> a créé un nouvel événement",
        time: "Hier",
      },
      {
        type: "photo",
        icon: "fas fa-camera",
        color: "purple",
        message: "<strong>Fatou Sidibé</strong> a ajouté une nouvelle photo",
        time: "Il y a 3 jours",
      },
      {
        type: "message",
        icon: "fas fa-comment",
        color: "orange",
        message: "<strong>Ibrahim Sidibé</strong> a envoyé un message",
        time: "Il y a 1 semaine",
      },
    ]

    // Générer le HTML pour l'activité
    const activityHTML = activities
      .map(
        (activity) => `
      <div class="activity-item">
        <div class="activity-dot ${activity.color}">
          <i class="${activity.icon}"></i>
        </div>
        <div class="activity-content">
          <p class="activity-text">${activity.message}</p>
          <span class="activity-time">${activity.time}</span>
        </div>
      </div>
    `,
      )
      .join("")

    activityList.innerHTML = activityHTML
  } catch (error) {
    console.error("Erreur lors du chargement de l'activité récente:", error)
    activityList.innerHTML = '<p class="text-center text-gray-500">Erreur lors du chargement de l\'activité</p>'
  }
}

// Animation des compteurs
function animateCounter(elementId, targetValue, duration = 1000) {
  const element = document.getElementById(elementId)
  if (!element) return

  let currentValue = 0
  const increment = targetValue / (duration / 16) // 60 FPS

  const timer = setInterval(() => {
    currentValue += increment

    if (currentValue >= targetValue) {
      clearInterval(timer)
      element.textContent = formatNumber(targetValue)
    } else {
      element.textContent = formatNumber(Math.floor(currentValue))
    }
  }, 16)
}

// Gestion de la déconnexion
function handleLogout() {
  // Afficher une confirmation
  if (confirm("Êtes-vous sûr de vouloir vous déconnecter ?")) {
    // Nettoyer le stockage local
    StorageUtils.logout()

    // Afficher un message de confirmation
    NotificationUtils.showSuccess("Déconnexion réussie")

    // Rediriger vers la page d'authentification
    setTimeout(() => {
      window.location.href = "auth.html"
    }, 1000)
  }
}

// Fonction utilitaire pour formater les nombres
function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M"
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K"
  }
  return num.toString()
}

// Fonction pour rafraîchir les données
function refreshDashboard() {
  loadDashboardData()
  NotificationUtils.showInfo("Données actualisées")
}

// Ajouter un bouton de rafraîchissement (optionnel)
function addRefreshButton() {
  const header = document.querySelector(".dashboard-header .header-right")
  if (header) {
    const refreshBtn = document.createElement("button")
    refreshBtn.className = "btn btn-outline btn-sm"
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i>'
    refreshBtn.title = "Actualiser"
    refreshBtn.addEventListener("click", refreshDashboard)

    header.insertBefore(refreshBtn, header.firstChild)
  }
}
