export interface DatasetSummary {
  id: string
  name: string
  filename: string
  description?: string
  row_count: number
  column_count: number
  columns: string[]
  column_mapping: Record<string, string>
  is_demo: boolean
  has_labels: boolean
  emission_factor_used: number
  created_at: string
}

export interface DatasetPreviewResponse {
  dataset_id: string
  name: string
  total_rows: number
  columns: string[]
  missing_counts: Record<string, number>
  dtypes: Record<string, string>
  sample_rows: Record<string, any>[]
  column_mapping: Record<string, string>
  has_carbon_label: boolean
}

export interface PreprocessRequest {
  dataset_id: string
  missing_strategy: 'median' | 'mean' | 'forward_fill' | 'drop'
  remove_duplicates: boolean
  handle_outliers: boolean
  outlier_method: 'clip_iqr' | 'drop_iqr' | 'zscore' | 'none'
  selected_features?: string[]
  target_column: string
  normalization: 'StandardScaler' | 'MinMaxScaler' | 'none'
  test_size: number
  split_method: 'chronological' | 'random'
}

export interface PreprocessResponse {
  preprocessed_id: string
  dataset_id: string
  missing_strategy: string
  duplicates_removed: number
  outliers_detected: number
  total_original_rows: number
  train_rows: number
  test_rows: number
  feature_columns: string[]
  target_column: string
  normalization: string
  summary_before: {
    total_rows: number
    columns: string[]
    column_stats: Record<string, any>
  }
  summary_after: {
    total_rows: number
    columns: string[]
    column_stats: Record<string, any>
  }
}

export interface ModelMetric {
  mae: number
  mse: number
  rmse: number
  r2_score: number
}

export interface ModelEvaluationSummary {
  model_id: string
  model_name: string
  algorithm_key: string
  metrics: ModelMetric
  feature_importances: Record<string, number>
  actual_vs_predicted: {
    index: number
    actual: number
    predicted: number
    error: number
  }[]
  is_active: boolean
  created_at: string
}

export interface TrainModelsResponse {
  dataset_id: string
  trained_models: ModelEvaluationSummary[]
  best_model_name: string
  best_algorithm_key: string
}

export interface PredictRequest {
  model_id?: string
  dataset_id?: string
  electricity_kwh: number
  renewable_kwh: number
  grid_kwh?: number
  production_load: number
  operating_hours: number
  temperature_c: number
  humidity_pct: number
  previous_co2?: number
}

export interface PredictionOutput {
  prediction_id: string
  model_id: string
  model_name: string
  predicted_co2_kg: number
  confidence_score: number
  expected_change_pct: number
  risk_level: 'Low' | 'Medium' | 'High'
  hourly_projection: {
    step: string
    hour: string
    predicted_co2_kg: number
  }[]
  daily_projection: {
    day_offset: string
    day_name: string
    projected_co2_kg: number
  }[]
  feature_contributions: {
    feature: string
    importance_pct: number
    input_value: number
  }[]
}

export interface OptimizationScenarioRequest {
  dataset_id?: string
  scenario_name: string
  grid_electricity_kwh: number
  renewable_pct: number
  total_energy_kwh: number
  production_load: number
  notes?: string
  emission_factor_grid?: number
  emission_factor_renewable?: number
}

export interface ScenarioComparisonResponse {
  scenario_id: string
  scenario_name: string
  baseline: {
    total_energy_kwh: number
    renewable_pct: number
    renewable_kwh?: number
    grid_kwh: number
    production_load: number
    co2_kg: number
    carbon_intensity_kg_per_unit?: number
  }
  optimized: {
    total_energy_kwh: number
    renewable_pct: number
    renewable_kwh?: number
    grid_kwh: number
    production_load: number
    co2_kg: number
    carbon_intensity_kg_per_unit?: number
  }
  reduction: {
    co2_reduction_kg: number
    co2_reduction_pct: number
    energy_difference_kwh: number
    intensity_reduction_pct?: number
  }
  notes?: string
  created_at: string
}

export interface RecommendationItem {
  id: string
  title: string
  category: string
  priority: 'High' | 'Medium' | 'Low'
  reason: string
  supporting_data: string
  estimated_co2_saving_kg: number
  estimated_pct_saving: number
  actionable_steps: string[]
}

export interface ReportResponse {
  id: string
  dataset_id: string
  report_type: string
  title: string
  summary_content: Record<string, any>
  download_pdf_url?: string
  download_csv_url?: string
  created_at: string
}

export interface DashboardSummaryResponse {
  dataset_id: string | null
  dataset_name: string | null
  total_energy_kwh: number
  total_carbon_emissions_kg: number
  avg_predicted_carbon_kg: number | null
  renewable_utilization_pct: number
  potential_emission_reduction_kg: number
  potential_emission_reduction_pct: number
  energy_trends: {
    timestamp: string
    total_energy: number
    grid_energy: number
    renewable_energy: number
  }[]
  carbon_trends: {
    timestamp: string
    emissions_kg: number
  }[]
  energy_source_distribution: {
    name: string
    value: number
    pct: number
  }[]
  recent_predictions: {
    id: string
    predicted_co2_kg: number
    confidence_score: number
    created_at: string
  }[]
  recent_scenarios: {
    id: string
    name: string
    reduction_kg: number
    reduction_pct: number
    created_at: string
  }[]
  top_recommendations: RecommendationItem[]
}
