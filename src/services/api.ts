import axios from 'axios'
import {
  DatasetSummary,
  DatasetPreviewResponse,
  PreprocessRequest,
  PreprocessResponse,
  TrainModelsResponse,
  ModelEvaluationSummary,
  PredictRequest,
  PredictionOutput,
  OptimizationScenarioRequest,
  ScenarioComparisonResponse,
  RecommendationItem,
  ReportResponse,
  DashboardSummaryResponse
} from '../types'

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

// ==================== DASHBOARD ====================
export const getDashboardSummary = async (datasetId?: string): Promise<DashboardSummaryResponse> => {
  const params = datasetId ? { dataset_id: datasetId } : {}
  const res = await apiClient.get<DashboardSummaryResponse>('/dashboard/summary', { params })
  return res.data
}

// ==================== DATASETS ====================
export const listDatasets = async (): Promise<DatasetSummary[]> => {
  const res = await apiClient.get<DatasetSummary[]>('/datasets')
  return res.data
}

export const uploadDataset = async (
  file: File,
  name?: string,
  description?: string,
  emissionFactor: number = 0.82
): Promise<any> => {
  const formData = new FormData()
  formData.append('file', file)
  if (name) formData.append('dataset_name', name)
  if (description) formData.append('description', description)
  formData.append('emission_factor', emissionFactor.toString())

  const res = await apiClient.post('/datasets/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
  return res.data
}

export const seedDemoDataset = async (): Promise<any> => {
  const res = await apiClient.post('/datasets/seed-demo')
  return res.data
}

export const previewDataset = async (datasetId: string, limit: number = 20): Promise<DatasetPreviewResponse> => {
  const res = await apiClient.get<DatasetPreviewResponse>(`/datasets/${datasetId}/preview`, {
    params: { limit }
  })
  return res.data
}

export const addManualEntry = async (entry: any): Promise<any> => {
  const res = await apiClient.post('/datasets/manual-entry', entry)
  return res.data
}

export const deleteDataset = async (datasetId: string): Promise<any> => {
  const res = await apiClient.delete(`/datasets/${datasetId}`)
  return res.data
}

// ==================== PREPROCESSING ====================
export const runPreprocessing = async (req: PreprocessRequest): Promise<PreprocessResponse> => {
  const res = await apiClient.post<PreprocessResponse>('/preprocessing/run', req)
  return res.data
}

export const getLatestPreprocessing = async (datasetId: string): Promise<any> => {
  const res = await apiClient.get(`/preprocessing/${datasetId}/latest`)
  return res.data
}

// ==================== MACHINE LEARNING ====================
export const trainModels = async (
  datasetId: string,
  algorithms?: string[],
  featureColumns?: string[],
  targetColumn: string = 'carbon_emissions_kg'
): Promise<TrainModelsResponse> => {
  const res = await apiClient.post<TrainModelsResponse>('/ml/train', {
    dataset_id: datasetId,
    algorithms: algorithms || ['linear_regression', 'random_forest', 'gradient_boosting'],
    feature_columns: featureColumns,
    target_column: targetColumn
  })
  return res.data
}

export const listModels = async (datasetId?: string): Promise<ModelEvaluationSummary[]> => {
  const params = datasetId ? { dataset_id: datasetId } : {}
  const res = await apiClient.get<ModelEvaluationSummary[]>('/ml/models', { params })
  return res.data
}

export const predictEmissions = async (req: PredictRequest): Promise<PredictionOutput> => {
  const res = await apiClient.post<PredictionOutput>('/ml/predict', req)
  return res.data
}

// ==================== OPTIMIZATION & SCENARIOS ====================
export const createScenario = async (req: OptimizationScenarioRequest): Promise<ScenarioComparisonResponse> => {
  const res = await apiClient.post<ScenarioComparisonResponse>('/optimization/scenarios', req)
  return res.data
}

export const listScenarios = async (datasetId?: string): Promise<ScenarioComparisonResponse[]> => {
  const params = datasetId ? { dataset_id: datasetId } : {}
  const res = await apiClient.get<ScenarioComparisonResponse[]>('/optimization/scenarios', { params })
  return res.data
}

export const deleteScenario = async (scenarioId: string): Promise<any> => {
  const res = await apiClient.delete(`/optimization/scenarios/${scenarioId}`)
  return res.data
}

// ==================== RECOMMENDATIONS ====================
export const getRecommendations = async (datasetId?: string): Promise<RecommendationItem[]> => {
  const params = datasetId ? { dataset_id: datasetId } : {}
  const res = await apiClient.get<RecommendationItem[]>('/recommendations', { params })
  return res.data
}

// ==================== REPORTS ====================
export const generateReport = async (
  datasetId: string,
  reportType: string = 'full_summary',
  title?: string
): Promise<ReportResponse> => {
  const res = await apiClient.post<ReportResponse>('/reports/generate', {
    dataset_id: datasetId,
    report_type: reportType,
    title
  })
  return res.data
}

export const listReports = async (datasetId?: string): Promise<ReportResponse[]> => {
  const params = datasetId ? { dataset_id: datasetId } : {}
  const res = await apiClient.get<ReportResponse[]>('/reports', { params })
  return res.data
}

export default apiClient

