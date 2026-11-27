import React, { useState, useEffect } from 'react'
import {
  Upload,
  FileText,
  Database,
  Trash2,
  CheckCircle,
  AlertTriangle,
  PlusCircle,
  RefreshCw,
  Search,
  Table as TableIcon
} from 'lucide-react'
import { useDataset } from '../context/DatasetContext'
import { uploadDataset, previewDataset, addManualEntry, deleteDataset } from '../services/api'
import { DatasetPreviewResponse } from '../types'

export default function DataIngestion() {
  const { datasets, activeDataset, setActiveDatasetId, refreshDatasets, loadBenchmarkDemo } = useDataset()

  // Upload state
  const [file, setFile] = useState<File | null>(null)
  const [datasetName, setDatasetName] = useState('')
  const [description, setDescription] = useState('')
  const [emissionFactor, setEmissionFactor] = useState<number>(0.82)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Preview state
  const [preview, setPreview] = useState<DatasetPreviewResponse | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)

  // Manual entry modal/form state
  const [showManualForm, setShowManualForm] = useState(false)
  const [manualForm, setManualForm] = useState({
    electricity_kwh: 520,
    renewable_kwh: 80,
    production_load: 75,
    operating_hours: 8,
    temperature_c: 26,
    humidity_pct: 55,
    emission_factor: 0.82
  })
  const [manualSubmitting, setManualSubmitting] = useState(false)

  // Load preview when active dataset changes
  useEffect(() => {
    if (activeDataset) {
      loadPreview(activeDataset.id)
    } else {
      setPreview(null)
    }
  }, [activeDataset?.id])

  const loadPreview = async (datasetId: string) => {
    try {
      setLoadingPreview(true)
      const data = await previewDataset(datasetId)
      setPreview(data)
    } catch (err: any) {
      console.error('Failed to load dataset preview:', err)
    } finally {
      setLoadingPreview(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0]
      if (!selected.name.toLowerCase().endsWith('.csv')) {
        setUploadStatus({ type: 'error', message: 'Only CSV (.csv) files are permitted.' })
        return
      }
      if (selected.size > 25 * 1024 * 1024) {
        setUploadStatus({ type: 'error', message: 'File size exceeds maximum 25 MB limit.' })
        return
      }
      setFile(selected)
      setDatasetName(selected.name.replace('.csv', ''))
      setUploadStatus(null)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      setUploadStatus({ type: 'error', message: 'Please select a CSV file first.' })
      return
    }

    try {
      setUploading(true)
      setUploadStatus(null)
      const res = await uploadDataset(file, datasetName, description, emissionFactor)
      setUploadStatus({
        type: 'success',
        message: `Successfully ingested ${res.row_count} records. Emission factor: ${emissionFactor} kg CO₂e/kWh.`
      })
      setFile(null)
      setDatasetName('')
      setDescription('')
      await refreshDatasets()
      if (res.dataset_id) {
        setActiveDatasetId(res.dataset_id)
      }
    } catch (err: any) {
      setUploadStatus({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to upload and ingest CSV dataset.'
      })
    } finally {
      setUploading(false)
    }
  }

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setManualSubmitting(true)
      await addManualEntry(manualForm)
      setUploadStatus({ type: 'success', message: 'Manual energy observation appended successfully.' })
      setShowManualForm(false)
      await refreshDatasets()
    } catch (err: any) {
      setUploadStatus({ type: 'error', message: 'Failed to record manual observation.' })
    } finally {
      setManualSubmitting(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete dataset "${name}" and all its related records, models, and predictions?`)) {
      return
    }
    try {
      await deleteDataset(id)
      await refreshDatasets()
    } catch (err) {
      alert('Failed to delete dataset.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Data Ingestion & Dataset Management</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Ingest industrial energy consumption datasets, validate schemas, preview records, and map telemetry attributes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowManualForm(!showManualForm)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>{showManualForm ? 'Hide Manual Form' : 'Manual Data Entry'}</span>
          </button>
          <button
            onClick={loadBenchmarkDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Load Demo Benchmark Dataset</span>
          </button>
        </div>
      </div>

      {/* Upload Status Alert */}
      {uploadStatus && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
            uploadStatus.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {uploadStatus.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{uploadStatus.message}</span>
        </div>
      )}

      {/* Manual Entry Form Collapsible Card */}
      {showManualForm && (
        <div className="bg-white p-5 rounded-xl border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-600" />
              Manual Energy Telemetry Ingestion
            </h3>
            <span className="text-[11px] text-gray-400">Creates/updates "Manual Telemetry" dataset</span>
          </div>
          <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Electricity (kWh) *</label>
              <input
                type="number"
                step="0.1"
                required
                value={manualForm.electricity_kwh}
                onChange={(e) => setManualForm({ ...manualForm, electricity_kwh: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Renewable Solar (kWh)</label>
              <input
                type="number"
                step="0.1"
                value={manualForm.renewable_kwh}
                onChange={(e) => setManualForm({ ...manualForm, renewable_kwh: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Production Load (Units / %)</label>
              <input
                type="number"
                step="1"
                value={manualForm.production_load}
                onChange={(e) => setManualForm({ ...manualForm, production_load: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Operating Hours</label>
              <input
                type="number"
                step="0.5"
                max={24}
                value={manualForm.operating_hours}
                onChange={(e) => setManualForm({ ...manualForm, operating_hours: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Ambient Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                value={manualForm.temperature_c}
                onChange={(e) => setManualForm({ ...manualForm, temperature_c: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Humidity (%)</label>
              <input
                type="number"
                step="1"
                min={0}
                max={100}
                value={manualForm.humidity_pct}
                onChange={(e) => setManualForm({ ...manualForm, humidity_pct: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Grid Emission Factor (kg/kWh)</label>
              <input
                type="number"
                step="0.01"
                value={manualForm.emission_factor}
                onChange={(e) => setManualForm({ ...manualForm, emission_factor: Number(e.target.value) })}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={manualSubmitting}
                className="w-full py-2 bg-emerald-600 text-white font-semibold text-xs rounded-lg hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                {manualSubmitting ? 'Saving Observation...' : 'Add Telemetry Observation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CSV File Upload Section */}
      <section className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs">
        <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
          <Upload className="w-4 h-4 text-emerald-600" />
          Upload Telemetry Dataset (CSV)
        </h3>

        <form onSubmit={handleUpload} className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-gray-50/50">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              id="csvFileInput"
              className="hidden"
            />
            <label htmlFor="csvFileInput" className="cursor-pointer flex flex-col items-center">
              <FileText className="w-10 h-10 text-emerald-600 mb-2" />
              <span className="text-sm font-semibold text-gray-800">
                {file ? file.name : 'Click to select CSV file, or drag and drop here'}
              </span>
              <span className="text-xs text-gray-400 mt-1">
                Accepts .csv up to 25 MB. Auto-detects electricity, solar, temperature, load, and carbon labels.
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Dataset Name</label>
              <input
                type="text"
                placeholder="e.g. Facility Unit 3 - Q1 Telemetry"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Notes / Description</label>
              <input
                type="text"
                placeholder="Operational notes, location, or telemetry interval"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Grid Emission Factor (kg CO₂e/kWh)
              </label>
              <input
                type="number"
                step="0.01"
                value={emissionFactor}
                onChange={(e) => setEmissionFactor(Number(e.target.value))}
                className="w-full text-xs p-2 rounded-lg border border-gray-300 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-gray-400">Used if dataset lacks labelled carbon emissions</span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!file || uploading}
              className="px-5 py-2 bg-emerald-600 text-white font-semibold text-xs rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
            >
              {uploading ? 'Processing & Ingesting Dataset...' : 'Upload & Parse Dataset'}
            </button>
          </div>
        </form>
      </section>

      {/* Registered Datasets List */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-gray-900">Registered Datasets ({datasets.length})</h3>
          </div>
          <span className="text-xs text-gray-400">Select active dataset for ML modeling and analytics</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-4">Active</th>
                <th className="py-2.5 px-4">Dataset Name</th>
                <th className="py-2.5 px-4">Records</th>
                <th className="py-2.5 px-4">Columns</th>
                <th className="py-2.5 px-4">Carbon Labels</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {datasets.map((d) => {
                const isActive = activeDataset?.id === d.id
                return (
                  <tr
                    key={d.id}
                    className={`hover:bg-gray-50/80 transition-colors ${isActive ? 'bg-emerald-50/40' : ''}`}
                  >
                    <td className="py-2.5 px-4">
                      <input
                        type="radio"
                        name="activeDatasetRadio"
                        checked={isActive}
                        onChange={() => setActiveDatasetId(d.id)}
                        className="text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-gray-900">
                      <div>{d.name}</div>
                      <div className="text-[10px] text-gray-400 font-normal">{d.filename}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono">{d.row_count.toLocaleString()}</td>
                    <td className="py-2.5 px-4 font-mono">{d.column_count}</td>
                    <td className="py-2.5 px-4">
                      {d.has_labels ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                          Ground Truth Labels
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-semibold">
                          Factor-Calculated ({d.emission_factor_used})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {d.is_demo ? (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-semibold">
                          Benchmark Demo
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[10px] font-semibold">
                          Uploaded
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => handleDelete(d.id, d.name)}
                        className="text-rose-600 hover:text-rose-800 p-1.5 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete dataset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
              {datasets.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No datasets available. Upload a CSV dataset or click "Load Demo Benchmark Dataset" above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dataset Schema & Data Preview */}
      {preview && (
        <section className="bg-white rounded-xl border border-gray-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <TableIcon className="w-4 h-4 text-emerald-600" />
                Dataset Telemetry Preview: {preview.name}
              </h3>
              <p className="text-xs text-gray-500">
                Displaying first {preview.sample_rows.length} rows of {preview.total_rows.toLocaleString()} total rows.
              </p>
            </div>
            <div className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full font-medium">
              {preview.columns.length} Identified Telemetry Columns
            </div>
          </div>

          {/* Column Mapping & Missing Value Detection Badges */}
          <div>
            <div className="text-xs font-semibold text-gray-700 mb-2">Column Mapping & Missing Value Detection:</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {preview.columns.map((col) => {
                const missing = preview.missing_counts[col] || 0
                const dtype = preview.dtypes[col] || 'unknown'
                return (
                  <div key={col} className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 text-xs">
                    <div className="font-semibold text-gray-800 truncate" title={col}>
                      {col}
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">Type: {dtype}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span>Missing:</span>
                      <span className={missing > 0 ? 'text-amber-600 font-bold' : 'text-emerald-600 font-semibold'}>
                        {missing} {missing > 0 ? '⚠️' : '✓'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Paginated Data Sample Table */}
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-700 font-semibold border-b border-gray-200">
                <tr>
                  {preview.columns.map((c) => (
                    <th key={c} className="py-2 px-3 whitespace-nowrap">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-mono text-[11px] text-gray-700">
                {preview.sample_rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    {preview.columns.map((col) => (
                      <td key={col} className="py-1.5 px-3 whitespace-nowrap">
                        {row[col] !== undefined && row[col] !== null ? String(row[col]) : '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

