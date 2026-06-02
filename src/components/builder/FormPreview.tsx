'use client'

import React, { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { FormSchema } from '@/lib/types'
import { getWalrusBlobURL } from '@/lib/walrus'
import FieldRenderer from '../fields/FieldRenderer'

interface FormPreviewProps {
  schema: FormSchema
  isOpen: boolean
  onClose: () => void
}

export default function FormPreview({ schema, isOpen, onClose }: FormPreviewProps) {
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [showToast, setShowToast] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  // Dynamic CSS overrides to support customizable accent color for inputs and focus rings
  const customStyles = `
    .custom-form-container input:focus,
    .custom-form-container textarea:focus,
    .custom-form-container select:focus,
    .custom-form-container button:focus,
    .custom-form-container [data-state="open"] {
      border-color: ${schema.accentColor} !important;
      outline: none !important;
      box-shadow: 0 0 0 2px ${schema.accentColor}40 !important;
    }
  `

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm transition-opacity" />
        <Dialog.Content className="fixed inset-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-full h-full sm:h-auto sm:max-h-[85vh] sm:max-w-2xl bg-zinc-950 border sm:border-zinc-800 rounded-none sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl text-white focus:outline-none">
          <style dangerouslySetInnerHTML={{ __html: customStyles }} />

          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-900 shrink-0">
            <Dialog.Title className="font-bold text-white flex items-center gap-2">
              <span>👁️</span> Form Preview
            </Dialog.Title>
            <Dialog.Close className="p-1 hover:bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </Dialog.Close>
          </div>

          {/* Scrollable Form Body */}
          <form onSubmit={handleSubmit} className="custom-form-container flex-1 overflow-y-auto p-6 flex flex-col gap-6">
            {schema.coverImageBlobId || schema.logoImageBlobId ? (
              <div style={{
                width: '100%',
                height: schema.coverImageBlobId ? '160px' : '70px',
                borderRadius: '12px 12px 0 0',
                overflow: 'hidden',
                position: 'relative',
                margin: '-24px -24px 0',
                background: schema.coverImageBlobId 
                  ? 'transparent' 
                  : `linear-gradient(to bottom right, rgba(255,255,255,0.03), rgba(255,255,255,0.01))`,
                borderBottom: schema.coverImageBlobId ? 'none' : '1px solid rgba(255,255,255,0.06)'
              }}>
                {schema.coverImageBlobId && (
                  <>
                    <img
                      src={schema.coverImageUrl || getWalrusBlobURL(schema.coverImageBlobId)}
                      alt="Form Cover"
                      style={{
                        width: '100%', height: '100%',
                        objectFit: 'cover', display: 'block'
                      }}
                    />
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      height: '60px',
                      background: 'linear-gradient(to top, #09090b 0%, transparent 100%)'
                    }} />
                  </>
                )}

                {schema.logoImageBlobId && (
                  <div style={{
                    position: 'absolute',
                    bottom: schema.coverImageBlobId ? '-24px' : '8px',
                    left: '24px',
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    border: '3px solid #09090b',
                    overflow: 'hidden',
                    backgroundColor: '#09090b',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
                  }}>
                    <img
                      src={schema.logoImageUrl || getWalrusBlobURL(schema.logoImageBlobId)}
                      alt="Form Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div style={{
                height: '2px',
                background: `linear-gradient(to right, ${schema.accentColor}, #4f46e5)`,
                margin: '-24px -24px 0',
                borderRadius: '12px 12px 0 0'
              }} />
            )}

            <div 
              className="border-l-4 pl-4" 
              style={{ 
                borderColor: schema.accentColor,
                marginTop: schema.logoImageBlobId && schema.coverImageBlobId ? '30px' : '0px'
              }}
            >
              <h2 className="text-2xl font-bold text-white">{schema.title || 'Untitled Form'}</h2>
              <Dialog.Description className="text-sm text-zinc-400 mt-1 whitespace-pre-wrap">
                {schema.description || 'No description provided.'}
              </Dialog.Description>
            </div>

            <div className="flex flex-col gap-5 mt-4">
              {schema.fields.map((f) => (
                <FieldRenderer
                  key={f.id}
                  field={f}
                  value={formValues[f.id] ?? (f.type === 'confirm' ? false : f.type === 'checkbox' ? [] : '')}
                  onChange={(val) => setFormValues({ ...formValues, [f.id]: val })}
                />
              ))}

              {schema.fields.length === 0 && (
                <div className="text-zinc-500 italic text-center py-6 text-sm">
                  No fields added to this form yet.
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end mt-6 shrink-0">
              <button
                type="submit"
                style={{ backgroundColor: schema.accentColor }}
                className="px-6 py-2.5 text-white font-semibold rounded-lg hover:brightness-110 transition-all cursor-pointer"
              >
                {schema.submitButtonText || 'Submit'}
              </button>
            </div>
          </form>

          {/* Toast Notification */}
          {showToast && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-4 py-3 bg-zinc-900 border border-purple-500/50 text-purple-300 text-sm font-semibold rounded-xl shadow-xl flex items-center gap-2 animate-bounce">
              <span>ℹ️</span> Preview mode — not submitted
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
