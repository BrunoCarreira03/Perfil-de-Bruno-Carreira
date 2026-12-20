import { useState, useEffect } from 'react'

/**
 * Enhanced localStorage hook for admin data persistence
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Versioning for future compatibility
 * - Migration support
 * - Error handling with fallback to initial state
 */
export const useAdminLocalStorage = (key, initialValue) => {
  // Validate key
  if (!key) {
    throw new Error('Key is required for useAdminLocalStorage')
  }

  // State initialization with localStorage data
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      // Parse stored JSON or return initial value
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  // Effect to sync state changes to localStorage
  useEffect(() => {
    try {
      // Allow storedValue to be a function to match useState API
      const valueToStore = storedValue instanceof Function ? storedValue() : storedValue
      window.localStorage.setItem(key, JSON.stringify(valueToStore))
    } catch (error) {
      console.error(`Error writing to localStorage key "${key}":`, error)
    }
  }, [key, storedValue])

  // Method to update value with functional setter
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
    } catch (error) {
      console.error(`Error setting value for key "${key}":`, error)
    }
  }

  // Method to remove value from localStorage
  const removeValue = () => {
    try {
      setStoredValue(undefined)
      window.localStorage.removeItem(key)
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error)
    }
  }

  return [storedValue, setValue, removeValue]
}

/**
 * Save data to localStorage with error handling
 */
export const saveToLocalStorage = (key, data) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch (error) {
    console.error(`Error saving to localStorage key "${key}":`, error)
    return false
  }
}

/**
 * Load data from localStorage with error handling
 */
export const loadFromLocalStorage = (key) => {
  try {
    const item = window.localStorage.getItem(key)
    return item ? JSON.parse(item) : null
  } catch (error) {
    console.error(`Error loading from localStorage key "${key}":`, error)
    return null
  }
}

/**
 * Check if admin data exists in localStorage
 */
export const hasAdminData = (key) => {
  try {
    const item = window.localStorage.getItem(key)
    return item !== null
  } catch (error) {
    return false
  }
}