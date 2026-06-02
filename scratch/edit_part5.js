const fs = require('fs');
const path = require('path');

const formPagePath = path.join(__dirname, '../src/app/f/[formId]/page.tsx');
let formContent = fs.readFileSync(formPagePath, 'utf8');

formContent = formContent.replace(
  `import { getFormFromRegistry, buildSubmitResponseTransaction, getSuiClient } from '@/lib/sui'`,
  `import { getFormFromRegistry, buildSubmitResponseTransaction, getSuiClient } from '@/lib/sui'\nimport { addSubmissionToIndex } from '@/lib/submissionIndex'`
);

formContent = formContent.replace(
  `  const blobIdFromUrl = searchParams?.get('blob')`,
  `  const blobIdFromUrl = searchParams?.get('blob')\n  const idxFromUrl = searchParams?.get('idx')`
);

const fetchUrlTarget = `        if (blobIdFromUrl && blobIdFromUrl.length > 10) {
          console.log('Fetching from URL blob param:', blobIdFromUrl)`;

const fetchUrlReplacement = `        if (idxFromUrl) {
          localStorage.setItem(\`wf_index_ptr_\${formId}\`, idxFromUrl)
          console.log('Index pointer saved from URL:', idxFromUrl)
        }

        if (blobIdFromUrl && blobIdFromUrl.length > 10) {
          console.log('Fetching from URL blob param:', blobIdFromUrl)`;

formContent = formContent.replace(fetchUrlTarget, fetchUrlReplacement);

const handleSubmitTarget = `      // 2. Upload submission JSON to Walrus
      const submissionBlobId = await uploadSubmission(submission)
      submission.blobId = submissionBlobId

      const newCount = await saveSubmissionToIndex(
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
      
      console.log('✅ Form submitted successfully. Count saved.')
      setSubmittedBlobId(submissionBlobId)
      setIsSubmitted(true)`;

const handleSubmitReplacement = `      // 2. Upload submission JSON to Walrus
      const submissionBlobId = await uploadSubmission(submission)
      submission.blobId = submissionBlobId
      
      console.log('Submission uploaded to Walrus:', submissionBlobId)
      
      // 4. Add to Walrus index (THIS IS THE KEY STEP)
      const newIndexBlobId = await addSubmissionToIndex(formId, {
        submissionId: submission.id,
        blobId: submissionBlobId,
        submittedAt: submission.submittedAt,
        formId,
      })
      
      console.log('✅ Added to index. New index blob:', newIndexBlobId)
      
      console.log('✅ Form submitted successfully. Count saved.')
      setSubmittedBlobId(submissionBlobId)
      setIsSubmitted(true)`;

formContent = formContent.replace(handleSubmitTarget, handleSubmitReplacement);

fs.writeFileSync(formPagePath, formContent);
console.log('f/[formId]/page.tsx updated.');
