import React, { useState, useEffect } from 'react'
import {
  TrendingUp,
  Award,
  Zap,
  BarChart2,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Sliders,
  Calendar,
  Layers,
  Info
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend
} from 'recharts'
import { useDataset } from '../context/DatasetContext'
import { trainModels, listModels, predictEmissions } from '../services/api'
import { ModelEvaluationSummary, PredictRequest, PredictionOutput } from '../types'
import ChartCard from '../components/ChartCard'

export default function MLPrediction() {
  const { activeDataset } = useDataset()

  // Training state
  const [training, setTraining] = useState(false)
  const [models, setModels] = useState<ModelEvaluationSummary[]>([])
  const [bestModel, setBestModel] = useState<string>('')
  const [selectedModelId, setSelectedModelId] = useState<string>('')

  // Prediction state
  const [predForm, setPredForm] = useState<PredictRequest>({
    electricity_kwh: 540,
    renewable_kwh: 110,
    grid_kwh: 430,
    production_load: 85,
    operating_hours: 12,
    temperature_c: 28,
    humidity_pct: 55,
    previous_co2: 410
  })
  const [predicting, setPredicting] = useState(false)
  const [prediction, setPrediction] = useState<PredictionOutput | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Fetch trained models for active dataset
  useEffect(() => {
    if (activeDataset) {
      loadTrainedModels(activeDataset.id)
    }
  }, [activeDataset?.id])

  const loadTrainedModels = async (datasetId: string) => {
    try {
      const data = await listModels(datasetId)
      setModels(data)
      if (data.length > 0) {
        const active = data.find((m) => m.is_active) || data[0]
        setSelectedModelId(active.model_id)
        setBestModel(active.model_name)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleTrainAll = async () => {
    if (!activeDataset) {
      setError('Please select an active dataset first.')
      return
    }

    try {
      setTraining(true)
      setError(null)
      const res = await trainModels(activeDataset.id)
      setModels(res.trained_models)
      setBestModel(res.best_model_name)
      const active = res.trained_models.find((m) => m.is_active) || res.trained_models[0]
      if (active) {
        setSelectedModelId(active.model_id)
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to train machine learning models.')
    } finally {
      setTraining(false)
    }
  }

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setPredicting(true)
      setError(null)
      const res = await predictEmissions({
        ...predForm,
        model_id: selectedModelId || undefined,
        dataset_id: activeDataset?.id
      })
      setPrediction(res)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Prediction failed.')
    } finally {
      setPredicting(false)
    }
  }

  // Active selected model for detailed introspection
  const activeModel = models.find((m) => m.model_id === selectedModelId) || models[0]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Carbon Emission Prediction & Model Benchmark</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Train, evaluate, and compare Linear Regression, Random Forest, and Gradient Boosting Regressors using genuine test metrics.
          </p>
        </div>
        <button
          onClick={handleTrainAll}
          disabled={training || !activeDataset}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white font-semibold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${training ? 'animate-spin' : ''}`} />
          <span>{training ? 'Training 3 ML Regressors...' : 'Train & Compare All 3 Models'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Model Benchmark Comparison Table */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Trained Regression Algorithms Comparison</h3>
          </div>
          {bestModel && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
              Best Algorithm: {bestModel}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-4">Select for Inference</th>
                <th className="py-2.5 px-4">Model Algorithm</th>
                <th className="py-2.5 px-4">R² Score (Goodness of Fit)</th>
                <th className="py-2.5 px-4">RMSE (kg CO₂e)</th>
                <th className="py-2.5 px-4">MAE (kg CO₂e)</th>
                <th className="py-2.5 px-4">MSE</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 font-mono text-[11px]">
              {models.map((m) => {
                const isSelected = selectedModelId === m.model_id
                return (
                  <tr
                    key={m.model_id}
                    className={`hover:bg-gray-50 transition-colors ${isSelected ? 'bg-emerald-50/50' : ''}`}
                  >
                    <td className="py-2.5 px-4 font-sans">
                      <input
                        type="radio"
                        name="selectedModelRadio"
                        checked={isSelected}
                        onChange={() => setSelectedModelId(m.model_id)}
                        className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-sans font-bold text-gray-900 flex items-center gap-1.5">
                      <span>{m.model_name}</span>
                      {m.is_active && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-semibold">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-emerald-700 font-bold">{m.metrics.r2_score.toFixed(4)}</td>
                    <td className="py-2.5 px-4">{m.metrics.rmse.toFixed(2)}</td>
                    <td className="py-2.5 px-4">{m.metrics.mae.toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-gray-500">{m.metrics.mse.toFixed(2)}</td>
                    <td className="py-2.5 px-4 font-sans">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Evaluated on Test Data
                      </span>
                    </td>
                  </tr>
                )
              })}
              {models.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400 font-sans text-xs">
                    No models trained yet. Click "Train & Compare All 3 Models" above to train Linear Regression, Random Forest, and Gradient Boosting.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Actual vs Predicted Visual Chart */}
      {activeModel && activeModel.actual_vs_predicted && activeModel.actual_vs_predicted.length > 0 && (
        <ChartCard
          title={`Actual vs Predicted Carbon Emissions (${activeModel.model_name})`}
          subtitle="Held-out chronological test split observations: ground truth vs ML predictions (kg CO₂e)"
          badge={`R² = ${activeModel.metrics.r2_score.toFixed(4)}`}
          height="h-72"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={activeModel.actual_vs_predicted} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="index" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
              <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                name="Actual Test Ground Truth"
                dataKey="actual"
                stroke="#0f172a"
                strokeWidth={2}
                dot={{ r: 2 }}
              />
              <Line
                type="monotone"
                name="ML Predicted Value"
                dataKey="predicted"
                stroke="#16a34a"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {/* Interactive Forecast Form & Forecast Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Input Parameters Form */}
        <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Interactive Forecast Input Parameters
            </h3>
            <span className="text-[11px] text-gray-500">
              Model: <strong className="text-emerald-700">{activeModel?.model_name || 'Active ML Model'}</strong>
            </span>
          </div>

          <form onSubmit={handlePredict} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Electricity (kWh)</label>
              <input
                type="number"
                step="0.1"
                required
                value={predForm.electricity_kwh}
                onChange={(e) => setPredForm({ ...predForm, electricity_kwh: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Renewable Solar (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={predForm.renewable_kwh}
                onChange={(e) => setPredForm({ ...predForm, renewable_kwh: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Production Load (Units / %)</label>
              <input
                type="number"
                step="1"
                value={predForm.production_load}
                onChange={(e) => setPredForm({ ...predForm, production_load: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Operating Hours</label>
              <input
                type="number"
                step="0.5"
                max={24}
                value={predForm.operating_hours}
                onChange={(e) => setPredForm({ ...predForm, operating_hours: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Ambient Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                value={predForm.temperature_c}
                onChange={(e) => setPredForm({ ...predForm, temperature_c: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Humidity (%)</label>
              <input
                type="number"
                step="1"
                value={predForm.humidity_pct}
                onChange={(e) => setPredForm({ ...predForm, humidity_pct: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Previous Period CO₂ Baseline (Optional)</label>
              <input
                type="number"
                step="0.1"
                value={predForm.previous_co2 || ''}
                placeholder="410.0"
                onChange={(e) => setPredForm({ ...predForm, previous_co2: Number(e.target.value) })}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={predicting || models.length === 0}
                className="w-full py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {predicting ? 'Calculating ML Point Forecast...' : 'Run Carbon Emission Prediction'}
              </button>
            </div>
          </form>
        </section>

        {/* Prediction Results Display */}
        <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex flex-col justify-between">
          <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Machine Learning Prediction Output
            </h3>
            {prediction && (
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {prediction.confidence_score}% Confidence
              </span>
            )}
          </div>

          {prediction ? (
            <div className="space-y-4 my-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 tracking-wider">
                    Predicted Carbon Output
                  </span>
                  <div className="text-2xl font-bold text-emerald-950 mt-1">
                    {prediction.predicted_co2_kg} <span className="text-xs font-semibold text-emerald-700">kg CO₂e</span>
                  </div>
                  <div className="text-[11px] text-emerald-800 mt-1">
                    Risk Assessment: <strong>{prediction.risk_level}</strong>
                  </div>
                </div>

                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">
                    Baseline Deviation
                  </span>
                  <div
                    className={`text-2xl font-bold mt-1 ${
                      prediction.expected_change_pct > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {prediction.expected_change_pct > 0 ? `+${prediction.expected_change_pct}%` : `${prediction.expected_change_pct}%`}
                  </div>
                  <div className="text-[11px] text-gray-500 mt-1">
                    Model: {prediction.model_name}
                  </div>
                </div>
              </div>

              {/* Feature Importance Contributions */}
              <div>
                <h4 className="text-xs font-bold text-gray-700 mb-2">Predictive Factor Contributions:</h4>
                <div className="space-y-2">
                  {prediction.feature_contributions.slice(0, 4).map((f, i) => (
                    <div key={i} className="text-xs">
                      <div className="flex justify-between text-gray-700 mb-0.5">
                        <span className="capitalize">{f.feature.replace('_', ' ')}</span>
                        <span className="font-semibold text-gray-900">{f.importance_pct}%</span>
                      </div>
                      <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${Math.min(100, f.importance_pct)}%` }}
                          className="h-full bg-emerald-600 rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Near Term Projection Highlights */}
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
                <div className="font-semibold text-gray-700 mb-1">Simulated Next Day Projections:</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2 rounded border border-gray-200">
                    <div className="text-[10px] text-gray-400">Next Hour</div>
                    <div className="font-bold text-gray-800">
                      {prediction.hourly_projection[0]?.predicted_co2_kg || '-'} kg
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded border border-gray-200">
                    <div className="text-[10px] text-gray-400">+6 Hours (Peak)</div>
                    <div className="font-bold text-gray-800">
                      {prediction.hourly_projection[5]?.predicted_co2_kg || '-'} kg
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded border border-gray-200">
                    <div className="text-[10px] text-gray-400">+24 Hours Cycle</div>
                    <div className="font-bold text-gray-800">
                      {prediction.hourly_projection[23]?.predicted_co2_kg || '-'} kg
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-gray-400">
              <Info className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              Configure operational telemetry on the left and run the prediction engine.
            </div>
          )}
        </section>
      </div>

      {/* 24-Hour Diurnal Projection Chart */}
      {prediction && prediction.hourly_projection && (
        <ChartCard
          title="24-Hour Diurnal Carbon Emission Projection"
          subtitle="Hourly forecasted emissions simulating typical industrial daily duty cycle (kg CO₂e)"
          badge="24h Forecast"
          height="h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={prediction.hourly_projection} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="hour" tick={{ fontSize: 9 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <Tooltip formatter={(val: any) => [`${val} kg CO₂e`, 'Forecast']} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
              <Bar dataKey="predicted_co2_kg" fill="#16a34a" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  )
}
