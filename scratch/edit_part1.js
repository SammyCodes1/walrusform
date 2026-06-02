const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/app/f/[formId]/page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Add saveSubmissionToIndex before PublicFormPage
const newFunc = `
async function saveSubmissionToIndex(
  formId: string,
  submissionBlobId: string,
  submissionId: string,
  submittedAt: string
) {
  try {
    let index: any = {
      formId,
      schemaBlobId: '',
      submissionBlobIds: [],
      notes: [],
    }
    
    const existingIndex = localStorage.getItem(\`index_\${formId}\`)
    if (existingIndex) {
      try {
        const parsed = JSON.parse(existingIndex)
        if (parsed && typeof parsed === 'object') {
          index = parsed
        }
      } catch {}
    }
    
    if (!Array.isArray(index.submissionBlobIds)) {
      index.submissionBlobIds = []
    }
    
    index.submissionBlobIds.push({
      submissionId,
      blobId: submissionBlobId,
      submittedAt,
      formId,
    })
    
    localStorage.setItem(\`index_\${formId}\`, JSON.stringify(index))
    
    const newCount = index.submissionBlobIds.length
    localStorage.setItem(\`count_\${formId}\`, String(newCount))
    
    localStorage.setItem(
      \`submissions_\${formId}\`,
      JSON.stringify(index.submissionBlobIds)
    )
    
    console.log(\`✅ Saved submission. Total count: \${newCount}\`)
    
    try {
      window.dispatchEvent(new CustomEvent('wf:new_submission', {
        detail: { formId, count: newCount, submittedAt }
      }))
    } catch {}
    
    try {
      const bc = new BroadcastChannel('wf_submissions')
      bc.postMessage({ type: 'NEW_SUBMISSION', formId, count: newCount })
      setTimeout(() => bc.close(), 500)
    } catch {}
    
    return newCount
    
  } catch (err) {
    console.error('Failed to save submission to index:', err)
    return 0
  }
}

`;

content = content.replace('export default function PublicFormPage', newFunc + 'export default function PublicFormPage');

// Inside handleSubmit
const startIndex = content.indexOf('      // 3. GET current index from localStorage');
const endIndexStr = '      } catch (err) {\n        // Index upload or transaction failed but submission is already saved locally\n        console.error(\'Index upload or transaction failed:\', err)\n      }';
const endIndex = content.indexOf(endIndexStr) + endIndexStr.length;

const replacement = `      const newCount = await saveSubmissionToIndex(
        formId,
        submissionBlobId,
        submission.id,
        submission.submittedAt
      )
      console.log('Submission saved. New count:', newCount)
      
      try {
        const currentIndex = JSON.parse(
          localStorage.getItem(\`index_\${formId}\`) || '{}'
        )
        uploadJSONToWalrus(currentIndex)
          .then(newIndexBlobId => {
            localStorage.setItem(\`index_blobid_\${formId}\`, newIndexBlobId)
          })
          .catch(err => console.warn('Index upload failed:', err))
      } catch {}
      
      console.log('✅ Form submitted successfully. Count saved.')`;

content = content.substring(0, startIndex) + replacement + content.substring(endIndex);

fs.writeFileSync(filePath, content);
console.log('Part 1 updated.');
