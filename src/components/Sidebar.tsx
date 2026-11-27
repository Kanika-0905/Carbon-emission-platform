import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Database,
  Cpu,
  TrendingUp,
  Sliders,
  Sparkles,
  FileText,
  Settings,
  Leaf,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { useDataset } from '../context/DatasetContext'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/datasets', label: 'Data Ingestion', icon: Database },
  { to: '/preprocessing', label: 'Data Preprocessing', icon: Cpu },
  { to: '/predict', label: 'ML Prediction', icon: TrendingUp },
  { to: '/optimize', label: 'Scenario Optimization', icon: Sliders },
  { to: '/recommendations', label: 'Recommendations', icon: Sparkles },
  { to: '/reports', label: 'Reports & Export', icon: FileText },
  { to: '/settings', label: 'System Settings', icon: Settings },
]

export default function Sidebar() {
  const { activeDataset } = useDataset()

  return (
    <aside className="w-64 bg-white border-r border-gray-200 shadow-sm h-screen sticky top-0 flex flex-col z-20">
      {/* Brand Header */}
      <div className="p-4 border-b border-gray-100 flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-emerald-200">
          <Leaf className="w-6 h-6" />
        </div>
        <div>
          <div className="font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
            <span>ICOP</span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded">v1.0</span>
          </div>
          <div className="text-xs text-gray-500 font-medium">Carbon Optimization</div>
        </div>
      </div>

      {/* Active Dataset Status Widget */}
      <div className="mx-3 mt-3 p-2.5 bg-gray-50 border border-gray-200 rounded-lg">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1 flex items-center justify-between">
          <span>Active Dataset</span>
          {activeDataset ? (
            <span className="flex items-center text-emerald-600 text-[10px] gap-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live
            </span>
          ) : (
            <span className="text-amber-500 text-[10px]">None</span>
          )}
        </div>
        <div className="text-xs font-medium text-gray-800 truncate" title={activeDataset?.name || 'No Dataset Selected'}>
          {activeDataset?.name || 'No Dataset Selected'}
        </div>
        {activeDataset && (
          <div className="text-[11px] text-gray-500 mt-0.5">
            {activeDataset.row_count.toLocaleString()} rows • {activeDataset.is_demo ? 'Benchmark Demo' : 'Custom Data'}
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="p-3 flex-1 overflow-y-auto space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold border-l-4 border-emerald-600 shadow-xs'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500">
        <div className="flex items-center justify-between text-[11px]">
          <span>FastAPI Engine</span>
          <span className="text-emerald-600 font-semibold">Online</span>
        </div>
        <div className="text-[10px] text-gray-400 mt-1">
          Scikit-Learn ML • SQLite Persistent
        </div>
      </div>
    </aside>
  )
}
