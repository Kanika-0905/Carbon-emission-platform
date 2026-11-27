import React, { useState } from 'react'
import { Sparkles, ChevronDown, ChevronUp, CheckCircle, ArrowRight, ShieldAlert } from 'lucide-react'
import { RecommendationItem } from '../types'

interface RecommendationCardProps {
  item: RecommendationItem
}

export default function RecommendationCard({ item }: RecommendationCardProps) {
  const [expanded, setExpanded] = useState(false)

  const priorityStyles = {
    High: 'bg-rose-50 text-rose-700 border-rose-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Low: 'bg-blue-50 text-blue-700 border-blue-200'
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-5 hover:border-emerald-300 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
              priorityStyles[item.priority] || priorityStyles.Medium
            }`}
          >
            {item.priority} Priority
          </span>
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
            {item.category}
          </span>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-emerald-600">
            ~{item.estimated_pct_saving}% Target Cut
          </div>
          <div className="text-[11px] text-gray-400">
            {item.estimated_co2_saving_kg > 0 ? `~${item.estimated_co2_saving_kg} kg CO₂e` : 'Efficiency Boost'}
          </div>
        </div>
      </div>

      <h4 className="text-sm font-bold text-gray-900 mt-2.5">{item.title}</h4>
      <p className="text-xs text-gray-600 mt-1 leading-relaxed">{item.reason}</p>

      {/* Supporting Telemetry Evidence */}
      <div className="mt-3 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-600">
        <span className="font-semibold text-gray-700">Data Evidence: </span>
        <span>{item.supporting_data}</span>
      </div>

      {/* Actionable Steps Accordion */}
      {item.actionable_steps && item.actionable_steps.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            <span>Recommended Engineering Actions ({item.actionable_steps.length})</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {expanded && (
            <ul className="mt-2.5 space-y-2 text-xs text-gray-700">
              {item.actionable_steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-emerald-50/50 p-2 rounded-md">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
