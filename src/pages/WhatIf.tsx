import React, { useState } from 'react'

export default function WhatIf(){
  const [scenario, setScenario] = useState({energy:520, production:80, renewable:68, hours:16, grid:32, temp:28})
  const [sim, setSim] = useState<any>(null)

  function simulate(){
    // mock simple logic
    const potentialReduction = Math.round((scenario.renewable - 60) * 0.5 * 10)/10
    setSim({reduction:`${potentialReduction}%`, co2Saved: Math.round(potentialReduction/100*428.6*10)/10, costSaved: Math.round(potentialReduction/100*4860)})
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">What-If Analysis</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded shadow-sm">
          <div className="space-y-3">
            <label>Energy Consumption</label>
            <input type="range" min={400} max={800} value={scenario.energy} onChange={e=>setScenario({...scenario, energy: Number(e.target.value)})} />
            <label>Production Load</label>
            <input type="range" min={10} max={100} value={scenario.production} onChange={e=>setScenario({...scenario, production: Number(e.target.value)})} />
            <label>Renewable Energy</label>
            <input type="range" min={0} max={100} value={scenario.renewable} onChange={e=>setScenario({...scenario, renewable: Number(e.target.value)})} />
            <button className="p-2 bg-icop-green text-white rounded" onClick={simulate}>Simulate</button>
          </div>
        </div>

        <div className="bg-white p-4 rounded shadow-sm">
          <div className="text-sm text-gray-500">Simulation Results</div>
          {sim ? (
            <div className="mt-3">
              <div>Potential Carbon Reduction: <strong>{sim.reduction}</strong></div>
              <div>Potential CO₂ Saved: <strong>{sim.co2Saved} kg</strong></div>
              <div>Potential Cost Saved: <strong>₹{sim.costSaved}</strong></div>
              <div className="mt-3 text-right"><button className="p-2 bg-icop-green text-white rounded">Apply Recommended Scenario</button></div>
            </div>
          ) : <div className="text-sm text-gray-500 mt-3">Adjust sliders and simulate a scenario.</div>}
        </div>
      </div>
    </div>
  )
}
