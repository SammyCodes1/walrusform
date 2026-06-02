const fs = require('fs');
const path = require('path');

const adminPath = path.join(__dirname, '../src/app/admin/[formId]/page.tsx');
let adminContent = fs.readFileSync(adminPath, 'utf8');

const mainGridStart = '          {/* MAIN GRID */}\n          <div className="grid grid-cols-1 md:grid-cols-3 gap-[28px]">';
const gridStartIndex = adminContent.indexOf(mainGridStart);

if (gridStartIndex !== -1) {
  // Find where the grid ends
  const submissionModalTarget = '          {/* SUBMISSION DETAIL MODAL */}';
  const gridEndIndex = adminContent.indexOf(submissionModalTarget);

  if (gridEndIndex !== -1) {
    // Extract the pieces we want to keep
    const gridContent = adminContent.substring(gridStartIndex, gridEndIndex);

    // 1. Stats card
    const statsCardStart = '              {/* Stats card */}';
    const statsCardEnd = '              {/* Filter bar */}';
    const statsCard = gridContent.substring(
      gridContent.indexOf(statsCardStart),
      gridContent.indexOf(statsCardEnd)
    ).replace('              {/* Stats card */}', '{/* STATS ROW */}');

    // 2. Chart
    const chartStart = '              {/* Submissions chart */}';
    const chartEndMatch = gridContent.match(/              <SubmissionChart[\s\S]*?\/>/);
    const chart = chartEndMatch ? chartEndMatch[0] : '';

    // 3. Filter bar
    const filterStart = '              {/* Filter bar */}';
    const filterEndMatch = gridContent.match(/              <FilterBar[\s\S]*?\/>/);
    const filterBar = filterEndMatch ? filterEndMatch[0] : '';

    // 4. Submissions list
    const listStart = '              {/* Submissions list */}';
    const listEnd = '            </div>\n\n            {/* Right content area: details chart / selected submission */}';
    const list = gridContent.substring(
      gridContent.indexOf(listStart),
      gridContent.indexOf(listEnd)
    ).replace('max-h-[480px]', ''); // remove max height so it grows naturally
    
    // In list, also we need to change the flex direction or layout if necessary, 
    // but the user said "SUBMISSIONS GRID - single column, full width".
    // So making it take full width is naturally achieved if it's in a single col flex layout.
    // Also we need to make sure the item opens the modal.
    // The onClick already calls handleSelectSubmission, which sets selectedSubmission and opens modal.
    // Wait, earlier it was:
    // const handleSelectSubmission = (sub: Submission) => {
    //   setSelectedSubmission(sub)
    //   setIsModalOpen(true)
    // }
    // It already opens the modal!

    // Put it all together
    const newMainGrid = `          {/* MAIN LAYOUT */}
          <div className="flex flex-col gap-[28px]">
${statsCard}
            {/* ANALYTICS CHART */}
${chart}

${filterBar}

${list}
          </div>\n\n`;

    adminContent = adminContent.substring(0, gridStartIndex) + newMainGrid + adminContent.substring(gridEndIndex);
    
    // Add loading state to Submissions list heading
    // replace `Responses ({sortedSubmissions.length})` with the loading spinner or manual refresh
    const responsesHeading = `                  <span className={\`\${ibmPlexMono.className} text-[10px] uppercase tracking-[0.08em] text-zinc-500 font-bold\`}>
                    Responses ({sortedSubmissions.length})
                  </span>`;
                  
    const responsesWithRefresh = `<div className="flex items-center gap-4">
                  <span className={\`\${ibmPlexMono.className} text-[10px] uppercase tracking-[0.08em] text-zinc-500 font-bold\`}>
                    Responses ({sortedSubmissions.length})
                  </span>
                  <button
                    onClick={() => loadSubmissions(formId)}
                    disabled={isLoadingSubmissions}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '9999px',
                      color: 'rgba(255,255,255,0.4)',
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      padding: '5px 14px',
                      cursor: isLoadingSubmissions ? 'not-allowed' : 'pointer',
                      transition: 'all 150ms ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {isLoadingSubmissions ? (
                      <>
                        <span style={{
                          width: '10px', height: '10px',
                          borderRadius: '50%',
                          border: '1.5px solid rgba(255,255,255,0.1)',
                          borderTop: '1.5px solid rgba(255,255,255,0.5)',
                          animation: 'spin 0.8s linear infinite',
                          display: 'inline-block',
                        }} />
                        Loading...
                      </>
                    ) : (
                      '↻ Refresh'
                    )}
                  </button>
                </div>`;
                
    adminContent = adminContent.replace(responsesHeading, responsesWithRefresh);
    
    const loadingStateUI = `                {isLoadingSubmissions && submissions.length === 0 && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '60px 40px',
                    gap: '16px',
                  }}>
                    <div style={{
                      width: '32px', height: '32px',
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.1)',
                      borderTop: '2px solid rgba(120,40,200,0.8)',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                    <div style={{
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'rgba(255,255,255,0.3)',
                    }}>
                      Loading submissions from Walrus...
                    </div>
                  </div>
                )}`;
                
    const emptyStateTarget = `                {sortedSubmissions.length === 0 ? (
                  <div className="bg-zinc-950/40 border border-zinc-900 rounded-2xl p-8 text-center text-zinc-500 text-xs font-medium">
                    No submissions match filters.
                  </div>
                ) : (`;
                
    const emptyStateReplacement = `                {isLoadingSubmissions && submissions.length === 0 ? (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '60px 40px',
                    gap: '16px',
                  }}>
                    <div style={{
                      width: '32px', height: '32px',
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.1)',
                      borderTop: '2px solid rgba(120,40,200,0.8)',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                    <div style={{
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'rgba(255,255,255,0.3)',
                    }}>
                      Loading submissions from Walrus...
                    </div>
                  </div>
                ) : sortedSubmissions.length === 0 ? (
                  <div className="bg-zinc-950/40 border border-zinc-900 rounded-2xl p-8 text-center text-zinc-500 text-xs font-medium">
                    No submissions match filters.
                  </div>
                ) : (`
    adminContent = adminContent.replace(emptyStateTarget, emptyStateReplacement);
  }
}

fs.writeFileSync(adminPath, adminContent);
console.log('admin/page.tsx part 2 updated.');
