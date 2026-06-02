const TATUM_URL = 'https://sui-testnet.gateway.tatum.io'

export async function rpcCall(method: string, params: any[]) {
  const res = await fetch(TATUM_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.NEXT_PUBLIC_TATUM_API_KEY || '',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  })
  if (!res.ok) {
    throw new Error(`Tatum RPC ${res.status}: ${await res.text()}`)
  }
  const data = await res.json()
  if (data.error) throw new Error(data.error.message)
  return data.result
}

export async function getOwnedObjects(
  address: string,
  structType: string
) {
  return rpcCall('suix_getOwnedObjects', [
    address,
    {
      filter: { StructType: structType },
      options: { showContent: true, showType: true },
    },
    null,
    50,
  ])
}

export async function getObject(objectId: string) {
  return rpcCall('sui_getObject', [
    objectId,
    { showContent: true, showType: true, showOwner: true },
  ])
}
