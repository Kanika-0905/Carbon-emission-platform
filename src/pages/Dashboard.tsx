import React, { useEffect, useState } from 'react'
import {
  Zap,
  CloudRain,
  Sun,
  TrendingDown,
  Sparkles,
  ArrowRight,
  Database,
  RefreshCw,
  AlertCircle
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'
import { Link } from 'react-router-dom'
import { useDataset } from '../context/DatasetContext'
import { getDashboardSummary } from '../services/api'
import { DashboardSummaryResponse } from '../types'
import KPICard from '../components/KPICard'
import ChartCard from '../components/ChartCard'
import RecommendationCard from '../components/RecommendationCard'

export default function Dashboard() {
  const { activeDataset, loadBenchmarkDemo } = useDataset()
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSummary = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getDashboardSummary(activeDataset?.id)
      setSummary(data)
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err)
      setError('Could not connect to backend API. Please ensure the FastAPI backend is running.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [activeDataset?.id])

  if (loading && !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
        <span className="text-sm font-medium text-gray-600">Loading carbon intelligence telemetry...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-start gap-4">
        <AlertCircle className="w-6 h-6 shrink-0 text-rose-600 mt-0.5" />
        <div>
          <h3 className="font-bold text-base">Backend Connection Notice</h3>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={fetchSummary}
            className="mt-3 px-4 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  const PIE_COLORS = ['#16a34a', '#3b82f6', '#f59e0b', '#6b7280']

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              {activeDataset?.is_demo ? 'Illustrative Benchmark Telemetry' : 'Production Telemetry'}
            </span>
            <span className="text-xs text-gray-500">
              Dataset: <strong className="text-gray-800">{activeDataset?.name || 'Standard Dataset'}</strong>
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Metrics calculated from recorded electricity telemetry, grid emission factor (0.82 kg CO₂e/kWh), and renewable solar offsets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/datasets"
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Manage Datasets
          </Link>
          <Link
            to="/predict"
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
          >
            Run ML Forecast
          </Link>
        </div>
      </div>

      {/* KPI Cards Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Energy Consumption"
          value={summary ? summary.total_energy_kwh.toLocaleString() : '0'}
          unit="kWh"
          icon={<Zap className="w-5 h-5 text-amber-600" />}
          color="amber"
          badge="Measured"
          subtitle="Cumulative Telemetry"
        />
        <KPICard
          title="Carbon Emissions"
          value={summary ? summary.total_carbon_emissions_kg.toLocaleString() : '0'}
          unit="kg CO₂e"
          icon={<CloudRain className="w-5 h-5 text-emerald-600" />}
          color="emerald"
          badge="Calculated"
          subtitle="Grid Baseline 0.82"
        />
        <KPICard
          title="Renewable Utilization"
          value={summary ? `${summary.renewable_utilization_pct}%` : '0%'}
          icon={<Sun className="w-5 h-5 text-blue-600" />}
          color="blue"
          delta={summary && summary.renewable_utilization_pct > 25 ? 'Clean Energy Lead' : 'Fossil Dependent'}
          trend={summary && summary.renewable_utilization_pct > 25 ? 'up' : 'down'}
          subtitle="On-Site Solar Offset"
        />
        <KPICard
          title="Potential Emission Cut"
          value={summary ? `${summary.potential_emission_reduction_pct}%` : '0%'}
          unit={summary ? `~${summary.potential_emission_reduction_kg.toLocaleString()} kg` : ''}
          icon={<TrendingDown className="w-5 h-5 text-emerald-600" />}
          color="emerald"
          badge="Optimization"
          subtitle="Target Scenario"
        />
      </section>

      {/* Visual Analytics Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Carbon Emission Trends */}
        <div className="lg:col-span-2">
          <ChartCard
            title="Carbon Emission Telemetry Trend"
            subtitle="Hourly carbon emission variations across operational cycles (kg CO₂e)"
            badge="Historical"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary?.carbon_trends || []} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip
                  formatter={(val: any) => [`${val} kg CO₂e`, 'Emissions']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="emissions_kg"
                  stroke="#16a34a"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Energy Source Distribution */}
        <div>
          <ChartCard
            title="Energy Source Distribution"
            subtitle="Grid electricity vs renewable solar dispatch"
            badge="Source Mix"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary?.energy_source_distribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {(summary?.energy_source_distribution || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`${Number(val).toLocaleString()} kWh`, 'Energy']}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </section>

      {/* Energy Consumption Dual-Series Line Chart */}
      <section>
        <ChartCard
          title="Energy Demand Profile: Grid Electricity vs Solar Renewable Offset"
          subtitle="Hourly power consumption breakdown demonstrating load profile and clean generation offset"
          badge="Telemetry"
          height="h-80"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={summary?.energy_trends || []} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip
                contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                name="Total Energy (kWh)"
                dataKey="total_energy"
                stroke="#0284c7"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                name="Grid Draw (kWh)"
                dataKey="grid_energy"
                stroke="#64748b"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                name="Renewable Solar (kWh)"
                dataKey="renewable_energy"
                stroke="#16a34a"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      {/* Recent Predictions & Optimization Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent ML Predictions Table */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-900">Recent ML Predictions</h3>
            <Link to="/predict" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              New Forecast <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {summary?.recent_predictions && summary.recent_predictions.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {summary.recent_predictions.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-gray-800">{p.predicted_co2_kg} kg CO₂e</span>
                    <div className="text-[10px] text-gray-400">{p.created_at}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px]">
                    {p.confidence_score}% Confidence
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-gray-400">
              No recent predictions logged. Train a model and forecast emissions.
            </div>
          )}
        </div>

        {/* Recent Optimization Scenarios */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-900">Recent What-If Scenarios</h3>
            <Link to="/optimize" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              Test Scenario <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {summary?.recent_scenarios && summary.recent_scenarios.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {summary.recent_scenarios.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-gray-800">{s.name}</span>
                    <div className="text-[10px] text-gray-400">{s.created_at}</div>
                  </div>
                  <span className="font-bold text-emerald-600">
                    -{s.reduction_pct}% ({s.reduction_kg} kg)
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-gray-400">
              No scenarios simulated yet. Adjust parameters to test reduction scenarios.
            </div>
          )}
        </div>

        {/* Priority Recommendation Highlight */}
        <div className="bg-gradient-to-br from-emerald-800 to-emerald-950 p-5 rounded-xl text-white shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Top Data-Driven Action</span>
            </div>
            {summary?.top_recommendations && summary.top_recommendations.length > 0 ? (
              <>
                <h4 className="text-base font-bold leading-tight">
                  {summary.top_recommendations[0].title}
                </h4>
                <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
                  {summary.top_recommendations[0].reason}
                </p>
                <div className="mt-4 p-3 rounded-lg bg-white/10 backdrop-blur-xs text-xs">
                  <span className="text-emerald-300 font-semibold">Evidence: </span>
                  <span className="text-emerald-50">{summary.top_recommendations[0].supporting_data}</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-emerald-200 mt-2">
                Ingest dataset telemetry to calculate tailored machine recommendations.
              </p>
            )}
          </div>
          <Link
            to="/recommendations"
            className="mt-4 inline-flex items-center justify-center gap-1.5 w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
          >
            <span>View All Engineering Recommendations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  )
}
