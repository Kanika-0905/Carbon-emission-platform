import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { DatasetProvider } from './context/DatasetContext'
import MainLayout from './components/MainLayout'
import Dashboard from './pages/Dashboard'
import DataIngestion from './pages/DataIngestion'
import DataPreprocessing from './pages/DataPreprocessing'
import MLPrediction from './pages/MLPrediction'
import Optimization from './pages/Optimization'
import Recommendations from './pages/Recommendations'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

export default function App() {
  return (
    <DatasetProvider>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="datasets" element={<DataIngestion />} />
          <Route path="preprocessing" element={<DataPreprocessing />} />
          <Route path="predict" element={<MLPrediction />} />
          <Route path="optimize" element={<Optimization />} />
          <Route path="what-if" element={<Navigate to="/optimize" replace />} />
          <Route path="monitor" element={<Navigate to="/" replace />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DatasetProvider>
  )
}
