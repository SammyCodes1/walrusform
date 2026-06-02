// Field types supported by the form builder
export type FieldType =
  | 'short_text'
  | 'rich_text'
  | 'dropdown'
  | 'checkbox'
  | 'star_rating'
  | 'screenshot'
  | 'video'
  | 'pdf_upload'
  | 'url'
  | 'confirm'
  | 'email'
  | 'number'

export type FieldOption = {
  id: string
  label: string
}

export type FormField = {
  id: string
  type: FieldType
  label: string
  placeholder?: string
  required: boolean
  options?: FieldOption[]     // for dropdown and checkbox
  maxRating?: number          // for star_rating, default 5
  maxFileSizeMB?: number      // for screenshot and video
  acceptedTypes?: string[]    // e.g. ['image/png', 'image/jpg']
  helpText?: string
  allowMultiplePDFs?: boolean   // default false
}

export type FormSchema = {
  id: string                  // uuid
  title: string
  description: string
  fields: FormField[]
  createdBy: string           // wallet address
  createdAt: string           // ISO date
  isPublished: boolean
  accentColor: string         // hex color for branding
  submitButtonText: string
  successMessage: string
  schemaBlobId: string        // Walrus blob ID for this schema
  coverImageBlobId?: string     // Walrus blob ID for cover image
  coverImageUrl?: string        // derived display URL
  logoImageBlobId?: string      // optional small logo/avatar
  logoImageUrl?: string
}

export type FieldAnswer = {
  fieldId: string
  fieldType: FieldType
  value: string | string[] | number | boolean
  fileBlobId?: string         // Walrus blob ID for file uploads
  fileName?: string
  fileSize?: number
  fileType?: 'image' | 'video' | 'pdf'   // distinguish file types
  pageCount?: number                       // for PDFs if detectable
}

export type Submission = {
  id: string                  // uuid
  formId: string
  formTitle: string
  answers: FieldAnswer[]
  submittedAt: string         // ISO date
  submitterAddress?: string   // optional wallet
  submitterAddressFull?: string
  ipfsNote?: string
  blobId: string              // Walrus blob ID for this submission
}

export type SubmissionMeta = {
  submissionId: string
  blobId: string
  submittedAt: string
  formId: string
}

export type Priority = 'none' | 'low' | 'medium' | 'high' | 'done'

export type AdminNote = {
  submissionId: string
  formId: string
  note: string
  priority: Priority
  tags: string[]
  isStarred: boolean
  updatedAt: string
  createdAt: string
}

export type AdminState = {
  notes: Record<string, AdminNote>   // keyed by submissionId
}

export type SortOption = 
  | 'newest' 
  | 'oldest' 
  | 'priority_high' 
  | 'priority_low'
  | 'starred'

export type FilterState = {
  search: string
  priority: Priority | 'all'
  starred: boolean | 'all'
  tags: string[]
  sortBy: SortOption
}

export type FormIndex = {
  formId: string
  schemaBlobId: string
  submissionBlobIds: SubmissionMeta[]
  notes: AdminNote[]
  indexBlobId?: string
}
