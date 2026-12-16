import { useState } from 'react'

export const useFormValidation = () => {
  const [errors, setErrors] = useState({})

  const validateField = (fieldName, value) => {
    const trimmedValue = value.trim()
    let errorMessage = ''

    switch (fieldName) {
      case 'nome':
        if (!trimmedValue) {
          errorMessage = 'O nome é obrigatório.'
        } else if (trimmedValue.length < 2) {
          errorMessage = 'O nome deve ter pelo menos 2 caracteres.'
        }
        break

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!trimmedValue) {
          errorMessage = 'O email é obrigatório.'
        } else if (!emailRegex.test(trimmedValue)) {
          errorMessage = 'Por favor, insira um email válido.'
        }
        break

      case 'mensagem':
        if (!trimmedValue) {
          errorMessage = 'A mensagem é obrigatória.'
        } else if (trimmedValue.length < 10) {
          errorMessage = 'A mensagem deve ter pelo menos 10 caracteres.'
        }
        break

      default:
        break
    }

    setErrors(prev => ({
      ...prev,
      [fieldName]: errorMessage
    }))

    return !errorMessage
  }

  const validateForm = (formData) => {
    const fields = ['nome', 'email', 'mensagem']
    let isValid = true

    fields.forEach(field => {
      const fieldIsValid = validateField(field, formData[field])
      if (!fieldIsValid) {
        isValid = false
      }
    })

    return isValid
  }

  const clearFieldError = (fieldName) => {
    setErrors(prev => ({
      ...prev,
      [fieldName]: ''
    }))
  }

  const clearAllErrors = () => {
    setErrors({})
  }

  return {
    errors,
    validateField,
    validateForm,
    clearFieldError,
    clearAllErrors
  }
}
