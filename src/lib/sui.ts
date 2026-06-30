import { Transaction } from '@mysten/sui/transactions'
import { bcs } from '@mysten/sui/bcs'
import { SuiGrpcClient } from '@mysten/sui/grpc'

const SUI_NETWORK =
  process.env.NEXT_PUBLIC_SUI_NETWORK === 'testnet' ? 'testnet' : 'mainnet'

function getSuiRpcUrl() {
  if (process.env.NEXT_PUBLIC_SUI_RPC_URL) {
    return process.env.NEXT_PUBLIC_SUI_RPC_URL
  }
  return SUI_NETWORK === 'mainnet'
    ? 'https://fullnode.mainnet.sui.io:443'
    : 'https://fullnode.testnet.sui.io:443'
}

export function getSuiClient() {
  return new SuiGrpcClient({
    network: SUI_NETWORK,
    baseUrl: getSuiRpcUrl(),
  })
}

async function callSuiRPC(method: string, params: any[]): Promise<any> {
  const apiKey = process.env.NEXT_PUBLIC_TATUM_API_KEY
  const url = getSuiRpcUrl()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (apiKey && url.includes('gateway.tatum.io')) {
    headers['x-api-key'] = apiKey
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
      }),
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Sui RPC HTTP error: ${response.statusText}`)
    }

    const json = await response.json()
    if (json.error) {
      throw new Error(`Sui RPC error: ${JSON.stringify(json.error)}`)
    }
    return json.result
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

// --- TRANSACTION BUILDERS ---

export async function buildRegisterFormTransaction(
  formId: string,
  schemaBlobId: string
): Promise<Transaction> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID
  
  // Validate before building
  if (!packageId || packageId.length < 10) {
    throw new Error(
      'CONTRACT_PACKAGE_ID not set in .env.local. ' +
      'Expected mainnet package ID from Published.toml.'
    )
  }
  
  if (!registryId || registryId.length < 10) {
    throw new Error(
      'REGISTRY_OBJECT_ID not set in .env.local. ' +
      'Expected mainnet FormRegistry shared object ID.'
    )
  }
  
  console.log('Building transaction with:')
  console.log('Package:', packageId)
  console.log('Registry:', registryId)
  console.log('FormId:', formId)
  console.log('SchemaBlobId:', schemaBlobId)
  
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${packageId}::walrusform::register_form`,
    arguments: [
      tx.object(registryId),
      tx.pure.string(formId),
      tx.pure.string(schemaBlobId),
      tx.object('0x6'),  // Sui clock object
    ],
  })
  
  return tx
}

export async function buildCreatePublishedFormTransaction(
  formId: string,
  schemaBlobId: string,
  indexBlobId = ''
): Promise<Transaction> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID

  if (!packageId || packageId.length < 10) {
    throw new Error(
      'CONTRACT_PACKAGE_ID not set in .env.local. ' +
      'Expected mainnet package ID from Published.toml.'
    )
  }

  if (!registryId || registryId.length < 10) {
    throw new Error(
      'REGISTRY_OBJECT_ID not set in .env.local. ' +
      'Expected mainnet FormRegistry shared object ID.'
    )
  }

  const tx = new Transaction()

  tx.moveCall({
    target: `${packageId}::walrusform::create_published_form`,
    arguments: [
      tx.object(registryId),
      tx.pure.string(formId),
      tx.pure.string(schemaBlobId),
      tx.pure.string(indexBlobId),
      tx.object('0x6'),
    ],
  })

  return tx
}

export async function buildUpdateIndexTransaction(
  formId: string,
  capObjectId: string,
  newIndexBlobId: string
): Promise<Transaction> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || ''
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID || ''

  const tx = new Transaction()
  tx.moveCall({
    target: `${packageId}::walrusform::update_index`,
    arguments: [
      tx.object(registryId),
      tx.object(capObjectId),
      tx.pure.string(formId),
      tx.pure.string(newIndexBlobId),
    ],
  })
  return tx
}

export async function buildPublishFormTransaction(
  formId: string,
  capObjectId: string
): Promise<Transaction> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || ''
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID || ''

  const tx = new Transaction()
  tx.moveCall({
    target: `${packageId}::walrusform::publish_form`,
    arguments: [
      tx.object(registryId),
      tx.object(capObjectId),
      tx.pure.string(formId),
    ],
  })
  return tx
}

export async function buildSubmitResponseTransaction(
  formId: string,
  newIndexBlobId: string
): Promise<Transaction> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || ''
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID || ''

  const tx = new Transaction()
  tx.moveCall({
    target: `${packageId}::walrusform::submit_response`,
    arguments: [
      tx.object(registryId),
      tx.pure.string(formId),
      tx.pure.string(newIndexBlobId),
    ],
  })
  return tx
}

// --- FETCH & QUERY FUNCTIONS ---

export async function getFormFromRegistry(formId: string): Promise<{
  schemaBlobId: string
  indexBlobId: string
  owner: string
  isPublished: boolean
} | null> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || ''
  const registryId = process.env.NEXT_PUBLIC_REGISTRY_OBJECT_ID || ''

  try {
    const tx = new Transaction()
    tx.moveCall({
      target: `${packageId}::walrusform::get_form`,
      arguments: [
        tx.object(registryId),
        tx.pure.string(formId),
      ],
    })

    const client = getSuiClient()
    tx.setSender('0x0000000000000000000000000000000000000000000000000000000000000000')
    const txBytes = await tx.build({ client })
    const txBytesBase64 = Buffer.from(txBytes).toString('base64')

    const result = await callSuiRPC('sui_devInspectTransactionBlock', [
      '0x0000000000000000000000000000000000000000000000000000000000000000',
      txBytesBase64,
      null,
      null,
    ])

    const returnValues = result.results?.[0]?.returnValues
    if (!returnValues) return null

    const schemaBlobIdBytes = new Uint8Array(returnValues[0][0])
    const indexBlobIdBytes = new Uint8Array(returnValues[1][0])
    const ownerBytes = new Uint8Array(returnValues[2][0])
    const isPublishedBytes = new Uint8Array(returnValues[3][0])

    const schemaBlobId = bcs.String.parse(schemaBlobIdBytes)
    const indexBlobId = bcs.String.parse(indexBlobIdBytes)
    const owner = bcs.Address.parse(ownerBytes)
    const isPublished = bcs.Bool.parse(isPublishedBytes)

    return {
      schemaBlobId,
      indexBlobId,
      owner,
      isPublished,
    }
  } catch (error) {
    console.error('Failed to get form from registry:', error)
    return null
  }
}

export async function getOwnedFormCaps(
  walletAddress: string
): Promise<Array<{ objectId: string; formId: string }>> {
  const packageId = process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || ''

  try {
    const result = await callSuiRPC('suix_getOwnedObjects', [
      walletAddress,
      {
        filter: {
          StructType: `${packageId}::walrusform::FormCap`,
        },
        options: {
          showContent: true,
          showType: true,
        },
      },
    ])

    const data = result.data || []
    return data
      .map((item: any) => {
        const objectId = item.data?.objectId || ''
        const formId = item.data?.content?.fields?.form_id || ''
        return { objectId, formId }
      })
      .filter((cap: any) => cap.objectId && cap.formId)
  } catch (error) {
    console.error('Failed to get owned form caps:', error)
    return []
  }
}
