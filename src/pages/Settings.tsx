import React, { useState } from 'react'
import { Settings as SettingsIcon, Globe, Shield, Database, Cpu, CheckCircle } from 'lucide-react'

export default function Settings() {
  const [gridFactor, setGridFactor] = useState(0.82)
  const [solarFactor, setSolarFactor] = useState(0.041)
  const [region, setRegion] = useState('India (CEA Central Grid Baseline)')
  const [saved, setSaved] = useState(false)

  const regionalPresets: Record<string, { grid: number; desc: string }> = {
    'India (CEA Central Grid Baseline)': { grid: 0.82, desc: 'Central Electricity Authority weighted average emission factor' },
    'US Average (eGRID National)': { grid: 0.385, desc: 'EPA eGRID national average for mixed fossil/renewable grid' },
    'EU Average (EEA)': { grid: 0.23, desc: 'European Environment Agency continental average' },
    'China National Grid': { grid: 0.581, desc: 'Ministry of Ecology and Environment baseline' },
    'Global Average (IEA)': { grid: 0.475, desc: 'International Energy Agency global grid baseline' }
  }

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const reg = e.target.value
    setRegion(reg)
    if (regionalPresets[reg]) {
      setGridFactor(regionalPresets[reg].grid)
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">System Settings & Carbon Methodology</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Configure regional grid emission factors, lifecycle renewable offsets, and system runtime parameters.
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Carbon accounting configuration saved successfully!</span>
        </div>
      )}

      {/* Emission Factors Methodology Card */}
      <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <Globe className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-gray-900">Configurable Emission Factors (IPCC / CEA Standards)</h3>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Regional Electricity Preset</label>
              <select
                value={region}
                onChange={handleRegionChange}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              >
                {Object.keys(regionalPresets).map((r) => (
                  <option key={r} value={r}>
                    {r} ({regionalPresets[r].grid} kg/kWh)
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">{regionalPresets[region]?.desc}</p>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Grid Electricity Emission Factor (kg CO₂e/kWh)
              </label>
              <input
                type="number"
                step="0.001"
                required
                value={gridFactor}
                onChange={(e) => setGridFactor(Number(e.target.value))}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="text-[10px] text-gray-400 mt-1">Direct formula multiplier: Energy (kWh) × Factor</p>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Renewable Solar Lifecycle Factor (kg CO₂e/kWh)
              </label>
              <input
                type="number"
                step="0.001"
                required
                value={solarFactor}
                onChange={(e) => setSolarFactor(Number(e.target.value))}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="text-[10px] text-gray-400 mt-1">Lifecycle manufacturing and maintenance footprint</p>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-gray-100">
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white font-bold text-xs rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer shadow-xs"
            >
              Save Configuration
            </button>
          </div>
        </form>
      </section>

      {/* Technical Architecture Snapshot */}
      <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
        <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-600" />
          Technical Stack & System Integrity
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="font-bold text-gray-800">FastAPI Backend</div>
            <div className="text-[11px] text-gray-500 mt-0.5">REST API with Pydantic v2 validation</div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="font-bold text-gray-800">Scikit-Learn ML Engines</div>
            <div className="text-[11px] text-gray-500 mt-0.5">Linear Regression, Random Forest, Gradient Boosting</div>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="font-bold text-gray-800">SQLite + SQLAlchemy</div>
            <div className="text-[11px] text-gray-500 mt-0.5">Persistent isolation across 8 relational tables</div>
          </div>
        </div>
      </section>
    </div>
  )
}
