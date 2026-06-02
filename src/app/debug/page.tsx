'use client'
import { useEffect, useState } from 'react'

export default function DebugPage() {
  const [items, setItems] = useState<{key: string, value: string}[]>([])
  
  useEffect(() => {
    const all: {key: string, value: string}[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      const value = localStorage.getItem(key) || ''
      all.push({ key, value: value.slice(0, 300) })
    }
    all.sort((a, b) => a.key.localeCompare(b.key))
    setItems(all)
  }, [])
  
  return (
    <div style={{ 
      background: '#000', color: '#fff', 
      padding: '40px', fontFamily: 'monospace',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: '#00C9A7', marginBottom: '24px' }}>
        LocalStorage Debug ({items.length} keys)
      </h1>
      {items.length === 0 && (
        <p style={{ color: 'rgba(255,255,255,0.4)' }}>
          LocalStorage is empty
        </p>
      )}
      {items.map(item => (
        <div key={item.key} style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '8px',
          padding: '12px 16px',
          marginBottom: '8px',
        }}>
          <div style={{ color: '#818CF8', fontSize: '12px', marginBottom: '6px' }}>
            {item.key}
          </div>
          <div style={{ 
            color: 'rgba(255,255,255,0.5)', 
            fontSize: '11px',
            wordBreak: 'break-all',
            lineHeight: '1.5'
          }}>
            {item.value}
            {item.value.length >= 300 && '...'}
          </div>
        </div>
      ))}
    </div>
  )
}
