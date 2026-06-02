const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/app/dashboard/page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const newFunc = `
function getSubmissionCountForForm(formId: string): number {
  const countStr = localStorage.getItem(\`count_\${formId}\`)
  if (countStr !== null && countStr !== '') {
    const n = parseInt(countStr, 10)
    if (!isNaN(n)) return n
  }
  
  try {
    const indexRaw = localStorage.getItem(\`index_\${formId}\`)
    if (indexRaw) {
      const index = JSON.parse(indexRaw)
      const arr = index?.submissionBlobIds
      if (Array.isArray(arr)) {
        localStorage.setItem(\`count_\${formId}\`, String(arr.length))
        return arr.length
      }
    }
  } catch {}
  
  try {
    const subsRaw = localStorage.getItem(\`submissions_\${formId}\`)
    if (subsRaw) {
      const subs = JSON.parse(subsRaw)
      if (Array.isArray(subs)) return subs.length
    }
  } catch {}
  
  try {
    const adminRaw = localStorage.getItem(\`admin_state_\${formId}\`)
    if (adminRaw) {
      const adminState = JSON.parse(adminRaw)
      const noteCount = Object.keys(adminState?.notes || {}).length
      if (noteCount > 0) return noteCount
    }
  } catch {}
  
  return 0
}

`;

content = content.replace('export default function DashboardPage', newFunc + 'export default function DashboardPage');

const dashboardStateTarget = '  const [toast, setToast] = useState<{ \n    message: string\n    type: \'success\' | \'error\' \n  } | null>(null)';
const newState = `
  const [submissionCounts, setSubmissionCounts] = useState<Record<string, number>>({})

  function refreshAllCounts() {
    if (!forms || forms.length === 0) return
    const counts: Record<string, number> = {}
    forms.forEach(form => {
      counts[form.formId || form.id] = getSubmissionCountForForm(form.formId || form.id)
    })
    setSubmissionCounts(counts)
  }

  useEffect(() => {
    if (forms && forms.length > 0) refreshAllCounts()
  }, [forms])

  useEffect(() => {
    if (!forms || forms.length === 0) return
    const interval = setInterval(refreshAllCounts, 8000)
    return () => clearInterval(interval)
  }, [forms])

  useEffect(() => {
    window.addEventListener('focus', refreshAllCounts)
    return () => window.removeEventListener('focus', refreshAllCounts)
  }, [forms])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.formId && detail?.count !== undefined) {
        setSubmissionCounts(prev => ({
          ...prev,
          [detail.formId]: detail.count,
        }))
      }
    }
    window.addEventListener('wf:new_submission', handler)
    return () => window.removeEventListener('wf:new_submission', handler)
  }, [])

  useEffect(() => {
    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel('wf_submissions')
      bc.onmessage = (event) => {
        if (event.data?.type === 'NEW_SUBMISSION') {
          const { formId, count } = event.data
          if (formId && count !== undefined) {
            setSubmissionCounts(prev => ({
              ...prev,
              [formId]: count,
            }))
          }
        }
      }
    } catch {}
    return () => {
      try { bc?.close() } catch {}
    }
  }, [])
`;

content = content.replace(dashboardStateTarget, dashboardStateTarget + '\n' + newState);

const countBadgeTarget = `                        <div className="flex items-center justify-between">
                          <span className="text-xs text-zinc-400 font-medium">Submissions Received</span>
                          <SubmissionCountBadge count={form.submissionCount} />
                        </div>`;

const newBadge = `
                        {(() => {
                          const formId = form.formId || form.id
                          const count = submissionCounts[formId] ?? getSubmissionCountForForm(formId)
                          return (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginTop: '16px',
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{
                                  fontFamily: 'IBM Plex Mono, monospace',
                                  fontSize: '11px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.06em',
                                  color: 'rgba(255,255,255,0.3)',
                                }}>
                                  Submissions Received
                                </span>
                                <button
                                  onClick={() => {
                                    refreshAllCounts()
                                    const btn = document.getElementById(\`refresh-\${formId}\`)
                                    if (btn) {
                                      btn.style.transform = 'rotate(360deg)'
                                      setTimeout(() => {
                                        btn.style.transform = 'rotate(0deg)'
                                      }, 500)
                                    }
                                  }}
                                  id={\`refresh-\${formId}\`}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'rgba(255,255,255,0.2)',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    padding: '2px 4px',
                                    transition: 'transform 500ms ease, color 150ms',
                                    marginLeft: '6px',
                                  }}
                                  onMouseEnter={e => {
                                    (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.6)'
                                  }}
                                  onMouseLeave={e => {
                                    (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.2)'
                                  }}
                                  title="Refresh count"
                                >↻</button>
                              </div>
                              <span style={{
                                fontFamily: 'IBM Plex Mono, monospace',
                                fontSize: '12px',
                                fontWeight: 600,
                                background: count > 0 ? 'rgba(0,200,150,0.1)' : 'rgba(255,255,255,0.05)',
                                border: \`1px solid \${count > 0 ? 'rgba(0,200,150,0.25)' : 'rgba(255,255,255,0.08)'}\`,
                                color: count > 0 ? 'rgba(0,220,170,0.9)' : 'rgba(255,255,255,0.3)',
                                borderRadius: '9999px',
                                padding: '4px 12px',
                                minWidth: '32px',
                                textAlign: 'center',
                                transition: 'all 300ms ease',
                              }}>
                                {count}
                              </span>
                            </div>
                          )
                        })()}
`;

content = content.replace(countBadgeTarget, newBadge);

fs.writeFileSync(filePath, content);
console.log('Part 2 updated.');
