'use client'

import React, { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useCurrentAccount } from '@mysten/dapp-kit'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'

import { FormField, FormSchema, FieldOption } from '@/lib/types'
import SortableFieldRow from './SortableFieldRow'
import FieldEditor from './FieldEditor'
import FormPreview from './FormPreview'
import FormCoverUploader from './FormCoverUploader'
import { getWalrusBlobURL } from '@/lib/walrus'

interface FormBuilderProps {
  initialSchema?: Partial<FormSchema>
  onPublish: (schema: FormSchema) => Promise<void>
}

export default function FormBuilder({ initialSchema, onPublish }: FormBuilderProps) {
  const currentAccount = useCurrentAccount()

  // State
  const [fields, setFields] = useState<FormField[]>(initialSchema?.fields || [])
  const [title, setTitle] = useState<string>(initialSchema?.title || 'Untitled Form')
  const [description, setDescription] = useState<string>(initialSchema?.description || 'Form description here...')
  const [accentColor, setAccentColor] = useState<string>(initialSchema?.accentColor || '#6C63FF')
  const [submitButtonText, setSubmitButtonText] = useState<string>(initialSchema?.submitButtonText || 'Submit')
  const [successMessage, setSuccessMessage] = useState<string>(initialSchema?.successMessage || 'Thank you for your response!')
  const [isSaving, setIsSaving] = useState(false)

  // Cover & Logo States
  const [coverImageBlobId, setCoverImageBlobId] = useState<string | undefined>(initialSchema?.coverImageBlobId)
  const [coverImagePreviewUrl, setCoverImagePreviewUrl] = useState<string | undefined>(
    initialSchema?.coverImageBlobId ? getWalrusBlobURL(initialSchema.coverImageBlobId) : undefined
  )
  const [logoImageBlobId, setLogoImageBlobId] = useState<string | undefined>(initialSchema?.logoImageBlobId)
  const [logoImagePreviewUrl, setLogoImagePreviewUrl] = useState<string | undefined>(
    initialSchema?.logoImageBlobId ? getWalrusBlobURL(initialSchema.logoImageBlobId) : undefined
  )

  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [previewValues, setPreviewValues] = useState<Record<string, any>>({})

  // DND Kit Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    setFields((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id)
      const newIndex = items.findIndex((item) => item.id === over.id)
      return arrayMove(items, oldIndex, newIndex)
    })
  }

  // Field Palette list
  const PALETTE_ITEMS = [
    { type: 'short_text', label: 'Short Text', icon: '📝' },
    { type: 'rich_text', label: 'Rich Text', icon: '📄' },
    { type: 'dropdown', label: 'Dropdown', icon: '▼' },
    { type: 'checkbox', label: 'Checkboxes', icon: '☑️' },
    { type: 'star_rating', label: 'Star Rating', icon: '⭐' },
    { type: 'screenshot', label: 'Screenshot', icon: '📸' },
    { type: 'video', label: 'Video', icon: '🎥' },
    { type: 'pdf_upload', label: 'PDF Upload', icon: '📄' },
    { type: 'url', label: 'URL', icon: '🔗' },
    { type: 'confirm', label: 'Confirm', icon: '✅' },
    { type: 'email', label: 'Email', icon: '📧' },
  ]

  const handleAddField = (type: string) => {
    const id = uuidv4()
    let label = ''
    let placeholder = ''
    let options: FieldOption[] | undefined = undefined

    switch (type) {
      case 'short_text':
        label = 'Short Text Field'
        placeholder = 'Enter text...'
        break
      case 'rich_text':
        label = 'Rich Text Field'
        break
      case 'dropdown':
        label = 'Dropdown Selector'
        options = [
          { id: uuidv4(), label: 'Option 1' },
          { id: uuidv4(), label: 'Option 2' },
        ]
        break
      case 'checkbox':
        label = 'Checkboxes'
        options = [
          { id: uuidv4(), label: 'Option 1' },
          { id: uuidv4(), label: 'Option 2' },
        ]
        break
      case 'star_rating':
        label = 'Rate this item'
        break
      case 'screenshot':
        label = 'Upload Screenshot'
        break
      case 'video':
        label = 'Upload Video'
        break
      case 'pdf_upload':
        label = 'Upload PDF'
        break
      case 'url':
        label = 'Website URL'
        placeholder = 'https://example.com'
        break
      case 'confirm':
        label = 'I agree to the terms and conditions'
        break
      case 'email':
        label = 'Email Address'
        placeholder = 'name@example.com'
        break
    }

    const newField: FormField = {
      id,
      type: type as any,
      label,
      placeholder,
      required: false,
      options,
    }

    if (type === 'pdf_upload') {
      newField.maxFileSizeMB = 10
      newField.helpText = 'PDF files only'
    }

    setFields([...fields, newField])
    setSelectedFieldId(id)
  }

  // Cover / Logo Upload Handlers
  function handleCoverUploaded(blobId: string, previewUrl: string) {
    setCoverImageBlobId(blobId)
    setCoverImagePreviewUrl(previewUrl)
  }
  
  function handleLogoUploaded(blobId: string, previewUrl: string) {
    setLogoImageBlobId(blobId)
    setLogoImagePreviewUrl(previewUrl)
  }
  
  function handleCoverRemoved() {
    setCoverImageBlobId(undefined)
    setCoverImagePreviewUrl(undefined)
  }
  
  function handleLogoRemoved() {
    setLogoImageBlobId(undefined)
    setLogoImagePreviewUrl(undefined)
  }

  const handleUpdateField = (updatedField: FormField) => {
    setFields(fields.map((f) => (f.id === updatedField.id ? updatedField : f)))
  }

  const handleDeleteField = (fieldId: string) => {
    setFields(fields.filter((f) => f.id !== fieldId))
    if (selectedFieldId === fieldId) {
      setSelectedFieldId(null)
    }
  }

  const selectedField = fields.find((f) => f.id === selectedFieldId)

  // Handle Save and Publish
  const handleSaveAndPublish = async () => {
    if (!currentAccount) {
      alert('Please connect your SUI wallet to publish this form.')
      return
    }

    setIsSaving(true)
    try {
      const schema: FormSchema = {
        id: initialSchema?.id || uuidv4(),
        title,
        description,
        fields,
        createdBy: currentAccount.address,
        createdAt: initialSchema?.createdAt || new Date().toISOString(),
        isPublished: true,
        accentColor,
        submitButtonText,
        successMessage,
        schemaBlobId: initialSchema?.schemaBlobId || '',
        coverImageBlobId,
        logoImageBlobId,
      }

      await onPublish(schema)
    } catch (err: any) {
      console.error('Failed to publish form:', err)
      alert(err.message || 'Error occurred while saving/publishing form')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-black text-white relative">
      {/* LEFT PANEL: Palette */}
      <div className="w-64 border-r border-zinc-800 bg-zinc-950 p-4 flex flex-col gap-4 overflow-y-auto shrink-0 select-none">
        <div>
          <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Field Palette</h2>
          <p className="text-xs text-zinc-500 mt-1">Click to add a field to your form canvas</p>
        </div>
        <div className="grid grid-cols-1 gap-2 mt-2">
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => handleAddField(item.type)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all cursor-pointer ${
                item.type === 'pdf_upload'
                  ? 'bg-red-500/5 border border-red-500/10 hover:border-red-500/40 hover:bg-red-500/10 text-red-400'
                  : 'bg-zinc-900/60 border border-zinc-800 hover:border-purple-500 hover:bg-purple-950/20 hover:text-purple-300'
              }`}
            >
              <span 
                className={`text-base flex items-center justify-center rounded-lg ${
                  item.type === 'pdf_upload'
                    ? 'w-7 h-7 bg-[rgba(239,68,68,0.08)] border border-[rgba(239,68,68,0.15)] text-[rgba(239,68,68,0.8)]'
                    : ''
                }`}
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* CENTER: Canvas */}
      <div className="flex-1 flex flex-col bg-black overflow-y-auto p-8 pb-24">
        <div className="max-w-3xl w-full mx-auto flex flex-col gap-6">
          {/* Header Card with Cover Image */}
          <div style={{ position: 'relative', marginBottom: '0px' }}>
            <FormCoverUploader
              coverImageBlobId={coverImageBlobId}
              coverPreviewUrl={coverImagePreviewUrl}
              logoImageBlobId={logoImageBlobId}
              logoPreviewUrl={logoImagePreviewUrl}
              onCoverUploaded={handleCoverUploaded}
              onLogoUploaded={handleLogoUploaded}
              onCoverRemoved={handleCoverRemoved}
              onLogoRemoved={handleLogoRemoved}
            />
            <div
              style={{
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderTop: 'none',
                borderRadius: '0 0 20px 20px',
                padding: '48px 32px 28px', // extra top padding for logo overlap
                position: 'relative',
              }}
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-3xl font-extrabold bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-purple-500 focus:outline-none py-1 text-white placeholder-zinc-700 transition-all"
                placeholder="Form Title"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full text-zinc-400 bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-purple-500 focus:outline-none py-1 text-sm placeholder-zinc-800 transition-all resize-none mt-2"
                placeholder="Form Description"
              />
            </div>
          </div>

          {/* DND Fields Container */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-3">
                {fields.map((field) => (
                  <SortableFieldRow
                    key={field.id}
                    field={field}
                    isSelected={selectedFieldId === field.id}
                    onLabelChange={(val) => handleUpdateField({ ...field, label: val })}
                    onRequiredChange={(req) => handleUpdateField({ ...field, required: req })}
                    onEdit={() => setSelectedFieldId(field.id)}
                    onDelete={() => handleDeleteField(field.id)}
                  />
                ))}

                {fields.length === 0 && (
                  <div className="border-2 border-dashed border-zinc-850 rounded-xl p-12 text-center text-zinc-500 italic select-none">
                    No fields added yet. Click on the palette items on the left to start building.
                  </div>
                )}
              </div>
            </SortableContext>
          </DndContext>

          <div className="text-center text-xs text-zinc-600 mt-2 select-none">
            {fields.length > 0 && '⠿ Drag handle on the left to reorder fields'}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Slide-in Editor / Global Form Settings */}
      <div className="w-80 shrink-0 h-full border-l border-zinc-800 bg-zinc-950 flex flex-col">
        {selectedField ? (
          <FieldEditor
            field={selectedField}
            onChange={handleUpdateField}
            onClose={() => setSelectedFieldId(null)}
          />
        ) : (
          <div className="p-6 flex flex-col gap-6 overflow-y-auto">
            <div>
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Form Settings</h2>
              <p className="text-xs text-zinc-500 mt-1">Configure global appearance and copy</p>
            </div>

            {/* Accent Color */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-zinc-300">Accent Branding Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-10 h-10 border border-zinc-800 rounded bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono text-sm focus:outline-none"
                />
              </div>
            </div>

            {/* Submit Button Text */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-zinc-300">Submit Button Text</label>
              <input
                type="text"
                value={submitButtonText}
                onChange={(e) => setSubmitButtonText(e.target.value)}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Success Message */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-zinc-300">Success Message</label>
              <textarea
                value={successMessage}
                onChange={(e) => setSuccessMessage(e.target.value)}
                rows={3}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Fixed footer */}
      <div className="absolute bottom-0 left-0 right-0 h-16 border-t border-zinc-800 bg-zinc-950 flex items-center justify-between px-6 z-40 select-none">
        <button
          type="button"
          onClick={() => setIsPreviewOpen(true)}
          className="px-4 py-2 text-sm font-semibold border border-zinc-800 bg-zinc-900 hover:bg-zinc-850 hover:border-zinc-700 text-white rounded-lg transition-colors cursor-pointer"
        >
          Preview Form
        </button>

        <button
          type="button"
          onClick={handleSaveAndPublish}
          disabled={isSaving}
          className="px-5 py-2 text-sm font-semibold bg-gradient-to-r from-purple-500 to-indigo-500 hover:brightness-110 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSaving ? 'Saving & Publishing...' : 'Save & Publish'}
        </button>
        {/* PREVIEW FORM MODAL */}
      <FormPreview
        schema={{
          id: initialSchema?.id || uuidv4(),
          title,
          description,
          fields,
          createdBy: currentAccount?.address || '',
          createdAt: initialSchema?.createdAt || new Date().toISOString(),
          isPublished: true,
          accentColor,
          submitButtonText,
          successMessage,
          schemaBlobId: initialSchema?.schemaBlobId || '',
          coverImageBlobId,
          coverImageUrl: coverImagePreviewUrl,
          logoImageBlobId,
          logoImageUrl: logoImagePreviewUrl,
        }}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />
      </div>
    </div>
  )
}
