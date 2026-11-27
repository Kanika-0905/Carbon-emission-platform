import React, { useState, useEffect } from 'react'
import {
  Cpu,
  CheckCircle,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Filter,
  BarChart,
  RefreshCw,
  Sliders
} from 'lucide-react'
import { useDataset } from '../context/DatasetContext'
import { runPreprocessing, getLatestPreprocessing } from '../services/api'
import { PreprocessRequest, PreprocessResponse } from '../types'

export default function DataPreprocessing() {
  const { activeDataset } = useDataset()

  const [form, setForm] = useState<PreprocessRequest>({
    dataset_id: '',
    missing_strategy: 'median',
    remove_duplicates: true,
    handle_outliers: true,
    outlier_method: 'clip_iqr',
    selected_features: [
      'electricity_kwh',
      'renewable_kwh',
      'grid_kwh',
      'production_load',
      'operating_hours',
      'temperature_c',
      'humidity_pct'
    ],
    target_column: 'carbon_emissions_kg',
    normalization: 'StandardScaler',
    test_size: 0.2,
    split_method: 'chronological'
  })

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<PreprocessResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (activeDataset) {
      setForm((prev) => ({ ...prev, dataset_id: activeDataset.id }))
      checkExistingPreprocessing(activeDataset.id)
    }
  }, [activeDataset?.id])

  const checkExistingPreprocessing = async (datasetId: string) => {
    try {
      const res = await getLatestPreprocessing(datasetId)
      if (res && res.status === 'ready') {
        setResult({
          preprocessed_id: res.preprocessed_id,
          dataset_id: res.dataset_id,
          missing_strategy: res.missing_strategy,
          duplicates_removed: res.duplicates_removed,
          outliers_detected: res.outliers_detected,
          total_original_rows: res.summary_before?.total_rows || 0,
          train_rows: res.train_rows,
          test_rows: res.test_rows,
          feature_columns: res.feature_columns,
          target_column: res.target_column,
          normalization: res.normalization,
          summary_before: res.summary_before,
          summary_after: res.summary_after
        })
      } else {
        setResult(null)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleRunPreprocessing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.dataset_id) {
      setError('Please select or upload a dataset first.')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const res = await runPreprocessing(form)
      setResult(res)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Preprocessing execution failed.')
    } finally {
      setLoading(false)
    }
  }

  const toggleFeature = (col: string) => {
    const current = form.selected_features || []
    if (current.includes(col)) {
      setForm({ ...form, selected_features: current.filter((c) => c !== col) })
    } else {
      setForm({ ...form, selected_features: [...current, col] })
    }
  }

  const availableFeatures = [
    { key: 'electricity_kwh', label: 'Electricity Consumption (kWh)', desc: 'Primary energy draw' },
    { key: 'renewable_kwh', label: 'Renewable Solar Power (kWh)', desc: 'On-site generation' },
    { key: 'grid_kwh', label: 'Grid Electricity Usage (kWh)', desc: 'Fossil baseline grid power' },
    { key: 'production_load', label: 'Production Load / Throughput', desc: 'Active manufacturing load' },
    { key: 'operating_hours', label: 'Equipment Operating Hours', desc: 'Runtime duration' },
    { key: 'temperature_c', label: 'Ambient Temperature (°C)', desc: 'Cooling/HVAC sensitivity' },
    { key: 'humidity_pct', label: 'Relative Humidity (%)', desc: 'Atmospheric moisture' }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Data Preprocessing & Quality Engineering</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Execute missing value imputation, outlier IQR treatment, temporal feature extraction, normalization, and chronological train/test splitting.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Preprocessing Controls Form */}
      <form onSubmit={handleRunPreprocessing} className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Configure Pipeline Hyperparameters</h3>
          </div>
          <span className="text-xs text-gray-400">
            Active Dataset: <strong className="text-gray-800">{activeDataset?.name || 'None'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Missing Value Strategy */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Missing Value Strategy</label>
            <select
              value={form.missing_strategy}
              onChange={(e: any) => setForm({ ...form, missing_strategy: e.target.value })}
              className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="median">Median Imputation (Robust to outliers)</option>
              <option value="mean">Mean Imputation</option>
              <option value="forward_fill">Forward Fill (Temporal sequential)</option>
              <option value="drop">Drop Incomplete Observations</option>
            </select>
            <span className="text-[10px] text-gray-400">Replaces null telemetry readings cleanly</span>
          </div>

          {/* Outlier Treatment */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Outlier Treatment (1.5 × IQR)</label>
            <select
              value={form.outlier_method}
              onChange={(e: any) => setForm({ ...form, outlier_method: e.target.value })}
              className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="clip_iqr">IQR Boundary Winsorizing / Clipping (Recommended)</option>
              <option value="drop_iqr">Drop Outlier Observations</option>
              <option value="none">No Outlier Transformation</option>
            </select>
            <span className="text-[10px] text-gray-400">Prevents extreme electrical surges from skewing models</span>
          </div>

          {/* Normalization */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Feature Normalization</label>
            <select
              value={form.normalization}
              onChange={(e: any) => setForm({ ...form, normalization: e.target.value })}
              className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="StandardScaler">StandardScaler (Zero mean, unit variance)</option>
              <option value="MinMaxScaler">MinMaxScaler (Scaled 0.0 to 1.0)</option>
              <option value="none">Raw Features (No scaling)</option>
            </select>
            <span className="text-[10px] text-gray-400">Fitted strictly on training split to prevent leakage</span>
          </div>

          {/* Train/Test Splitting */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">Split Method (80% Train / 20% Test)</label>
            <select
              value={form.split_method}
              onChange={(e: any) => setForm({ ...form, split_method: e.target.value })}
              className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="chronological">Chronological Split (Strict No-Leakage Time Series)</option>
              <option value="random">Random Stratified Split</option>
            </select>
            <span className="text-[10px] text-gray-400">Preserves historical time ordering for engineering integrity</span>
          </div>
        </div>

        {/* Feature Selection Checkboxes */}
        <div className="pt-2 border-t border-gray-100">
          <label className="block text-xs font-semibold text-gray-700 mb-2">
            Select Model Input Features (Candidate Telemetry Signals):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {availableFeatures.map((feat) => {
              const isChecked = form.selected_features?.includes(feat.key)
              return (
                <label
                  key={feat.key}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    isChecked ? 'bg-emerald-50/60 border-emerald-300' : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleFeature(feat.key)}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500 rounded"
                  />
                  <div>
                    <span className="font-semibold text-gray-800">{feat.label}</span>
                    <p className="text-[10px] text-gray-500 mt-0.5">{feat.desc}</p>
                  </div>
                </label>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100">
          <button
            type="submit"
            disabled={loading || !activeDataset}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white font-semibold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Executing Pipeline Transformations...</span>
              </>
            ) : (
              <>
                <Cpu className="w-3.5 h-3.5" />
                <span>Execute Preprocessing Pipeline</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Preprocessing Transformation Summary */}
      {result && (
        <section className="bg-white rounded-xl border border-gray-200 shadow-xs p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Preprocessing Pipeline Results & Audit Log
              </h3>
              <p className="text-xs text-gray-500">
                Split: {result.train_rows} Training Observations (80%) • {result.test_rows} Testing Observations (20%)
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
              Pipeline Ready for ML Training
            </span>
          </div>

          {/* Quick Metrics Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
              <span className="text-gray-400 font-medium">Missing Strategy</span>
              <div className="text-sm font-bold text-gray-800 mt-0.5 uppercase tracking-wide">
                {result.missing_strategy}
              </div>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
              <span className="text-gray-400 font-medium">Duplicates Removed</span>
              <div className="text-sm font-bold text-gray-800 mt-0.5">{result.duplicates_removed} rows</div>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
              <span className="text-gray-400 font-medium">Outliers Treated</span>
              <div className="text-sm font-bold text-gray-800 mt-0.5">{result.outliers_detected} points (IQR)</div>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
              <span className="text-gray-400 font-medium">Normalization</span>
              <div className="text-sm font-bold text-emerald-700 mt-0.5">{result.normalization}</div>
            </div>
          </div>

          {/* Before-and-After Summary Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Before vs After Statistical Distribution
            </h4>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-700 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="py-2 px-3">Telemetry Metric</th>
                    <th className="py-2 px-3">Original Mean</th>
                    <th className="py-2 px-3">Original Std</th>
                    <th className="py-2 px-3">Cleaned Mean</th>
                    <th className="py-2 px-3">Cleaned Std</th>
                    <th className="py-2 px-3">Missing Before</th>
                    <th className="py-2 px-3">Missing After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700 font-mono text-[11px]">
                  {Object.keys(result.summary_before?.column_stats || {}).map((col) => {
                    const b = result.summary_before.column_stats[col] || {}
                    const a = result.summary_after?.column_stats?.[col] || {}
                    return (
                      <tr key={col} className="hover:bg-gray-50">
                        <td className="py-1.5 px-3 font-sans font-semibold text-gray-900">{col}</td>
                        <td className="py-1.5 px-3">{b.mean ?? '-'}</td>
                        <td className="py-1.5 px-3">{b.std ?? '-'}</td>
                        <td className="py-1.5 px-3 text-emerald-700 font-bold">{a.mean ?? '-'}</td>
                        <td className="py-1.5 px-3 text-emerald-700">{a.std ?? '-'}</td>
                        <td className="py-1.5 px-3">{b.missing ?? 0}</td>
                        <td className="py-1.5 px-3 text-emerald-600 font-bold">{a.missing ?? 0} ✓</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

