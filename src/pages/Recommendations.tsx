import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  Filter,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Sun,
  Clock,
  PowerOff,
  Cpu,
  Thermometer,
  ShieldAlert
} from 'lucide-react'
import { useDataset } from '../context/DatasetContext'
import { getRecommendations } from '../services/api'
import { RecommendationItem } from '../types'
import RecommendationCard from '../components/RecommendationCard'

export default function Recommendations() {
  const { activeDataset } = useDataset()
  const [items, setItems] = useState<RecommendationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  useEffect(() => {
    if (activeDataset) {
      loadRecommendations(activeDataset.id)
    }
  }, [activeDataset?.id])

  const loadRecommendations = async (datasetId: string) => {
    try {
      setLoading(true)
      const data = await getRecommendations(datasetId)
      setItems(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const filteredItems = items.filter((item) => {
    const matchesPriority = priorityFilter === 'all' || item.priority.toLowerCase() === priorityFilter.toLowerCase()
    const matchesCategory = categoryFilter === 'all' || item.category.toLowerCase().includes(categoryFilter.toLowerCase())
    return matchesPriority && matchesCategory
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Intelligent Optimization Recommendations</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Evidence-based, data-driven engineering strategies derived directly from telemetry consumption profiles, peak patterns, and idle periods.
          </p>
        </div>
        <button
          onClick={() => activeDataset && loadRecommendations(activeDataset.id)}
          disabled={loading || !activeDataset}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {/* Engineering Disclaimer Alert */}
      <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Engineering Advisory:</strong> Carbon and energy reduction values are technical estimates derived from telemetry regression baselines and IPCC/CEA emission factors. Actual industrial savings depend on equipment duty cycle constraints and grid dispatch realities.
        </p>
      </div>

      {/* Filter Chips Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        {/* Priority Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500">Priority:</span>
          {['all', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                priorityFilter === p
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500">Domain:</span>
          {['all', 'renewable', 'load shifting', 'standby', 'efficiency', 'hvac'].map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                categoryFilter === c
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
          <span className="text-xs font-medium text-gray-500">Deriving telemetry optimizations...</span>
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((rec) => (
            <RecommendationCard key={rec.id} item={rec} />
          ))}
        </div>
      ) : (
        <div className="bg-white p-12 text-center rounded-xl border border-gray-200 text-gray-400 text-xs">
          No recommendations match the current filters. Reset filters or upload telemetry data to generate insights.
        </div>
      )}
    </div>
  )
}
