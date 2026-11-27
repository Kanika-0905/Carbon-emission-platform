import { PredictInput, PredictResult } from '../types'

export async function predictEmissions(input: PredictInput): Promise<PredictResult> {
  // Mocked prediction logic — replace with POST /predict later
  await new Promise((r)=>setTimeout(r,400))
  const base = input.previousCo2 || 432.1
  const variation = (input.energyConsumption - 520) * 0.05
  const predicted = Math.max(200, Math.round((base + variation) * 10)/10)
  const confidence = 90 + Math.round(Math.random()*8)/10
  const expectedChangePercent = Math.round((predicted - base)/base*1000)/10
  return {
    predictedCo2: predicted,
    confidence,
    expectedChangePercent,
    risk: Math.abs(expectedChangePercent) > 15 ? 'High' : 'Low',
    nextHour: Math.round(predicted * 0.98 * 10)/10,
    nextDay: Math.round(predicted * 0.95*10)/10,
    next7Days: Array.from({length:7}).map((_,i)=> Math.round((predicted*(0.95 - i*0.005))*10)/10),
    factors: [
      { name: 'Energy Consumption', weight: 38 },
      { name: 'Production Load', weight: 24 },
      { name: 'Renewable Energy', weight: 18 },
      { name: 'Temperature', weight: 9 },
      { name: 'Grid Usage', weight: 7 },
      { name: 'Other', weight: 4 },
    ]
  }
}

export async function optimizeCarbon(params: any){
  await new Promise((r)=>setTimeout(r,400))
  return {
    recommendedScenario: {
      loadShifting: 15,
      renewableUtilization: 74,
      peakGridUsage: -10,
      expectedCo2: 365.2,
      expectedCost: 4441
    },
    comparison: {
      co2Current: 428.6,
      co2Optimized: 365.2,
      costCurrent: 4860,
      costOptimized: 4441,
      renewableCurrent: 68,
      renewableOptimized: 74,
      gridCurrent: 32,
      gridOptimized: 26
    }
  }
}

export async function getRecommendations(){
  await new Promise((r)=>setTimeout(r,200))
  return [
    {
      priority: 'High',
      title: 'Shift flexible load from peak hours',
      description: 'Move approximately 15% of flexible energy consumption from peak hours to a lower-carbon period.',
      co2Reduction: '12.4%',
      costReduction: '8.1%',
      difficulty: 'Medium'
    },
    {
      priority: 'Medium',
      title: 'Increase renewable energy utilization',
      description: 'Increase on-site solar dispatch and battery use during peak.',
      co2Reduction: '7.8%',
      costReduction: '4.5%',
      difficulty: 'Medium'
    },
    {
      priority: 'Medium',
      title: 'Reduce unnecessary standby consumption',
      description: 'Audit and switch off idle equipment during non-operational hours.',
      energyReduction: '4.3%'
    }
  ]
}
