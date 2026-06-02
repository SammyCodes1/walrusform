const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/app/admin/[formId]/page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add ownershipWarning state
content = content.replace(
  "const [error, setError] = useState<string | null>(null)\n  const [isOwner, setIsOwner] = useState<boolean | null>(null)",
  "const [ownershipWarning, setOwnershipWarning] = useState(false)\n  const [isOwner, setIsOwner] = useState<boolean | null>(null)\n  const [error, setError] = useState<string | null>(null)"
);

// 2. Replace useEffect
const useEffectStart = content.indexOf('  // Load Admin Data on connection\n  useEffect(() => {');
const useEffectEnd = content.indexOf('  }, [formId, currentAccount])') + '  }, [formId, currentAccount])'.length;

const newUseEffect = `  // Load Admin Data on connection
  useEffect(() => {
    async function loadSubmissions(formId: string) {
      try {
        const indexRaw = localStorage.getItem(\`index_\${formId}\`) || localStorage.getItem(\`walrusform_index_\${formId}\`)
        if (!indexRaw) {
          setSubmissions([])
          return
        }
        
        const index = JSON.parse(indexRaw)
        const metas = index?.submissionBlobIds || []
        
        if (metas.length === 0) {
          setSubmissions([])
          return
        }
        
        const results = await Promise.allSettled(
          metas.map((meta: any) => fetchSubmission(meta.blobId))
        )
        
        const loaded = results
          .filter(r => r.status === 'fulfilled')
          .map(r => (r as PromiseFulfilledResult<Submission>).value)
        
        setSubmissions(loaded)
        prevCountRef.current = loaded.length
        setLastUpdated(new Date())
        
        localStorage.setItem(\`count_\${formId}\`, String(loaded.length))
      } catch (err) {
        console.error('Failed to load submissions:', err)
        setSubmissions([])
      }
    }

    if (!formId) return

    async function loadAdminData() {
      if (formId === 'demo') {
        setSchema(DEMO_SCHEMA)
        setSubmissions(DEMO_SUBMISSIONS)
        prevCountRef.current = DEMO_SUBMISSIONS.length
        setLastUpdated(new Date())
        setAdminState(getAdminState('demo'))
        setIsOwner(true)
        setIsLoading(false)
        document.title = 'Dashboard: Demo Form | WalrusForm'
        return
      }

      if (!currentAccount?.address) {
        setIsLoading(false)
        return
      }
      
      setIsLoading(true)
      setError(null)
      
      const walletAddr = currentAccount.address.toLowerCase()
      
      console.log('Loading admin for form:', formId)
      console.log('Wallet:', walletAddr)
      
      try {
        let isOwnerLocal = false
        let schemaBlobId: string | null = null
        let schemaData: FormSchema | null = null
        
        const walletFormsKey = \`walrusform_local_forms_\${currentAccount.address}\`
        try {
          const raw = localStorage.getItem(walletFormsKey)
          if (raw) {
            const records = JSON.parse(raw)
            const match = records.find((r: any) => r.formId === formId)
            if (match) {
              isOwnerLocal = true
              schemaBlobId = match.schemaBlobId || match.registryInfo?.schemaBlobId || null
              schemaData = match.schema || null
              console.log('✅ Owner verified via wallet records')
            }
          }
        } catch {}

        if (!isOwnerLocal) {
          const walletFormsKeyAlt = \`wf_\${walletAddr}_forms\`
          try {
            const raw = localStorage.getItem(walletFormsKeyAlt)
            if (raw) {
              const records = JSON.parse(raw)
              const match = records.find((r: any) => r.formId === formId)
              if (match) {
                isOwnerLocal = true
                schemaBlobId = match.schemaBlobId
                console.log('✅ Owner verified via wallet records alt')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if (!key?.startsWith('wf_') || !key.endsWith('_forms')) continue
            try {
              const records = JSON.parse(localStorage.getItem(key) || '[]')
              const match = records.find((r: any) => r.formId === formId)
              if (match) {
                isOwnerLocal = true
                schemaBlobId = match.schemaBlobId
                console.log('✅ Owner found via key:', key)
                break
              }
            } catch { continue }
          }
        }
        
        if (!isOwnerLocal) {
          try {
            const legacyIds = localStorage.getItem('owned_form_ids')
            if (legacyIds) {
              const ids = JSON.parse(legacyIds)
              if (ids.includes(formId)) {
                isOwnerLocal = true
                console.log('✅ Owner found via legacy owned_form_ids')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          const cap = localStorage.getItem(\`cap_\${formId}\`) || localStorage.getItem(\`walrusform_cap_\${formId}\`)
          if (cap) {
            isOwnerLocal = true
            console.log('✅ Owner found via FormCap record')
          }
        }
        
        if (!isOwnerLocal) {
          const indexRaw = localStorage.getItem(\`index_\${formId}\`) || localStorage.getItem(\`walrusform_index_\${formId}\`)
          if (indexRaw) {
            try {
              const index = JSON.parse(indexRaw)
              if (index?.formId === formId) {
                isOwnerLocal = true
                schemaBlobId = schemaBlobId || index.schemaBlobId
                console.log('✅ Owner found via form index')
              }
            } catch {}
          }
        }
        
        if (!schemaBlobId) {
          schemaBlobId = localStorage.getItem(\`schema_blob_\${formId}\`)
        }
        
        if (!schemaData) {
          try {
            const cacheRaw = localStorage.getItem(\`wf_cached_schema_\${formId}\`)
            if (cacheRaw) {
              const cached = JSON.parse(cacheRaw)
              schemaData = cached?.schema || null
              if (schemaData && !schemaBlobId) {
                schemaBlobId = schemaData.schemaBlobId || null
                isOwnerLocal = true
                console.log('✅ Owner found via cached schema')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          console.log('Trying Sui RPC ownership check...')
          try {
            const caps = await getOwnedFormCaps(currentAccount.address)
            let ownsForm = caps.some((cap) => cap.formId === formId)

            if (ownsForm) {
              isOwnerLocal = true
              console.log('✅ Owner verified via Sui FormCap')
            }

            const result = await getFormFromRegistry(formId)
            if (result && result.owner) {
              const registryOwner = result.owner.toLowerCase()
              if (registryOwner === walletAddr) {
                isOwnerLocal = true
                schemaBlobId = schemaBlobId || result.schemaBlobId
                console.log('✅ Owner verified via Sui registry')
              } else if (!isOwnerLocal) {
                setIsOwner(false)
                setError('access_denied')
                setIsLoading(false)
                return
              }
            }
          } catch (suiErr) {
            console.warn('Sui registry check failed:', suiErr)
          }
        }
        
        if (!isOwnerLocal) {
          console.warn('Ownership not verified for:', formId)
          if (!schemaBlobId) {
            setError('not_found')
            setIsLoading(false)
            return
          }
          setOwnershipWarning(true)
        }
        
        setIsOwner(true)
        
        if (!schemaData && schemaBlobId) {
          try {
            console.log('Fetching schema from Walrus:', schemaBlobId)
            schemaData = await fetchFormSchema(schemaBlobId)
          } catch (walrusErr) {
            console.error('Walrus schema fetch failed:', walrusErr)
            try {
              const cacheRaw = localStorage.getItem(\`wf_cached_schema_\${formId}\`)
              if (cacheRaw) {
                const cached = JSON.parse(cacheRaw)
                schemaData = cached?.schema || null
              }
            } catch {}
          }
        }
        
        if (!schemaData) {
          schemaData = {
            id: formId,
            title: 'Form ' + formId.slice(0, 8),
            description: '',
            fields: [],
            createdBy: currentAccount.address,
            createdAt: new Date().toISOString(),
            isPublished: true,
            accentColor: 'rgba(120,40,200,0.8)',
            submitButtonText: 'Submit',
            successMessage: 'Thank you!',
            schemaBlobId: schemaBlobId || '',
          }
          console.warn('Using minimal schema — full schema unavailable')
        }
        
        setSchema(schemaData)
        if (schemaData.title) {
          document.title = \`Dashboard: \${schemaData.title} | WalrusForm\`
        }
        
        await loadSubmissions(formId)
        
        const adminState = getAdminState(formId)
        setAdminState(adminState)
        
        setIsLoading(false)
        
      } catch (err: any) {
        console.error('Admin load error:', err)
        setError(err.message || 'Failed to load admin dashboard')
        setIsLoading(false)
      }
    }
    
    loadAdminData()
  }, [formId, currentAccount])`;

content = content.substring(0, useEffectStart) + newUseEffect + content.substring(useEffectEnd);

// 3. pollForNewSubmissions Sui Registry skip
const pollRegistryStart = content.indexOf('      const registryInfo = await getFormFromRegistry(formId)\n      let indexBlobId = null\n      if (registryInfo) {\n        indexBlobId = registryInfo.indexBlobId\n      } else {\n        indexBlobId =\n          localStorage.getItem(`walrusform_index_${formId}`) ||\n          localStorage.getItem(`index_${formId}`) ||\n          localStorage.getItem(formId)\n      }');
if (pollRegistryStart !== -1) {
  const pollRegistryEnd = pollRegistryStart + '      const registryInfo = await getFormFromRegistry(formId)\n      let indexBlobId = null\n      if (registryInfo) {\n        indexBlobId = registryInfo.indexBlobId\n      } else {\n        indexBlobId =\n          localStorage.getItem(`walrusform_index_${formId}`) ||\n          localStorage.getItem(`index_${formId}`) ||\n          localStorage.getItem(formId)\n      }'.length;

  const newPollRegistry = `      let indexBlobId = null
      try {
        const registryInfo = await getFormFromRegistry(formId)
        if (registryInfo) {
          indexBlobId = registryInfo.indexBlobId
        }
      } catch {
        console.warn('Sui registry unavailable — using localStorage')
      }
      
      if (!indexBlobId) {
        indexBlobId =
          localStorage.getItem(\`walrusform_index_\${formId}\`) ||
          localStorage.getItem(\`index_\${formId}\`) ||
          localStorage.getItem(formId)
      }`;
  content = content.substring(0, pollRegistryStart) + newPollRegistry + content.substring(pollRegistryEnd);
}

// 4. Update Error Displays
const errorDisplaysStart = content.indexOf('  // Access Denied ownership check');
const errorDisplaysEnd = content.indexOf('  const renderContent = () => {');

const newErrorDisplays = `  // Access Denied ownership check
  if (error === 'access_denied' || (isOwner === false && formId !== 'demo')) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[48px] opacity-30 select-none">🔒</div>
          <div className="flex flex-col gap-2">
            <h2 className={\`\${syne.className} text-[28px] font-extrabold text-white leading-tight\`}>
              Access Denied
            </h2>
            <p className={\`\${inter.className} text-[14px] text-white/40 leading-[1.7]\`}>
              This form belongs to a different wallet.
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={\`\${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none\`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  // Not Found Error
  if (error === 'not_found') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[44px] mb-[20px] select-none">🔍</div>
          <div className="flex flex-col gap-2">
            <h2 className={\`\${syne.className} text-[24px] font-extrabold text-white leading-tight tracking-[-0.02em] mb-[12px]\`}>
              Form Not Found
            </h2>
            <p className={\`\${inter.className} text-[14px] text-white/40 leading-[1.7] mb-[28px]\`}>
              This form could not be found in your records.
              It may have been created in a different browser.
            </p>
          </div>
          <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3 mb-7 text-left w-full">
            <div className={\`\${ibmPlexMono.className} text-[9px] uppercase tracking-[0.1em] text-white/20 mb-1.5\`}>// FORM ID</div>
            <div className={\`\${ibmPlexMono.className} text-[11px] text-white/40 break-all\`}>{formId}</div>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={\`\${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none\`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  // Generic Error check
  if (error || !schema) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[44px] mb-[20px] select-none">⚠️</div>
          <div className="flex flex-col gap-2">
            <h2 className={\`\${syne.className} text-[24px] font-extrabold text-white leading-tight tracking-[-0.02em] mb-[12px]\`}>
              Error Loading Admin
            </h2>
            <p className={\`\${inter.className} text-[14px] text-white/40 leading-[1.7] mb-[28px]\`}>
              {error || 'Could not retrieve the form schema.'}
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={\`\${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none\`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

`;

content = content.substring(0, errorDisplaysStart) + newErrorDisplays + content.substring(errorDisplaysEnd);


// 5. Add Banner
const bannerStart = content.indexOf('{/* PAGE HEADER */}');
const bannerHTML = `{ownershipWarning && (
            <div style={{
              background: 'rgba(245,158,11,0.08)',
              border: '1px solid rgba(245,158,11,0.2)',
              borderRadius: '14px',
              padding: '14px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <span style={{ fontSize: '18px' }}>⚠️</span>
              <div>
                <div style={{
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontSize: '10px', textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'rgba(245,158,11,0.8)', marginBottom: '4px',
                }}>// OWNERSHIP UNVERIFIED</div>
                <div style={{
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '13px', color: 'rgba(255,255,255,0.5)',
                }}>
                  This form was created in a different browser.
                  Some features may be limited.
                </div>
              </div>
              <button
                onClick={() => setOwnershipWarning(false)}
                style={{
                  marginLeft: 'auto', background: 'transparent',
                  border: 'none', color: 'rgba(255,255,255,0.3)',
                  cursor: 'pointer', fontSize: '16px',
                }}
              >✕</button>
            </div>
          )}
          `;

content = content.substring(0, bannerStart) + bannerHTML + content.substring(bannerStart);

fs.writeFileSync(filePath, content);
console.log('Successfully edited page.tsx');
