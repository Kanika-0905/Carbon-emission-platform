import React from 'react'
import { Database, PlusCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import { useDataset } from '../context/DatasetContext'

export default function Header() {
  const { datasets, activeDataset, setActiveDatasetId, loadBenchmarkDemo, loading } = useDataset()

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-10 shadow-xs">
      {/* Title & Status */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-base font-bold text-gray-900 leading-tight">
            Intelligent Carbon Optimization Platform (ICOP)
          </h1>
          <p className="text-xs text-gray-500">
            Real-time Telemetry, Machine Learning Predictions & Scenario Engineering
          </p>
        </div>
      </div>

      {/* Dataset Selector & Quick Actions */}
      <div className="flex items-center gap-3">
        {/* Dataset Switcher Dropdown */}
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs">
          <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="text-gray-500 font-medium">Dataset:</span>
          <select
            value={activeDataset?.id || ''}
            onChange={(e) => setActiveDatasetId(e.target.value)}
            disabled={datasets.length === 0}
            className="bg-transparent font-semibold text-gray-800 focus:outline-hidden cursor-pointer"
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.row_count} rows){d.is_demo ? ' [Demo]' : ''}
              </option>
            ))}
            {datasets.length === 0 && <option value="">No datasets available</option>}
          </select>
        </div>

        {/* Load Demo Dataset Shortcut */}
        {(!activeDataset || !activeDataset.is_demo) && (
          <button
            onClick={loadBenchmarkDemo}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
            title="Load standard 45-day benchmark demo dataset"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Load Demo Data</span>
          </button>
        )}

        {/* Backend Connectivity Status */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>FastAPI Live</span>
        </div>
      </div>
    </header>
  )
}
