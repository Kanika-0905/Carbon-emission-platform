import React from 'react'

interface ChartCardProps {
  title: string
  subtitle?: string
  badge?: string
  headerRight?: React.ReactNode
  children: React.ReactNode
  height?: string
}

export default function ChartCard({
  title,
  subtitle,
  badge,
  headerRight,
  children,
  height = 'h-72'
}: ChartCardProps) {
  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-gray-900">{title}</h3>
            {badge && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {headerRight && <div>{headerRight}</div>}
      </div>

      <div className={`w-full ${height} flex items-center justify-center`}>
        {children}
      </div>
    </div>
  )
}
