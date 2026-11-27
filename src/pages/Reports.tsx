import React, { useState, useEffect } from 'react'
import {
  FileText,
  Download,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  FileSpreadsheet,
  FileCode,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react'
import { useDataset } from '../context/DatasetContext'
import { generateReport, listReports } from '../services/api'
import { ReportResponse } from '../types'

export default function Reports() {
  const { activeDataset } = useDataset()
  const [reports, setReports] = useState<ReportResponse[]>([])
  const [generating, setGenerating] = useState(false)
  const [selectedType, setSelectedType] = useState('full_summary')
  const [customTitle, setCustomTitle] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (activeDataset) {
      loadReports(activeDataset.id)
    }
  }, [activeDataset?.id])

  const loadReports = async (datasetId: string) => {
    try {
      const data = await listReports(datasetId)
      setReports(data)
    } catch (e) {
      console.error(e)
    }
  }

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeDataset) {
      setError('Please select an active dataset first.')
      return
    }

    try {
      setGenerating(true)
      setError(null)
      setStatusMessage(null)
      const res = await generateReport(
        activeDataset.id,
        selectedType,
        customTitle || undefined
      )
      setStatusMessage(`Report "${res.title}" generated successfully! PDF and CSV ready for export.`)
      setCustomTitle('')
      await loadReports(activeDataset.id)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate report.')
    } finally {
      setGenerating(false)
    }
  }

  const reportTypes = [
    {
      key: 'full_summary',
      name: 'Comprehensive Carbon & Energy Audit',
      desc: 'Full audit containing dataset summary, telemetry trends, model evaluations, and recommendations.'
    },
    {
      key: 'energy_consumption',
      name: 'Energy Consumption & Grid Profile Report',
      desc: 'Focuses on hourly electricity draw, peak load distribution, and renewable contribution.'
    },
    {
      key: 'carbon_prediction',
      name: 'Carbon Emission ML Prediction Report',
      desc: 'Predictive forecast audit, regression accuracy, feature importances, and multi-day projections.'
    },
    {
      key: 'model_evaluation',
      name: 'Machine Learning Model Benchmark Report',
      desc: 'Rigorous comparison of Linear Regression, Random Forest, and Gradient Boosting on test sets.'
    },
    {
      key: 'scenario_comparison',
      name: 'What-If Scenario Comparison Report',
      desc: 'Side-by-side analysis of baseline versus proposed renewable/curtailment scenarios.'
    },
    {
      key: 'recommendations',
      name: 'Engineering Optimization Recommendations Report',
      desc: 'Actionable decarbonization roadmap with telemetry evidence and target abatement.'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Reports & Formal Documentation Export</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Generate publication-quality engineering reports with automated PDF formatting (ReportLab) and CSV telemetry export.
        </p>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Report Generation Configuration */}
      <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Generate Official Audit Report</h3>
          </div>
          <span className="text-xs text-gray-400">
            Active Dataset: <strong className="text-gray-800">{activeDataset?.name || 'Standard'}</strong>
          </span>
        </div>

        <form onSubmit={handleGenerateReport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reportTypes.map((t) => (
              <label
                key={t.key}
                className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                  selectedType === t.key
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="radio"
                    name="reportTypeRadio"
                    checked={selectedType === t.key}
                    onChange={() => setSelectedType(t.key)}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-bold text-gray-900">{t.name}</span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed pl-5">{t.desc}</p>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-gray-700 mb-1">Custom Report Header Title (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Q4 Carbon Emission Benchmark & Decarbonization Roadmap"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={generating || !activeDataset}
                className="w-full py-2 bg-emerald-600 text-white font-bold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
              >
                {generating ? 'Compiling ReportLab PDF...' : 'Compile & Export Report'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Generated Reports Repository */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Exportable Report Archive ({reports.length})</h3>
          </div>
          <span className="text-xs text-gray-400">PDF and CSV files ready for download</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-4">Report Title</th>
                <th className="py-2.5 px-4">Audit Type</th>
                <th className="py-2.5 px-4">Summary Snapshot</th>
                <th className="py-2.5 px-4">Generated At</th>
                <th className="py-2.5 px-4 text-right">Downloads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 font-mono text-[11px]">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-2.5 px-4 font-sans font-bold text-gray-900">
                    <div>{r.title}</div>
                  </td>
                  <td className="py-2.5 px-4 font-sans">
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[10px] font-semibold">
                      {r.report_type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-sans text-gray-500">
                    {r.summary_content?.total_energy_kwh
                      ? `${r.summary_content.total_energy_kwh.toLocaleString()} kWh • ${r.summary_content.total_carbon_emissions_kg?.toLocaleString()} kg CO₂e`
                      : 'Audit Document'}
                  </td>
                  <td className="py-2.5 px-4 font-sans text-gray-400 text-[11px]">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-sans">
                    <div className="flex items-center justify-end gap-2">
                      {r.download_pdf_url && (
                        <a
                          href={r.download_pdf_url}
                          download
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF</span>
                        </a>
                      )}
                      {r.download_csv_url && (
                        <a
                          href={r.download_csv_url}
                          download
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>CSV</span>
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400 font-sans text-xs">
                    No reports generated yet. Select a report type above and click "Compile & Export Report".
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
