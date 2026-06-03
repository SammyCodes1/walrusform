import { FormSchema, Submission } from './types'

const PUBLISHER = 'https://publisher.walrus-testnet.walrus.space'
const AGGREGATOR = 'https://aggregator.walrus-testnet.walrus.space'
const EPOCHS = 5

async function uploadBlob(
  data: Uint8Array,
  onProgress?: (pct: number) => void
): Promise<string> {
  onProgress?.(20)

  const response = await fetch(
    `${PUBLISHER}/v1/blobs?epochs=${EPOCHS}`,
    {
      method: 'PUT',
      body: data as any,
      headers: {
        'Content-Type': 'application/octet-stream',
      },
    }
  )

  if (!response.ok) {
    const text = await response.text()
    throw new Error(
      `Walrus upload failed ${response.status}: ${text}`
    )
  }

  onProgress?.(80)
  const result = await response.json()

  const blobId =
    result.newlyCreated?.blobObject?.blobId ??
    result.newlyCreated?.blobId ??
    result.alreadyCertified?.blobId ??
    result.blobId

  if (!blobId) {
    throw new Error(
      'No blobId returned from Walrus: ' +
      JSON.stringify(result).slice(0, 200)
    )
  }

  onProgress?.(100)
  console.log('✅ Walrus upload success:', blobId.slice(0, 20))
  return blobId
}

export async function uploadJSONToWalrus(data: object): Promise<string> {
  const json = JSON.stringify(data)
  const bytes = new TextEncoder().encode(json)
  return uploadBlob(bytes)
}

export async function uploadFileToWalrus(
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  return uploadBlob(bytes, onProgress)
}

export async function uploadImageToWalrus(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blobId: string; previewUrl: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File must be an image')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be under 10MB')
  }
  const blobId = await uploadFileToWalrus(file, onProgress)
  const previewUrl = URL.createObjectURL(file)
  return { blobId, previewUrl }
}

export async function uploadPDFToWalrus(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blobId: string; fileName: string; fileSize: number }> {
  if (file.type !== 'application/pdf') {
    throw new Error('File must be a PDF')
  }
  const blobId = await uploadFileToWalrus(file, onProgress)
  return { blobId, fileName: file.name, fileSize: file.size }
}

export async function uploadFormSchema(schema: FormSchema): Promise<string> {
  return uploadJSONToWalrus(schema)
}

export async function uploadSubmission(submission: Submission): Promise<string> {
  return uploadJSONToWalrus(submission)
}

export async function fetchJSONFromWalrus(blobId: string): Promise<any> {
  const response = await fetch(`${AGGREGATOR}/v1/blobs/${blobId}`)
  if (!response.ok) {
    throw new Error(
      `Failed to fetch blob ${blobId}: ${response.status}`
    )
  }
  return response.json()
}

export async function fetchFormSchema(blobId: string): Promise<FormSchema> {
  return fetchJSONFromWalrus(blobId)
}

export async function fetchSubmission(blobId: string): Promise<Submission> {
  return fetchJSONFromWalrus(blobId)
}

export async function fetchBlobAsJSON(blobId: string): Promise<any> {
  return fetchJSONFromWalrus(blobId)
}

export function getWalrusBlobURL(blobId: string): string {
  return `${AGGREGATOR}/v1/blobs/${blobId}`
}

export async function fetchBlobAsURL(blobId: string): Promise<string> {
  return getWalrusBlobURL(blobId)
}
