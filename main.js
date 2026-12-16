// Inicialização quando o DOM estiver carregado
document.addEventListener("DOMContentLoaded", function () {
  initializeApp();
});

function initializeApp() {
  initializeNotes();
  initializeFormValidation();
  initializeMobileMenu();
  initializeSmoothScrolling();
  initializeLazyLoading();
}

// === SISTEMA DE NOTAS ===
function initializeNotes() {
  const notesContainer = document.getElementById("notas");
  const addNoteButton = notesContainer?.querySelector(".add-note");

  if (addNoteButton) {
    addNoteButton.addEventListener("click", () => addNote());
    loadExistingNotes();
  }
}

// Função para obter as notas do localStorage
function getNotes() {
  return JSON.parse(localStorage.getItem("stickynotes-notes") || "[]");
}

// Função para salvar as notas no localStorage
function saveNotes(notes) {
  localStorage.setItem("stickynotes-notes", JSON.stringify(notes));
}

// Função para criar o elemento de nota
function createNoteElement(id, content) {
  const element = document.createElement("textarea");

  element.classList.add("note");
  element.value = content;
  element.placeholder = "Clique para escrever uma nota...";
  element.setAttribute("aria-label", "Nota editável");

  element.addEventListener("input", () => {
    updateNote(id, element.value);
  });

  element.addEventListener("dblclick", () => {
    const doDelete = confirm("Tem a certeza que pretende eliminar esta nota?");

    if (doDelete) {
      deleteNote(id, element);
    }
  });

  return element;
}

// Função para adicionar uma nova nota
function addNote() {
  const notesContainer = document.getElementById("notas");
  const addNoteButton = notesContainer.querySelector(".add-note");
  const notes = getNotes();
  const noteObject = {
    id: Math.floor(Math.random() * 100000),
    content: "",
  };

  const noteElement = createNoteElement(noteObject.id, noteObject.content);
  const noteContainer = notesContainer.querySelector(".note-container");
  noteContainer.insertBefore(noteElement, addNoteButton);

  notes.push(noteObject);
  saveNotes(notes);

  // Focar na nova nota
  noteElement.focus();
}

// Função para atualizar o conteúdo de uma nota
function updateNote(id, newContent) {
  const notes = getNotes();
  const targetNote = notes.find((note) => note.id == id);

  targetNote.content = newContent;
  saveNotes(notes);
}

// Função para excluir uma nota
function deleteNote(id, element) {
  const notes = getNotes().filter((note) => note.id != id);
  saveNotes(notes);
  element.remove();
}

// Carregar as notas existentes do localStorage
function loadExistingNotes() {
  const notesContainer = document.getElementById("notas");
  const addNoteButton = notesContainer.querySelector(".add-note");
  const noteContainer = notesContainer.querySelector(".note-container");
  const notes = getNotes();

  notes.forEach((note) => {
    const noteElement = createNoteElement(note.id, note.content);
    noteContainer.insertBefore(noteElement, addNoteButton);
  });
}

// === VALIDAÇÃO DO FORMULÁRIO ===
function initializeFormValidation() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  form.addEventListener("submit", handleFormSubmit);

  // Validação em tempo real
  const inputs = form.querySelectorAll("input, textarea");
  inputs.forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => clearFieldError(input));
  });
}

function validateField(field) {
  const value = field.value.trim();
  const fieldName = field.name;
  let isValid = true;
  let errorMessage = "";

  // Limpar erro anterior
  clearFieldError(field);

  switch (fieldName) {
    case "nome":
      if (!value) {
        errorMessage = "O nome é obrigatório.";
        isValid = false;
      } else if (value.length < 2) {
        errorMessage = "O nome deve ter pelo menos 2 caracteres.";
        isValid = false;
      }
      break;

    case "email":
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value) {
        errorMessage = "O email é obrigatório.";
        isValid = false;
      } else if (!emailRegex.test(value)) {
        errorMessage = "Por favor, insira um email válido.";
        isValid = false;
      }
      break;

    case "mensagem":
      if (!value) {
        errorMessage = "A mensagem é obrigatória.";
        isValid = false;
      } else if (value.length < 10) {
        errorMessage = "A mensagem deve ter pelo menos 10 caracteres.";
        isValid = false;
      }
      break;
  }

  if (!isValid) {
    showFieldError(field, errorMessage);
  }

  return isValid;
}

function showFieldError(field, message) {
  const errorElement = document.getElementById(field.name + "-error");
  if (errorElement) {
    errorElement.textContent = message;
    field.classList.add("error");
  }
}

function clearFieldError(field) {
  const errorElement = document.getElementById(field.name + "-error");
  if (errorElement) {
    errorElement.textContent = "";
    field.classList.remove("error");
  }
}

function handleFormSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  let isFormValid = true;

  // Validar todos os campos
  const inputs = form.querySelectorAll("input[required], textarea[required]");
  inputs.forEach((input) => {
    if (!validateField(input)) {
      isFormValid = false;
    }
  });

  if (!isFormValid) {
    showFormFeedback("Por favor, corrija os erros antes de enviar.", "error");
    return;
  }

  // Mostrar loading
  const submitBtn = form.querySelector(".submit-btn");
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "A enviar...";
  submitBtn.disabled = true;

  // Simular envio (substituir pela lógica real)
  setTimeout(() => {
    // Aqui seria feito o envio real do formulário
    showFormFeedback(
      "Mensagem enviada com sucesso! Responderemos em breve.",
      "success"
    );
    form.reset();

    // Restaurar botão
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }, 2000);
}

function showFormFeedback(message, type) {
  const feedback = document.getElementById("formFeedback");
  if (feedback) {
    feedback.textContent = message;
    feedback.className = `form-feedback ${type}`;
    feedback.style.display = "block";

    // Esconder após 5 segundos se for sucesso
    if (type === "success") {
      setTimeout(() => {
        feedback.style.display = "none";
      }, 5000);
    }
  }
}
// === MENU MÓVEL ===
function initializeMobileMenu() {
  const mobileToggle = document.querySelector(".mobile-menu-toggle");
  const navMenu = document.querySelector(".nav-menu");

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener("click", () => {
      navMenu.classList.toggle("hidden");
      mobileToggle.classList.toggle("active");
      const isExpanded = !navMenu.classList.contains("hidden");
      mobileToggle.setAttribute("aria-expanded", isExpanded);
    });

    // Fechar menu ao clicar num link
    const navLinks = navMenu.querySelectorAll("a");
    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.add("hidden");
        mobileToggle.classList.remove("active");
        mobileToggle.setAttribute("aria-expanded", "false");
      });
    });
  }
}

// === NAVEGAÇÃO SUAVE ===
function initializeSmoothScrolling() {
  const navLinks = document.querySelectorAll('a[href^="#"]');

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("href");
      const targetElement = document.querySelector(targetId);

      if (targetElement) {
        const headerHeight = document.querySelector("header").offsetHeight;
        const targetPosition = targetElement.offsetTop - headerHeight - 20;

        window.scrollTo({
          top: targetPosition,
          behavior: "smooth",
        });
      }
    });
  });
}

// === LAZY LOADING ===
function initializeLazyLoading() {
  const images = document.querySelectorAll('img[loading="lazy"]');

  if ("IntersectionObserver" in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.classList.add("loaded");
          observer.unobserve(img);
        }
      });
    });

    images.forEach((img) => imageObserver.observe(img));
  }
}

// === ANIMAÇÕES DE ENTRADA ===
function initializeScrollAnimations() {
  const animatedElements = document.querySelectorAll(
    ".project-card, .about-content, #contactForm"
  );

  if ("IntersectionObserver" in window) {
    const animationObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-in");
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px",
      }
    );

    animatedElements.forEach((el) => animationObserver.observe(el));
  }
}

// === UTILITÁRIOS ===
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// === PERFORMANCE ===
// Otimizar redimensionamento da janela
window.addEventListener(
  "resize",
  debounce(() => {
    // Lógica para redimensionamento se necessário
  }, 250)
);

// === ACESSIBILIDADE ===
// Melhorar navegação por teclado
document.addEventListener("keydown", (e) => {
  // Escape para fechar menu móvel
  if (e.key === "Escape") {
    const navMenu = document.querySelector(".nav-menu");
    const mobileToggle = document.querySelector(".mobile-menu-toggle");
    if (navMenu && !navMenu.classList.contains("hidden")) {
      navMenu.classList.add("hidden");
      mobileToggle.classList.remove("active");
      mobileToggle.setAttribute("aria-expanded", "false");
    }
  }
});

// === INICIALIZAÇÃO ADICIONAL ===
// Adicionar animações quando o DOM estiver pronto
document.addEventListener("DOMContentLoaded", () => {
  initializeScrollAnimations();
});
