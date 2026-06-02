const fs = require('fs');
const path = require('path');

const shareUrlPath = path.join(__dirname, '../src/lib/shareUrl.ts');
let shareUrlContent = fs.readFileSync(shareUrlPath, 'utf8');

shareUrlContent = shareUrlContent.replace(
  'export function buildFormShareUrl(\n  formId: string,\n  schemaBlobId?: string | null\n): string {',
  'export function buildFormShareUrl(\n  formId: string,\n  schemaBlobId?: string | null,\n  indexBlobId?: string | null\n): string {'
);

const idxCheck = `  let idxParam = indexBlobId ? \`&idx=\${indexBlobId}\` : ''
  if (!indexBlobId && typeof window !== 'undefined') {
    const localIdx = localStorage.getItem(\`wf_index_ptr_\${formId}\`)
    if (localIdx) idxParam = \`&idx=\${localIdx}\`
  }
`;

shareUrlContent = shareUrlContent.replace(
  `  if (schemaBlobId && schemaBlobId.length > 10) {\n    return \`\${base}/f/\${formId}?blob=\${schemaBlobId}\`\n  }`,
  idxCheck + `  if (schemaBlobId && schemaBlobId.length > 10) {\n    return \`\${base}/f/\${formId}?blob=\${schemaBlobId}\${idxParam}\`\n  }`
);

shareUrlContent = shareUrlContent.replace(
  `    if (direct) return \`\${base}/f/\${formId}?blob=\${direct}\``,
  `    if (direct) return \`\${base}/f/\${formId}?blob=\${direct}\${idxParam}\``
);

shareUrlContent = shareUrlContent.replace(
  `          return \`\${base}/f/\${formId}?blob=\${parsed.schemaBlobId}\``,
  `          return \`\${base}/f/\${formId}?blob=\${parsed.schemaBlobId}\${idxParam}\``
);

shareUrlContent = shareUrlContent.replace(
  `export function copyFormLink(\n  formId: string,\n  schemaBlobId?: string | null\n): Promise<void> {`,
  `export function copyFormLink(\n  formId: string,\n  schemaBlobId?: string | null,\n  indexBlobId?: string | null\n): Promise<void> {`
);

shareUrlContent = shareUrlContent.replace(
  `  const url = buildFormShareUrl(formId, schemaBlobId)`,
  `  const url = buildFormShareUrl(formId, schemaBlobId, indexBlobId)`
);

fs.writeFileSync(shareUrlPath, shareUrlContent);
console.log('shareUrl.ts updated.');

// ─── BUILDER PAGE ───

const builderPath = path.join(__dirname, '../src/app/builder/page.tsx');
let builderContent = fs.readFileSync(builderPath, 'utf8');

builderContent = builderContent.replace(
  `import { initFormIndex, addOwnedFormId } from '@/lib/adminStorage'`,
  `import { initFormIndex, addOwnedFormId } from '@/lib/adminStorage'\nimport { initializeSubmissionIndex } from '@/lib/submissionIndex'`
);

const step2Target = `      // Step 2: Creating empty submission index on Walrus
      setPublishStep(2)
      const emptyIndex: FormIndex = {
        formId: schema.id,
        schemaBlobId,
        submissionBlobIds: [],
        notes: [],
      }
      const indexBlobId = await uploadJSONToWalrus(emptyIndex)`;

const step2Replacement = `      // Step 2: Creating empty submission index on Walrus
      setPublishStep(2)
      let indexBlobId = ''
      try {
        indexBlobId = await initializeSubmissionIndex(schema.id, schemaBlobId)
        console.log('Index initialized:', indexBlobId)
      } catch (err) {
        console.error('Index init failed:', err)
      }
      
      // Store indexBlobId pointer
      if (indexBlobId) {
        localStorage.setItem(\`wf_index_ptr_\${schema.id}\`, indexBlobId)
      }`;

builderContent = builderContent.replace(step2Target, step2Replacement);

const newRecordTarget = `        const newRecord = {
          formId,
          title: schema.title,
          description: schema.description || '',
          schemaBlobId,`;

const newRecordReplacement = `        const newRecord = {
          formId,
          title: schema.title,
          description: schema.description || '',
          schemaBlobId,
          indexBlobId,`;

builderContent = builderContent.replace(newRecordTarget, newRecordReplacement);

builderContent = builderContent.replace(
  `                      value={buildFormShareUrl(publishedFormId, publishedBlobId)}`,
  `                      value={buildFormShareUrl(publishedFormId, publishedBlobId, localStorage.getItem(\`wf_index_ptr_\${publishedFormId}\`))}`
);

fs.writeFileSync(builderPath, builderContent);
console.log('builder/page.tsx updated.');
