import { Submission } from './types'

export type TimeRange = '24h' | '7d' | '30d' | 'all'

export type ChartDataPoint = {
  label: string        // x-axis label e.g. "10:00" or "Mon" or "Jan 5"
  count: number        // submissions in this period
  cumulative: number   // total submissions up to this point
  timestamp: number    // unix ms for sorting
}

export type AnalyticsSummary = {
  total: number
  today: number
  thisWeek: number
  peakHour: string
  peakCount: number
  avgPerDay: number
  lastSubmittedAt: string | null
  growthRate: number   // % change vs previous period
}

// Build chart data points from submissions array
export function buildChartData(
  submissions: Submission[],
  range: TimeRange
): ChartDataPoint[] {
  if (submissions.length === 0) return []
  
  const now = Date.now()
  let points: ChartDataPoint[] = []
  
  if (range === '24h') {
    // Group by hour for last 24 hours
    // Create 24 hourly buckets
    const buckets: Record<number, number> = {}
    for (let i = 23; i >= 0; i--) {
      buckets[now - i * 3600000] = 0
    }
    
    // Create 24 hourly slots
    const slots: ChartDataPoint[] = []
    for (let i = 23; i >= 0; i--) {
      const slotTime = new Date(now - i * 3600000)
      slotTime.setMinutes(0, 0, 0)
      const hourLabel = slotTime.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: false
      })
      slots.push({
        label: hourLabel,
        count: 0,
        cumulative: 0,
        timestamp: slotTime.getTime(),
      })
    }
    
    // Count submissions per slot
    submissions.forEach(sub => {
      const subTime = new Date(sub.submittedAt).getTime()
      const cutoff = now - 24 * 3600000
      if (subTime < cutoff) return
      
      // Find which hour slot this belongs to
      const slotIndex = slots.findIndex((slot, i) => {
        const nextSlot = slots[i + 1]
        if (!nextSlot) return subTime >= slot.timestamp
        return subTime >= slot.timestamp && subTime < nextSlot.timestamp
      })
      if (slotIndex !== -1) slots[slotIndex].count++
    })
    
    points = slots
    
  } else if (range === '7d') {
    // Group by day for last 7 days
    const slots: ChartDataPoint[] = []
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now - i * 86400000)
      day.setHours(0, 0, 0, 0)
      slots.push({
        label: day.toLocaleDateString('en-US', { weekday: 'short' }),
        count: 0,
        cumulative: 0,
        timestamp: day.getTime(),
      })
    }
    
    submissions.forEach(sub => {
      const subTime = new Date(sub.submittedAt)
      subTime.setHours(0, 0, 0, 0)
      const slotIndex = slots.findIndex(s => 
        s.timestamp === subTime.getTime()
      )
      if (slotIndex !== -1) slots[slotIndex].count++
    })
    
    points = slots
    
  } else if (range === '30d') {
    // Group by day for last 30 days
    const slots: ChartDataPoint[] = []
    for (let i = 29; i >= 0; i--) {
      const day = new Date(now - i * 86400000)
      day.setHours(0, 0, 0, 0)
      slots.push({
        label: day.toLocaleDateString('en-US', { 
          month: 'short', day: 'numeric' 
        }),
        count: 0,
        cumulative: 0,
        timestamp: day.getTime(),
      })
    }
    
    submissions.forEach(sub => {
      const subTime = new Date(sub.submittedAt)
      subTime.setHours(0, 0, 0, 0)
      const cutoff = now - 30 * 86400000
      if (subTime.getTime() < cutoff) return
      const slotIndex = slots.findIndex(s => 
        s.timestamp === subTime.getTime()
      )
      if (slotIndex !== -1) slots[slotIndex].count++
    })
    
    points = slots
    
  } else {
    // 'all' — group by day from first submission
    if (submissions.length === 0) return []
    
    const sorted = [...submissions].sort((a, b) => 
      new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
    )
    const firstDate = new Date(sorted[0].submittedAt)
    firstDate.setHours(0, 0, 0, 0)
    const totalDays = Math.ceil(
      (now - firstDate.getTime()) / 86400000
    ) + 1
    
    const slots: ChartDataPoint[] = []
    for (let i = 0; i < totalDays; i++) {
      const day = new Date(firstDate.getTime() + i * 86400000)
      slots.push({
        label: day.toLocaleDateString('en-US', { 
          month: 'short', day: 'numeric' 
        }),
        count: 0,
        cumulative: 0,
        timestamp: day.getTime(),
      })
    }
    
    submissions.forEach(sub => {
      const subTime = new Date(sub.submittedAt)
      subTime.setHours(0, 0, 0, 0)
      const slotIndex = slots.findIndex(s => 
        s.timestamp === subTime.getTime()
      )
      if (slotIndex !== -1) slots[slotIndex].count++
    })
    
    points = slots
  }
  
  // Calculate cumulative totals
  let runningTotal = 0
  
  // For ranges other than 'all', count submissions before range
  if (range !== 'all') {
    const rangeCutoff = range === '24h' 
      ? now - 86400000 
      : range === '7d' 
      ? now - 7 * 86400000 
      : now - 30 * 86400000
    runningTotal = submissions.filter(s => 
      new Date(s.submittedAt).getTime() < rangeCutoff
    ).length
  }
  
  points.forEach(point => {
    runningTotal += point.count
    point.cumulative = runningTotal
  })
  
  return points
}

// Calculate summary statistics
export function buildAnalyticsSummary(
  submissions: Submission[]
): AnalyticsSummary {
  const now = Date.now()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const weekStart = now - 7 * 86400000
  
  const today = submissions.filter(s => 
    new Date(s.submittedAt).getTime() >= todayStart.getTime()
  ).length
  
  const thisWeek = submissions.filter(s => 
    new Date(s.submittedAt).getTime() >= weekStart
  ).length
  
  // Find peak hour (which hour of day has most submissions)
  const hourCounts: Record<number, number> = {}
  submissions.forEach(s => {
    const h = new Date(s.submittedAt).getHours()
    hourCounts[h] = (hourCounts[h] || 0) + 1
  })
  const peakHourNum = Object.entries(hourCounts)
    .sort(([,a], [,b]) => b - a)[0]
  const peakHour = peakHourNum 
    ? `${peakHourNum[0].padStart(2,'0')}:00` 
    : 'N/A'
  const peakCount = peakHourNum ? Number(peakHourNum[1]) : 0
  
  // Average per day since first submission
  const sorted = [...submissions].sort((a, b) => 
    new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
  )
  const firstSub = sorted[0]
  const daysSinceFirst = firstSub 
    ? Math.max(1, Math.ceil(
        (now - new Date(firstSub.submittedAt).getTime()) / 86400000
      ))
    : 1
  const avgPerDay = Math.round((submissions.length / daysSinceFirst) * 10) / 10
  
  // Growth rate: compare this week vs last week
  const lastWeekStart = now - 14 * 86400000
  const lastWeek = submissions.filter(s => {
    const t = new Date(s.submittedAt).getTime()
    return t >= lastWeekStart && t < weekStart
  }).length
  const growthRate = lastWeek === 0 
    ? (thisWeek > 0 ? 100 : 0)
    : Math.round(((thisWeek - lastWeek) / lastWeek) * 100)
  
  const lastSubmission = sorted[sorted.length - 1]
  
  return {
    total: submissions.length,
    today,
    thisWeek,
    peakHour,
    peakCount,
    avgPerDay,
    lastSubmittedAt: lastSubmission?.submittedAt || null,
    growthRate,
  }
}
