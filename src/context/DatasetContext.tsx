import React, { createContext, useContext, useState, useEffect } from 'react'
import { DatasetSummary } from '../types'
import { listDatasets, seedDemoDataset } from '../services/api'

interface DatasetContextType {
  datasets: DatasetSummary[]
  activeDataset: DatasetSummary | null
  loading: boolean
  setActiveDatasetId: (id: string) => void
  refreshDatasets: () => Promise<void>
  loadBenchmarkDemo: () => Promise<void>
}

const DatasetContext = createContext<DatasetContextType | undefined>(undefined)

export const DatasetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [datasets, setDatasets] = useState<DatasetSummary[]>([])
  const [activeDataset, setActiveDataset] = useState<DatasetSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const refreshDatasets = async () => {
    try {
      setLoading(true)
      const list = await listDatasets()
      setDatasets(list)
      if (list.length > 0) {
        // Keep active dataset or select first
        setActiveDataset((prev) => {
          if (!prev) return list[0]
          const found = list.find((d) => d.id === prev.id)
          return found || list[0]
        })
      } else {
        setActiveDataset(null)
      }
    } catch (err) {
      console.error('Failed to load datasets:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadBenchmarkDemo = async () => {
    try {
      setLoading(true)
      await seedDemoDataset()
      await refreshDatasets()
    } catch (err) {
      console.error('Failed to seed demo dataset:', err)
    } finally {
      setLoading(false)
    }
  }

  const setActiveDatasetId = (id: string) => {
    const found = datasets.find((d) => d.id === id)
    if (found) {
      setActiveDataset(found)
    }
  }

  useEffect(() => {
    refreshDatasets()
  }, [])

  return (
    <DatasetContext.Provider
      value={{
        datasets,
        activeDataset,
        loading,
        setActiveDatasetId,
        refreshDatasets,
        loadBenchmarkDemo
      }}
    >
      {children}
    </DatasetContext.Provider>
  )
}

export const useDataset = () => {
  const context = useContext(DatasetContext)
  if (!context) {
    throw new Error('useDataset must be used within a DatasetProvider')
  }
  return context
}

