const fs = require('fs');
const path = require('path');

const adminPath = path.join(__dirname, '../src/app/admin/[formId]/page.tsx');
let adminContent = fs.readFileSync(adminPath, 'utf8');

adminContent = adminContent.replace(
  `import { fetchSubmission, fetchJSONFromWalrus, fetchFormSchema } from '@/lib/walrus'`,
  `import { fetchSubmission, fetchJSONFromWalrus, fetchFormSchema } from '@/lib/walrus'\nimport { readSubmissionIndex, getIndexBlobId, saveIndexBlobId } from '@/lib/submissionIndex'`
);

adminContent = adminContent.replace(
  `  const [isLoading, setIsLoading] = useState(true)`,
  `  const [isLoading, setIsLoading] = useState(true)\n  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false)`
);

const loadSubmissionsTarget = `    async function loadSubmissions(formId: string) {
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
    }`;

const loadSubmissionsReplacement = `    async function loadSubmissions(formId: string) {
      setIsLoadingSubmissions(true)
      
      try {
        console.log('Loading submissions for:', formId)
        
        // Step 1: Read the submission index from Walrus
        const index = await readSubmissionIndex(formId)
        
        console.log(\`Index has \${index.submissions.length} submissions\`)
        
        if (!index.submissions || index.submissions.length === 0) {
          setSubmissions([])
          setIsLoadingSubmissions(false)
          return
        }
        
        // Step 2: Fetch each submission from Walrus in parallel
        // Limit to 10 concurrent fetches
        const allPointers = index.submissions
        const results: any[] = []
        
        for (let i = 0; i < allPointers.length; i += 10) {
          const chunk = allPointers.slice(i, i + 10)
          const chunkResults = await Promise.allSettled(
            chunk.map(async (pointer) => {
              try {
                const sub = await fetchSubmission(pointer.blobId)
                return sub
              } catch (err) {
                console.warn('Failed to fetch submission:', pointer.blobId, err)
                return {
                  id: pointer.submissionId,
                  formId: pointer.formId,
                  formTitle: schema?.title || '',
                  answers: [],
                  submittedAt: pointer.submittedAt,
                  blobId: pointer.blobId,
                }
              }
            })
          )
          
          chunkResults.forEach(result => {
            if (result.status === 'fulfilled' && result.value) {
              results.push(result.value)
            }
          })
        }
        
        // Sort by submittedAt descending (newest first)
        results.sort((a, b) => 
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        )
        
        console.log(\`✅ Loaded \${results.length} submissions\`)
        setSubmissions(results)
        
        // Update count in localStorage
        localStorage.setItem(\`count_\${formId}\`, String(results.length))
        
        prevCountRef.current = results.length
        setLastUpdated(new Date())
        
      } catch (err: any) {
        console.error('Failed to load submissions:', err)
        setSubmissions([])
      } finally {
        setIsLoadingSubmissions(false)
      }
    }`;

adminContent = adminContent.replace(loadSubmissionsTarget, loadSubmissionsReplacement);

const useEffectTarget = `    const interval = setInterval(async () => {
      await loadSubmissions(formId)
    }, 15000)
    return () => clearInterval(interval)
  }, [formId, currentAccount])`;

const useEffectReplacement = `    const interval = setInterval(async () => {
      await loadSubmissions(formId)
    }, 15000)

    const onFocus = () => loadSubmissions(formId)
    window.addEventListener('focus', onFocus)
    
    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel('wf_submissions')
      bc.onmessage = (e) => {
        if (e.data?.type === 'NEW_SUBMISSION' && 
            e.data?.formId === formId) {
          console.log('📨 New submission broadcast received')
          if (e.data?.indexBlobId) {
            saveIndexBlobId(formId, e.data.indexBlobId)
          }
          loadSubmissions(formId)
        }
      }
    } catch {}

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      try { bc?.close() } catch {}
    }
  }, [formId, currentAccount])`;

adminContent = adminContent.replace(useEffectTarget, useEffectReplacement);

fs.writeFileSync(adminPath, adminContent);
console.log('admin/page.tsx part 1 updated.');
