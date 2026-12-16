import { useState, useEffect } from 'react'

export const useLocalStorage = (key, initialValue) => {
  // Estado para armazenar o valor
  const [storedValue, setStoredValue] = useState(() => {
    try {
      // Obter do localStorage
      const item = window.localStorage.getItem(key)
      // Parse do JSON armazenado ou retornar valor inicial
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      // Se erro, retornar valor inicial
      console.log(error)
      return initialValue
    }
  })

  // Função para definir valor
  const setValue = (value) => {
    try {
      // Permitir que value seja uma função para que tenhamos a mesma API que useState
      const valueToStore = value instanceof Function ? value(storedValue) : value
      // Salvar estado
      setStoredValue(valueToStore)
      // Salvar no localStorage
      window.localStorage.setItem(key, JSON.stringify(valueToStore))
    } catch (error) {
      // Um erro mais avançado de tratamento seria implementar aqui
      console.log(error)
    }
  }

  return [storedValue, setValue]
}
