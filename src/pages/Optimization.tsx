import React, { useState, useEffect } from 'react'
import {
  Sliders,
  TrendingDown,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Plus,
  Trash2,
  Scale,
  Zap,
  Leaf
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts'
import { useDataset } from '../context/DatasetContext'
import { createScenario, listScenarios, deleteScenario } from '../services/api'
import { OptimizationScenarioRequest, ScenarioComparisonResponse } from '../types'
import ChartCard from '../components/ChartCard'

export default function Optimization() {
  const { activeDataset } = useDataset()

  const [form, setForm] = useState<OptimizationScenarioRequest>({
    dataset_id: '',
    scenario_name: 'Solar Expansion + Peak Shift',
    grid_electricity_kwh: 310,
    renewable_pct: 42,
    total_energy_kwh: 530,
    production_load: 85,
    notes: 'Shift flexible grinding to midday solar window and boost PV generation.'
  })

  const [submitting, setSubmitting] = useState(false)
  const [currentResult, setCurrentResult] = useState<ScenarioComparisonResponse | null>(null)
  const [scenariosList, setScenariosList] = useState<ScenarioComparisonResponse[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (activeDataset) {
      setForm((prev) => ({ ...prev, dataset_id: activeDataset.id }))
      loadScenarios(activeDataset.id)
    }
  }, [activeDataset?.id])

  const loadScenarios = async (datasetId: string) => {
    try {
      const data = await listScenarios(datasetId)
      setScenariosList(data)
    } catch (e) {
      console.error(e)
    }
  }

  const handleCreateScenario = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      setError(null)
      const res = await createScenario({
        ...form,
        dataset_id: activeDataset?.id
      })
      setCurrentResult(res)
      if (activeDataset?.id) {
        await loadScenarios(activeDataset.id)
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to simulate scenario.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteScenario = async (id: string) => {
    try {
      await deleteScenario(id)
      if (activeDataset?.id) {
        await loadScenarios(activeDataset.id)
      }
      if (currentResult?.scenario_id === id) {
        setCurrentResult(null)
      }
    } catch (e) {
      console.error(e)
    }
  }

  // Comparison data for bar chart
  const comparisonChartData = currentResult
    ? [
        {
          name: 'CO₂ Emissions (kg)',
          Baseline: currentResult.baseline.co2_kg,
          Optimized: currentResult.optimized.co2_kg
        },
        {
          name: 'Grid Draw (kWh)',
          Baseline: currentResult.baseline.grid_kwh,
          Optimized: currentResult.optimized.grid_kwh
        },
        {
          name: 'Renewable Clean Energy (%)',
          Baseline: currentResult.baseline.renewable_pct,
          Optimized: currentResult.optimized.renewable_pct
        }
      ]
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Energy Optimization & Scenario Analysis</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Model alternative energy dispatch scenarios, adjust renewable targets and grid consumption, and calculate emissions reduction without altering historical records.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Scenario Builder Form */}
      <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Alternative Scenario Builder</h3>
          </div>
          <span className="text-xs text-gray-400">
            Active Dataset Baseline: <strong className="text-gray-800">{activeDataset?.name || 'Standard'}</strong>
          </span>
        </div>

        <form onSubmit={handleCreateScenario} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Scenario Identifier Name *</label>
              <input
                type="text"
                required
                value={form.scenario_name}
                onChange={(e) => setForm({ ...form, scenario_name: e.target.value })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Total Target Energy (kWh) *</label>
              <input
                type="number"
                step="0.1"
                required
                value={form.total_energy_kwh}
                onChange={(e) => setForm({ ...form, total_energy_kwh: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Renewable Clean Energy (%) *</label>
              <input
                type="number"
                step="1"
                min={0}
                max={100}
                required
                value={form.renewable_pct}
                onChange={(e) => setForm({ ...form, renewable_pct: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Grid Electricity Draw (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={form.grid_electricity_kwh}
                onChange={(e) => setForm({ ...form, grid_electricity_kwh: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Target Production Load</label>
              <input
                type="number"
                step="1"
                value={form.production_load}
                onChange={(e) => setForm({ ...form, production_load: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Engineering Strategy Notes</label>
              <input
                type="text"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-gray-100">
            <button
              type="submit"
              disabled={submitting || !activeDataset}
              className="px-5 py-2.5 bg-emerald-600 text-white font-semibold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
            >
              {submitting ? 'Calculating Scenario Analysis...' : 'Evaluate & Save Scenario'}
            </button>
          </div>
        </form>
      </section>

      {/* Scenario Evaluation Results */}
      {currentResult && (
        <section className="bg-white rounded-xl border border-gray-200 shadow-xs p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Scenario Evaluation: {currentResult.scenario_name}
              </h3>
              <p className="text-xs text-gray-500">{currentResult.notes || 'Scenario simulation completed.'}</p>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">
              -{currentResult.reduction.co2_reduction_pct}% CO₂e Cut
            </span>
          </div>

          {/* KPI Comparisons Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50 text-xs">
              <span className="text-gray-400 font-bold uppercase tracking-wider">Baseline Emissions</span>
              <div className="text-2xl font-bold text-gray-800 mt-1">
                {currentResult.baseline.co2_kg.toLocaleString()} <span className="text-xs font-normal">kg</span>
              </div>
              <div className="text-[11px] text-gray-500 mt-1">
                Grid: {currentResult.baseline.grid_kwh} kWh • Clean: {currentResult.baseline.renewable_pct}%
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 text-xs">
              <span className="text-emerald-800 font-bold uppercase tracking-wider">Optimized Scenario Emissions</span>
              <div className="text-2xl font-bold text-emerald-950 mt-1">
                {currentResult.optimized.co2_kg.toLocaleString()} <span className="text-xs font-normal">kg</span>
              </div>
              <div className="text-[11px] text-emerald-800 mt-1">
                Grid: {currentResult.optimized.grid_kwh} kWh • Clean: {currentResult.optimized.renewable_pct}%
              </div>
            </div>

            <div className="p-4 rounded-xl border border-gray-200 bg-white text-xs shadow-xs">
              <span className="text-gray-400 font-bold uppercase tracking-wider">Net Carbon Avoided</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1">
                {currentResult.reduction.co2_reduction_kg.toLocaleString()} <span className="text-xs font-normal">kg CO₂e</span>
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                ↓ {currentResult.reduction.co2_reduction_pct}% Abatement Target
              </div>
            </div>

            <div className="p-4 rounded-xl border border-gray-200 bg-white text-xs shadow-xs">
              <span className="text-gray-400 font-bold uppercase tracking-wider">Energy Difference</span>
              <div className="text-2xl font-bold text-gray-800 mt-1">
                {currentResult.reduction.energy_difference_kwh > 0 ? `+${currentResult.reduction.energy_difference_kwh}` : currentResult.reduction.energy_difference_kwh}{' '}
                <span className="text-xs font-normal">kWh</span>
              </div>
              <div className="text-[11px] text-gray-500 mt-1">
                Intensity: {currentResult.optimized.carbon_intensity_kg_per_unit || '-'} kg/unit
              </div>
            </div>
          </div>

          {/* Comparative Bar Chart */}
          <ChartCard
            title="Baseline vs Optimized Scenario Telemetry Comparison"
            subtitle="Side-by-side benchmark comparison of key operational indicators"
            badge="Scenario Analysis"
            height="h-72"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Baseline" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Optimized" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      )}

      {/* Saved Scenarios History Table */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Saved Optimization Scenarios ({scenariosList.length})</h3>
          </div>
          <span className="text-xs text-gray-400">All historical scenario runs saved in SQLite</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-4">Scenario Name</th>
                <th className="py-2.5 px-4">Baseline CO₂</th>
                <th className="py-2.5 px-4">Optimized CO₂</th>
                <th className="py-2.5 px-4">Net Reduction</th>
                <th className="py-2.5 px-4">% Cut</th>
                <th className="py-2.5 px-4">Renewable Share</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 font-mono text-[11px]">
              {scenariosList.map((s) => (
                <tr key={s.scenario_id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-2.5 px-4 font-sans font-bold text-gray-900">
                    <div>{s.scenario_name}</div>
                    {s.notes && <div className="text-[10px] text-gray-400 font-normal">{s.notes}</div>}
                  </td>
                  <td className="py-2.5 px-4">{s.baseline.co2_kg.toFixed(1)} kg</td>
                  <td className="py-2.5 px-4 text-emerald-700 font-bold">{s.optimized.co2_kg.toFixed(1)} kg</td>
                  <td className="py-2.5 px-4 text-emerald-600 font-semibold">{s.reduction.co2_reduction_kg.toFixed(1)} kg</td>
                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      -{s.reduction.co2_reduction_pct}%
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-sans">{s.optimized.renewable_pct}% Clean</td>
                  <td className="py-2.5 px-4 text-right font-sans">
                    <button
                      onClick={() => handleDeleteScenario(s.scenario_id)}
                      className="text-rose-600 hover:text-rose-800 p-1.5 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete scenario"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {scenariosList.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400 font-sans text-xs">
                    No scenarios simulated yet. Use the Alternative Scenario Builder above to create what-if analyses.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
