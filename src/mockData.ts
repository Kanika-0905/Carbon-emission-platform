import { EmissionPoint } from './types'

export const KPIS = {
  currentCo2: '428.6 kg CO₂e',
  energy: '520 kWh',
  renewable: '68%',
  carbonReduction: '14.8%',
  cost: '₹4,860',
  efficiency: '86 / 100'
}

export const emissionSeries: EmissionPoint[] = Array.from({length:30}).map((_,i)=>{
  const energy = 480 + Math.round(Math.sin(i/3)*40 + Math.random()*20)
  const co2 = Math.round(energy * 0.82 * 10)/10
  const ts = new Date(Date.now() - (29-i)*24*3600*1000).toISOString().slice(0,10)
  return { timestamp: ts, energy, co2 }
})

export const energySourceDistribution = [
  { name: 'Solar', value: 54 },
  { name: 'Grid', value: 32 },
  { name: 'Other Renewable', value: 14 },
  { name: 'Conventional', value: 20 }
]

export const emissionsBySource = [
  { name: 'Electricity', value: 55 },
  { name: 'Fuel', value: 20 },
  { name: 'Manufacturing', value: 15 },
  { name: 'Transportation', value: 10 }
]

export const hotspots = [
  { title: 'Peak-hour electricity', level: 'High' },
  { title: 'Production Line A', level: 'Medium' },
  { title: 'HVAC System', level: 'Medium' },
  { title: 'Transportation', level: 'Low' }
]

export const recommendationsMock = [
  {
    priority: 'High',
    title: 'Shift flexible load from peak hours',
    description: 'Move approximately 15% of flexible energy consumption from peak hours to a lower-carbon period.',
    co2Reduction: '12.4%',
    costReduction: '8.1%'
  },
  {
    priority: 'Medium',
    title: 'Increase renewable energy utilization',
    description: 'Increase on-site solar dispatch and battery use during peak.',
    co2Reduction: '7.8%'
  },
  {
    priority: 'Medium',
    title: 'Reduce unnecessary standby consumption',
    description: 'Audit and switch off idle equipment during non-operational hours.',
    co2Reduction: '4.3%'
  }
]
