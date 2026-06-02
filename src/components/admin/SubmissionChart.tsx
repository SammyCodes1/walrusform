'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import {
  buildChartData,
  buildAnalyticsSummary,
  TimeRange,
  ChartDataPoint,
  AnalyticsSummary,
} from '@/lib/analyticsHelpers'
import { Submission } from '@/lib/types'
import { Syne, IBM_Plex_Mono, Inter } from 'next/font/google'

const syne = Syne({
  subsets: ['latin'],
  weight: ['700'],
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['600', '700'],
})

interface SubmissionChartProps {
  submissions: Submission[]
  isLive: boolean
  lastUpdated: Date | null
  onRefresh: () => Promise<void>
}

export default function SubmissionChart({
  submissions,
  isLive,
  lastUpdated,
  onRefresh,
}: SubmissionChartProps) {
  const [activeRange, setActiveRange] = useState<TimeRange>('7d')
  const [chartType, setChartType] = useState<'bar' | 'cumulative'>('bar')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [newSubmissionFlash, setNewSubmissionFlash] = useState(false)

  // Derived calculations
  const chartData = useMemo(() => {
    return buildChartData(submissions, activeRange)
  }, [submissions, activeRange])

  const summary = useMemo(() => {
    return buildAnalyticsSummary(submissions)
  }, [submissions])

  // Watch for new submissions to trigger flash pulse
  const prevLengthRef = useRef(submissions.length)
  useEffect(() => {
    if (submissions.length > prevLengthRef.current) {
      setNewSubmissionFlash(true)
      const timer = setTimeout(() => {
        setNewSubmissionFlash(false)
      }, 2000)
      prevLengthRef.current = submissions.length
      return () => clearTimeout(timer)
    }
    prevLengthRef.current = submissions.length
  }, [submissions.length])

  // Time formatting helper
  const formatTimeAgo = (date: Date | null): string => {
    if (!date) return 'never'
    const secs = Math.floor((Date.now() - date.getTime()) / 1000)
    if (secs < 10) return 'just now'
    if (secs < 60) return `${secs}s ago`
    const mins = Math.floor(secs / 60)
    if (mins < 60) return `${mins}m ago`
    return `${Math.floor(mins / 60)}h ago`
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true)
    await onRefresh()
    setIsRefreshing(false)
  }

  return (
    <div className="bg-white/[0.025] border border-white/[0.07] rounded-[20px] p-[28px] mb-[24px] relative overflow-hidden shadow-xl select-none">
      {/* Pulse styles */}
      <style>{`
        @keyframes pulseRing {
          0% { box-shadow: 0 0 0 0 rgba(0, 200, 150, 0.4); }
          70% { box-shadow: 0 0 0 6px rgba(0, 200, 150, 0); }
          100% { box-shadow: 0 0 0 0 rgba(0, 200, 150, 0); }
        }
        .animate-pulse-ring-live {
          animation: pulseRing 2s ease-out infinite;
        }
      `}</style>

      {/* TOP GRADIENT LINE */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-600 via-indigo-500 to-teal-400 w-full" />

      {/* CARD HEADER ROW */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-[24px]">
        {/* Left Side Info */}
        <div className="flex flex-col">
          <div className="flex items-center gap-[12px]">
            <h2 className={`${syne.className} text-[18px] font-bold text-white tracking-[-0.02em]`}>
              Submission Analytics
            </h2>

            {isLive && (
              <div className="flex items-center gap-[6px]">
                <div className="relative w-[8px] h-[8px] flex items-center justify-center overflow-visible">
                  <div
                    className="absolute inset-0 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: newSubmissionFlash ? 'rgba(0, 220, 170, 1)' : 'rgba(0, 200, 150, 0.8)',
                      boxShadow: newSubmissionFlash ? '0 0 12px rgba(0, 220, 170, 0.9)' : '0 0 6px rgba(0, 200, 150, 0.4)',
                    }}
                  />
                  <div className="absolute inset-[-4px] rounded-full border border-[#00c896]/40 animate-pulse-ring-live" />
                </div>
                <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.12em] text-[#00c896]/80 font-bold`}>
                  LIVE
                </span>
              </div>
            )}
          </div>
          <span className={`${ibmPlexMono.className} text-[10px] text-white/20 mt-[4px]`}>
            Updated {formatTimeAgo(lastUpdated)}
          </span>
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-[10px] flex-wrap">
          {/* Refresh Button */}
          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleManualRefresh}
            className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.06em] px-[14px] py-[6px] bg-white/[0.04] border border-white/[0.08] hover:border-white/20 hover:bg-white/[0.08] text-white/60 hover:text-white rounded-full cursor-pointer transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none flex items-center gap-1.5`}
          >
            {isRefreshing ? (
              <>
                <div className="w-[10px] h-[10px] rounded-full border-2 border-white/20 border-t-white animate-spin-circle" />
                <span>Refreshing...</span>
              </>
            ) : (
              <>
                <span>↻</span>
                <span>Refresh</span>
              </>
            )}
          </button>

          {/* Chart Type Toggle */}
          <div className="flex items-center gap-1.5 bg-white/[0.02] border border-white/[0.06] rounded-full p-[3px]">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`${ibmPlexMono.className} text-[9px] uppercase px-[10px] py-[5px] rounded-full cursor-pointer transition-all duration-150 focus:outline-none ${
                chartType === 'bar'
                  ? 'border border-purple-500/40 bg-purple-500/10 text-purple-400 font-bold'
                  : 'border border-transparent bg-transparent text-white/30 hover:text-white/65'
              }`}
            >
              Submissions
            </button>
            <button
              type="button"
              onClick={() => setChartType('cumulative')}
              className={`${ibmPlexMono.className} text-[9px] uppercase px-[10px] py-[5px] rounded-full cursor-pointer transition-all duration-150 focus:outline-none ${
                chartType === 'cumulative'
                  ? 'border border-purple-500/40 bg-purple-500/10 text-purple-400 font-bold'
                  : 'border border-transparent bg-transparent text-white/30 hover:text-white/65'
              }`}
            >
              Cumulative
            </button>
          </div>
        </div>
      </div>

      {/* MINI STATS ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-[12px] mb-[24px]">
        {/* Today */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-[12px] p-[12px_16px] flex flex-col">
          <span
            className={`${syne.className} text-[22px] font-bold tracking-[-0.03em]`}
            style={{ color: summary.today > 0 ? 'rgba(0, 220, 170, 0.9)' : '#FFFFFF' }}
          >
            {summary.today}
          </span>
          <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] text-white/25 mt-[3px] font-bold`}>
            Today
          </span>
        </div>

        {/* This Week */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-[12px] p-[12px_16px] flex flex-col">
          <span className={`${syne.className} text-[22px] font-bold text-white tracking-[-0.03em]`}>
            {summary.thisWeek}
          </span>
          <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] text-white/25 mt-[3px] font-bold`}>
            This Week
          </span>
        </div>

        {/* Average per Day */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-[12px] p-[12px_16px] flex flex-col">
          <span className={`${syne.className} text-[22px] font-bold text-white tracking-[-0.03em]`}>
            {summary.avgPerDay}
          </span>
          <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] text-white/25 mt-[3px] font-bold`}>
            Avg / Day
          </span>
        </div>

        {/* Growth Rate */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-[12px] p-[12px_16px] flex flex-col">
          {summary.growthRate > 0 ? (
            <span className={`${syne.className} text-[22px] font-bold text-[#00dda0]/90 tracking-[-0.03em]`}>
              ↑ {summary.growthRate}%
            </span>
          ) : summary.growthRate < 0 ? (
            <span className={`${syne.className} text-[22px] font-bold text-red-500/80 tracking-[-0.03em]`}>
              ↓ {Math.abs(summary.growthRate)}%
            </span>
          ) : (
            <span className={`${syne.className} text-[22px] font-bold text-white/40 tracking-[-0.03em]`}>
              → 0%
            </span>
          )}
          <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] text-white/25 mt-[3px] font-bold`}>
            vs Last Week
          </span>
        </div>
      </div>

      {/* TIME RANGE SELECTOR */}
      <div className="flex items-center gap-[6px] mb-[20px]">
        <span className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] text-white/20 font-bold mr-[10px] self-center`}>
          {"RANGE"}
        </span>
        <div className="flex gap-[6px] items-center">
          {(['24h', '7d', '30d', 'all'] as const).map((r) => {
            const isActive = activeRange === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => setActiveRange(r)}
                className={`${ibmPlexMono.className} text-[9px] uppercase px-[10px] py-[5px] rounded-full cursor-pointer transition-all duration-150 focus:outline-none ${
                  isActive
                    ? 'border border-[#00b4a0]/40 bg-[#00b4a0]/10 text-[#00dda0]/90 font-bold'
                    : 'border border-white/[0.08] bg-transparent text-white/30 hover:text-white/65'
                }`}
              >
                {r}
              </button>
            )
          })}
        </div>
      </div>

      {/* CHART AREA */}
      <div className="h-[260px] relative w-full">
        {submissions.length === 0 ? (
          <div className="h-[260px] w-full flex flex-col items-center justify-center border border-dashed border-white/[0.05] rounded-[12px] bg-white/[0.005]">
            <span className="text-[36px] opacity-20 mb-[12px] select-none">📊</span>
            <h3 className={`${ibmPlexMono.className} text-[12px] text-white/20 font-bold uppercase`}>
              No submissions yet
            </h3>
            <p className={`${ibmPlexMono.className} text-[10px] text-white/12 mt-[6px] tracking-wider`}>
              Data will appear here as forms are filled
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSubmissions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                </linearGradient>

                <linearGradient id="colorCumulative" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00C9A7" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#00C9A7" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />

              <XAxis
                dataKey="label"
                stroke="transparent"
                tick={{
                  fill: 'rgba(255,255,255,0.25)',
                  fontSize: 10,
                  fontFamily: 'IBM Plex Mono',
                }}
                tickLine={false}
                axisLine={false}
                interval={chartData.length > 20 ? 'preserveStartEnd' : 0}
              />

              <YAxis
                stroke="transparent"
                tick={{
                  fill: 'rgba(255,255,255,0.25)',
                  fontSize: 10,
                  fontFamily: 'IBM Plex Mono',
                }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={30}
              />

              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div
                      style={{
                        background: '#06060F',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        boxShadow: '0 16px 48px rgba(0,0,0,0.8)',
                      }}
                    >
                      <div
                        style={{
                          fontFamily: 'IBM Plex Mono',
                          fontSize: '10px',
                          color: 'rgba(255,255,255,0.4)',
                          letterSpacing: '0.08em',
                          marginBottom: '8px',
                        }}
                      >
                        {label}
                      </div>
                      {payload.map((p: any) => (
                        <div
                          key={p.dataKey}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '4px',
                          }}
                        >
                          <div
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              background: p.color,
                            }}
                          />
                          <span
                            style={{
                              fontFamily: 'IBM Plex Mono',
                              fontSize: '11px',
                              color: 'rgba(255,255,255,0.6)',
                              letterSpacing: '0.06em',
                            }}
                          >
                            {p.dataKey === 'count' ? 'NEW' : 'TOTAL'}:
                          </span>
                          <span
                            style={{
                              fontFamily: 'var(--font-syne), Syne, sans-serif',
                              fontSize: '16px',
                              fontWeight: '700',
                              color: '#FFFFFF',
                            }}
                          >
                            {p.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                }}
              />

              {chartType === 'bar' ? (
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fill="url(#colorSubmissions)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: '#7C3AED',
                    stroke: '#FFFFFF',
                    strokeWidth: 2,
                  }}
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              ) : (
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#00C9A7"
                  strokeWidth={2}
                  fill="url(#colorCumulative)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: '#00C9A7',
                    stroke: '#FFFFFF',
                    strokeWidth: 2,
                  }}
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              )}

              {/* Reference line at today start (only for 7d/30d/all) */}
              {activeRange !== '24h' && (
                <ReferenceLine
                  x={new Date().toLocaleDateString('en-US', {
                    weekday: 'short',
                  })}
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="4 4"
                  label={{
                    value: 'TODAY',
                    fill: 'rgba(255,255,255,0.2)',
                    fontSize: 9,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* CHART FOOTER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mt-[16px]">
        {/* Insights */}
        <div className="flex flex-col">
          <span className={`${ibmPlexMono.className} text-[10px] text-white/20`}>
            Peak: {summary.peakHour} ({summary.peakCount} submissions)
          </span>
          <span className={`${ibmPlexMono.className} text-[10px] text-white/15 mt-[2px]`}>
            {summary.lastSubmittedAt
              ? `Last response: ${formatTimeAgo(new Date(summary.lastSubmittedAt))}`
              : 'No submissions yet'}
          </span>
        </div>

        {/* Color Legend */}
        <div className="flex items-center gap-[16px] mt-1 sm:mt-0">
          <div className="flex items-center gap-[6px]">
            <div className="w-[8px] h-[8px] rounded-full bg-[#7C3AED]" />
            <span className={`${ibmPlexMono.className} text-[9px] text-white/30 font-bold`}>
              NEW SUBMISSIONS
            </span>
          </div>

          <div className="flex items-center gap-[6px]">
            <div className="w-[8px] h-[8px] rounded-full bg-[#00C9A7]" />
            <span className={`${ibmPlexMono.className} text-[9px] text-white/30 font-bold`}>
              CUMULATIVE
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
