import React from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KPICardProps {
  title: string
  value: string | number
  unit?: string
  delta?: string
  trend?: 'up' | 'down' | 'neutral'
  badge?: string
  subtitle?: string
  icon?: React.ReactNode
  color?: 'emerald' | 'blue' | 'amber' | 'slate'
}

export default function KPICard({
  title,
  value,
  unit,
  delta,
  trend,
  badge,
  subtitle,
  icon,
  color = 'emerald'
}: KPICardProps) {
  const colorMap = {
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    slate: 'bg-gray-100 text-gray-700 border-gray-200'
  }

  return (
    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{title}</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-gray-900 tracking-tight">{value}</span>
            {unit && <span className="text-sm font-medium text-gray-500">{unit}</span>}
          </div>
        </div>
        {icon && (
          <div className={`p-2.5 rounded-lg border ${colorMap[color]}`}>
            {icon}
          </div>
        )}
      </div>

      {(delta || subtitle || badge) && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
          {delta && (
            <div
              className={`flex items-center gap-1 font-semibold ${
                trend === 'down'
                  ? 'text-emerald-600'
                  : trend === 'up'
                  ? 'text-rose-600'
                  : 'text-gray-500'
              }`}
            >
              {trend === 'down' && <TrendingDown className="w-3.5 h-3.5" />}
              {trend === 'up' && <TrendingUp className="w-3.5 h-3.5" />}
              {trend === 'neutral' && <Minus className="w-3.5 h-3.5" />}
              <span>{delta}</span>
            </div>
          )}
          {subtitle && <span className="text-gray-500 truncate">{subtitle}</span>}
          {badge && (
            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium text-[11px]">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
