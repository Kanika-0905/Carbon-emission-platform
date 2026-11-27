import React from 'react'
import ChartCard from '../components/ChartCard'
import { emissionSeries, hotspots } from '../mockData'
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'

export default function CarbonMonitoring(){
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Carbon Monitoring</h2>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded shadow-sm">Energy Consumption<br/><div className="text-2xl font-semibold">520 kWh</div></div>
        <div className="bg-white p-4 rounded shadow-sm">Grid Consumption<br/><div className="text-2xl font-semibold">166 kWh</div></div>
        <div className="bg-white p-4 rounded shadow-sm">Renewable Energy<br/><div className="text-2xl font-semibold">354 kWh</div></div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Hourly energy consumption">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={emissionSeries}>
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Line dataKey="energy" stroke="#16a34a" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Hourly carbon emissions">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={emissionSeries}>
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Line dataKey="co2" stroke="#10b981" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div>
        <h3 className="text-lg font-semibold">Emission Hotspots</h3>
        <ul className="mt-2 space-y-2">
          {hotspots.map((h,i)=>(<li key={i} className="bg-white p-3 rounded shadow-sm flex justify-between"><div>{h.title}</div><div className="text-sm text-gray-500">{h.level}</div></li>))}
        </ul>
      </div>
    </div>
  )
}
