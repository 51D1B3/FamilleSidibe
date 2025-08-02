// Gestion de l'authentification
document.addEventListener("DOMContentLoaded", () => {
  // Vérifier si l'utilisateur est déjà connecté
  const StorageUtils = {
    isLoggedIn: () => {
      return localStorage.getItem(CONFIG.TOKEN_KEY) !== null
    },
    saveToken: (token) => {
      localStorage.setItem(CONFIG.TOKEN_KEY, token)
    },
    saveUser: (user) => {
      localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(user))
    },
  }

  const ValidationUtils = {
    isValidEmail: (email) => {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return emailPattern.test(email)
    },
    isValidPassword: (password) => {
      return password.length >= 6
    },
  }

  const NotificationUtils = {
    showError: (message) => {
      // Créer une notification d'erreur plus belle
      const notification = document.createElement('div')
      notification.className = 'notification error'
      notification.innerHTML = `
        <div class="notification-content">
          <i class="fas fa-exclamation-circle"></i>
          <span>${message}</span>
          <button class="notification-close">&times;</button>
        </div>
      `
      
      // Styles pour la notification
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #f44336;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        max-width: 400px;
        animation: slideIn 0.3s ease;
      `
      
      document.body.appendChild(notification)
      
      // Gérer la fermeture
      const closeBtn = notification.querySelector('.notification-close')
      closeBtn.addEventListener('click', () => {
        notification.remove()
      })
      
      // Auto-fermeture après 5 secondes
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove()
        }
      }, 5000)
    },
    showSuccess: (message) => {
      // Créer une notification de succès plus belle
      const notification = document.createElement('div')
      notification.className = 'notification success'
      notification.innerHTML = `
        <div class="notification-content">
          <i class="fas fa-check-circle"></i>
          <span>${message}</span>
          <button class="notification-close">&times;</button>
        </div>
      `
      
      // Styles pour la notification
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4caf50;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        max-width: 400px;
        animation: slideIn 0.3s ease;
      `
      
      document.body.appendChild(notification)
      
      // Gérer la fermeture
      const closeBtn = notification.querySelector('.notification-close')
      closeBtn.addEventListener('click', () => {
        notification.remove()
      })
      
      // Auto-fermeture après 3 secondes
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove()
        }
      }, 3000)
    },
  }

  const ApiUtils = {
    buildUrl: (endpoint) => {
      // Utilise la base d'URL du backend définie dans config.js
      return `${CONFIG.API_BASE_URL}${endpoint}`
    },
    getHeaders: (isLoggedIn) => {
      return {
        "Content-Type": "application/json",
        ...(isLoggedIn && { Authorization: `Bearer ${localStorage.getItem(CONFIG.TOKEN_KEY)}` }),
      }
    },
  }

  // Utilise la configuration globale importée depuis config.js
  // (Assurez-vous que config.js est chargé avant ce script dans le HTML)
  // CONFIG est déjà défini globalement

  if (StorageUtils.isLoggedIn()) {
    window.location.href = "dashboard.html"
    return
  }

  // Éléments du DOM
  const tabs = document.querySelectorAll(".auth-tab")
  const tabContents = document.querySelectorAll(".auth-tab-content")
  const loginForm = document.getElementById("login-form")
  const registerForm = document.getElementById("register-form")

  // Gestion des onglets
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const tabId = tab.getAttribute("data-tab")

      // Retirer la classe active de tous les onglets et contenus
      tabs.forEach((t) => t.classList.remove("active"))
      tabContents.forEach((c) => c.classList.remove("active"))

      // Ajouter la classe active à l'onglet et contenu sélectionnés
      tab.classList.add("active")
      document.getElementById(`${tabId}-tab`).classList.add("active")
    })
  })

  // Gestion du formulaire de connexion
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const email = document.getElementById("email").value.trim()
      const password = document.getElementById("password").value

      // Validation côté client
      if (!ValidationUtils.isValidEmail(email)) {
        NotificationUtils.showError("Veuillez entrer un email valide")
        return
      }

      if (!ValidationUtils.isValidPassword(password)) {
        NotificationUtils.showError("Le mot de passe doit contenir au moins 6 caractères")
        return
      }

      // Afficher l'état de chargement
      const submitBtn = loginForm.querySelector('button[type="submit"]')
      const originalBtnText = submitBtn.textContent
      submitBtn.textContent = "Connexion..."
      submitBtn.disabled = true

      try {
        const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.AUTH.LOGIN), {
          method: "POST",
          headers: ApiUtils.getHeaders(false),
          body: JSON.stringify({ email, password }),
        })

        const data = await response.json()

        if (response.ok) {
          // Sauvegarder le token et les données utilisateur
          StorageUtils.saveToken(data.token)
          StorageUtils.saveUser(data.user)

          NotificationUtils.showSuccess(CONFIG.MESSAGES.SUCCESS.LOGIN)

          // Rediriger vers le tableau de bord
          setTimeout(() => {
            window.location.href = "dashboard.html"
          }, 1000)
        } else {
          const errorMessage = data.message || data.errors?.map(e => e.msg).join(', ') || "Erreur de connexion"
          NotificationUtils.showError(errorMessage)
        }
      } catch (error) {
        console.error("Erreur de connexion:", error)
        NotificationUtils.showError(CONFIG.MESSAGES.ERROR.NETWORK)
      } finally {
        // Restaurer le bouton
        submitBtn.textContent = originalBtnText
        submitBtn.disabled = false
      }
    })
  }

  // Gestion du formulaire d'inscription
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault()

      const name = document.getElementById("name").value.trim()
      const email = document.getElementById("register-email").value.trim()
      const password = document.getElementById("register-password").value
      const relationship = document.getElementById("relationship").value

      // Validation côté client
      if (!name || name.length < 2) {
        NotificationUtils.showError("Le nom doit contenir au moins 2 caractères")
        return
      }

      if (!ValidationUtils.isValidEmail(email)) {
        NotificationUtils.showError("Veuillez entrer un email valide")
        return
      }

      if (!ValidationUtils.isValidPassword(password)) {
        NotificationUtils.showError("Le mot de passe doit contenir au moins 6 caractères")
        return
      }

      if (!relationship) {
        NotificationUtils.showError("Veuillez sélectionner votre lien de parenté")
        return
      }

      // Afficher l'état de chargement
      const submitBtn = registerForm.querySelector('button[type="submit"]')
      const originalBtnText = submitBtn.textContent
      submitBtn.textContent = "Création..."
      submitBtn.disabled = true

      try {
        const response = await fetch(ApiUtils.buildUrl(CONFIG.ENDPOINTS.AUTH.REGISTER), {
          method: "POST",
          headers: ApiUtils.getHeaders(false),
          body: JSON.stringify({ name, email, password, relationship }),
        })

        const data = await response.json()

        if (response.ok) {
          // Sauvegarder le token et les données utilisateur
          StorageUtils.saveToken(data.token)
          StorageUtils.saveUser(data.user)

          NotificationUtils.showSuccess(CONFIG.MESSAGES.SUCCESS.REGISTER)

          // Rediriger vers le tableau de bord
          setTimeout(() => {
            window.location.href = "dashboard.html"
          }, 1000)
        } else {
          const errorMessage = data.message || data.errors?.map(e => e.msg).join(', ') || "Erreur d'inscription"
          NotificationUtils.showError(errorMessage)
        }
      } catch (error) {
        console.error("Erreur d'inscription:", error)
        NotificationUtils.showError(CONFIG.MESSAGES.ERROR.NETWORK)
      } finally {
        // Restaurer le bouton
        submitBtn.textContent = originalBtnText
        submitBtn.disabled = false
      }
    })
  }

  // Gestion des champs de saisie (amélioration UX)
  const inputs = document.querySelectorAll("input")
  inputs.forEach((input) => {
    input.addEventListener("focus", () => {
      input.parentElement.classList.add("focused")
    })

    input.addEventListener("blur", () => {
      if (!input.value) {
        input.parentElement.classList.remove("focused")
      }
    })

    // Validation en temps réel
    input.addEventListener("input", () => {
      const errorElement = input.parentElement.querySelector(".error-message")
      if (errorElement) {
        errorElement.remove()
      }

      input.classList.remove("error")
    })
  })
})

// Fonction pour afficher les erreurs de validation
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId)
  const container = field.parentElement

  // Supprimer l'ancien message d'erreur s'il existe
  const existingError = container.querySelector(".error-message")
  if (existingError) {
    existingError.remove()
  }

  // Ajouter la classe d'erreur au champ
  field.classList.add("error")

  // Créer et ajouter le message d'erreur
  const errorElement = document.createElement("div")
  errorElement.className = "error-message"
  errorElement.textContent = message
  container.appendChild(errorElement)
}

// Fonction pour nettoyer les erreurs de validation
function clearFieldErrors() {
  const errorMessages = document.querySelectorAll(".error-message")
  errorMessages.forEach((error) => error.remove())

  const errorFields = document.querySelectorAll(".error")
  errorFields.forEach((field) => field.classList.remove("error"))
}
