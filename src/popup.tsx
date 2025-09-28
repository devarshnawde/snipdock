import React, { useState, useEffect } from 'react'

// Type definitions for our data structures
interface Entry {
  id: string
  label: string
  value: string
  createdAt: number
}

interface ToastMessage {
  id: string
  message: string
  type: 'success' | 'error'
}

// Main popup component
const Popup: React.FC = () => {
  const [entries, setEntries] = useState<Entry[]>([])
  const [newLabel, setNewLabel] = useState('')
  const [newValue, setNewValue] = useState('')
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Load entries from Chrome storage on component mount
  useEffect(() => {
    loadEntries()
  }, [])

  // Load entries from Chrome storage
  const loadEntries = async () => {
    try {
      const result = await chrome.storage.local.get(['entries'])
      const storedEntries = result.entries || []
      setEntries(storedEntries)
    } catch (error) {
      console.error('Error loading entries:', error)
      showToast('Error loading entries', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  // Save entries to Chrome storage
  const saveEntries = async (newEntries: Entry[]) => {
    try {
      await chrome.storage.local.set({ entries: newEntries })
      setEntries(newEntries)
    } catch (error) {
      console.error('Error saving entries:', error)
      showToast('Error saving entries', 'error')
    }
  }

  // Show toast notification
  const showToast = (message: string, type: 'success' | 'error') => {
    const id = Date.now().toString()
    const toast: ToastMessage = { id, message, type }
    setToasts(prev => [...prev, toast])
    
    // Auto remove toast after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }

  // Add new entry
  const handleAddEntry = async () => {
    if (!newLabel.trim() || !newValue.trim()) {
      showToast('Please fill in both label and value', 'error')
      return
    }

    const newEntry: Entry = {
      id: Date.now().toString(),
      label: newLabel.trim(),
      value: newValue.trim(),
      createdAt: Date.now()
    }

    const updatedEntries = [newEntry, ...entries]
    await saveEntries(updatedEntries)
    
    setNewLabel('')
    setNewValue('')
    showToast('Entry added successfully!', 'success')
  }

  // Copy value to clipboard
  const handleCopyValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      showToast('Copied to clipboard!', 'success')
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      showToast('Failed to copy to clipboard', 'error')
    }
  }

  // Delete entry
  const handleDeleteEntry = async (id: string) => {
    const updatedEntries = entries.filter(entry => entry.id !== id)
    await saveEntries(updatedEntries)
    showToast('Entry deleted', 'success')
  }

  // Truncate text for display
  const truncateText = (text: string, maxLength: number = 50) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  // Handle Enter key press in form
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddEntry()
    }
  }

  return (
    <div className="w-96 h-[500px] bg-white flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 text-white p-4 rounded-t-lg">
        <h1 className="text-xl font-bold">JobFill</h1>
        <p className="text-primary-100 text-sm">Store and access your data quickly</p>
      </div>

      {/* Add Entry Form */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="space-y-3">
          <div>
            <input
              type="text"
              placeholder="Label (e.g., API Key)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            />
          </div>
          <div>
            <input
              type="text"
              placeholder="Value (e.g., sk-1234567890)"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            />
          </div>
          <button
            onClick={handleAddEntry}
            className="w-full bg-primary-500 hover:bg-primary-600 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
          >
            Add Entry
          </button>
        </div>
      </div>

      {/* Entries List */}
      <div className="flex-1 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 p-6">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">No entries yet</h3>
            <p className="text-sm text-center">Add your first entry using the form above</p>
          </div>
        ) : (
          <div className="entry-list h-full overflow-y-auto p-4 space-y-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 slide-in"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-sm mb-1">
                      {entry.label}
                    </h3>
                    <p className="text-gray-600 text-sm break-all">
                      {truncateText(entry.value)}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 ml-3">
                    <button
                      onClick={() => handleCopyValue(entry.value)}
                      className="p-2 text-gray-400 hover:text-primary-500 hover:bg-primary-50 rounded-lg transition-colors duration-200"
                      title="Copy to clipboard"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
                      title="Delete entry"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2 rounded-lg shadow-lg text-sm font-medium fade-in ${
              toast.type === 'success'
                ? 'bg-green-500 text-white'
                : 'bg-red-500 text-white'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Popup
