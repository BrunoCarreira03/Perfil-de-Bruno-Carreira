import React, { useState } from 'react'
import { useFormValidation } from '../hooks/useFormValidation'

const Contact = () => {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    mensagem: ''
  })
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ message: '', type: '' })

  const { errors, validateField, validateForm, clearFieldError } = useFormValidation()

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    clearFieldError(name)
  }

  const handleBlur = (e) => {
    validateField(e.target.name, e.target.value)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm(formData)) {
      setFeedback({
        message: 'Por favor, corrija os erros antes de enviar.',
        type: 'error'
      })
      return
    }

    setIsSubmitting(true)
    setFeedback({ message: '', type: '' })

    try {
      // Simular envio (substituir pela lógica real)
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      setFeedback({
        message: 'Mensagem enviada com sucesso! Responderemos em breve.',
        type: 'success'
      })
      
      setFormData({ nome: '', email: '', mensagem: '' })
      
      // Esconder feedback após 5 segundos
      setTimeout(() => {
        setFeedback({ message: '', type: '' })
      }, 5000)
      
    } catch (error) {
      setFeedback({
        message: 'Ocorreu um erro ao enviar a mensagem. Tente novamente.',
        type: 'error'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-heading">
      <h2 id="contact-heading">Contacto</h2>
      <p>Entre em contacto comigo para obter mais informações:</p>
      
      <form 
        id="contactForm" 
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="form-group">
          <label htmlFor="nome">
            Nome: <span className="required" aria-label="Campo obrigatório">*</span>
          </label>
          <input
            type="text"
            id="nome"
            name="nome"
            value={formData.nome}
            onChange={handleInputChange}
            onBlur={handleBlur}
            required
            aria-describedby="nome-error"
            className={errors.nome ? 'error' : ''}
          />
          <span className="error-message" id="nome-error" role="alert">
            {errors.nome}
          </span>
        </div>
        
        <div className="form-group">
          <label htmlFor="email">
            Email: <span className="required" aria-label="Campo obrigatório">*</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            onBlur={handleBlur}
            required
            aria-describedby="email-error"
            className={errors.email ? 'error' : ''}
          />
          <span className="error-message" id="email-error" role="alert">
            {errors.email}
          </span>
        </div>
        
        <div className="form-group">
          <label htmlFor="mensagem">
            Mensagem: <span className="required" aria-label="Campo obrigatório">*</span>
          </label>
          <textarea
            id="mensagem"
            name="mensagem"
            value={formData.mensagem}
            onChange={handleInputChange}
            onBlur={handleBlur}
            required
            rows="5"
            aria-describedby="mensagem-error"
            className={errors.mensagem ? 'error' : ''}
          />
          <span className="error-message" id="mensagem-error" role="alert">
            {errors.mensagem}
          </span>
        </div>
        
        <button 
          type="submit" 
          className="submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'A enviar...' : 'Enviar Mensagem'}
        </button>
        
        {feedback.message && (
          <div 
            className={`form-feedback ${feedback.type}`}
            role="alert" 
            aria-live="polite"
          >
            {feedback.message}
          </div>
        )}
      </form>
      
      <div className="contact-info">
        <p>
          <strong>Email:</strong> 
          <a href="mailto:brunocarreira2003@gmail.com">
            brunocarreira2003@gmail.com
          </a>
        </p>
        <p>
          <strong>GitHub:</strong> 
          <a 
            href="https://github.com/aluno24257" 
            target="_blank" 
            rel="noopener noreferrer"
          >
            github.com/aluno24257
          </a>
        </p>
      </div>
    </section>
  )
}

export default Contact
