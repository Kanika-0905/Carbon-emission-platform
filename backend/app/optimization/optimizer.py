import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from backend.app.utils.emission_factors import calculate_carbon_emissions

class ScenarioOptimizer:
    @staticmethod
    def calculate_scenario(
        baseline_data: Dict[str, float],
        scenario_inputs: Dict[str, float],
        grid_emission_factor: float = 0.82,
        renewable_emission_factor: float = 0.041
    ) -> Dict[str, Any]:
        """
        Compares a baseline operational profile against a proposed alternative scenario.
        """
        # Baseline calculations
        b_total_energy = float(baseline_data.get("electricity_kwh", 500.0))
        b_renewable_pct = float(baseline_data.get("renewable_pct", 20.0))
        b_renewable_kwh = float(baseline_data.get("renewable_kwh", b_total_energy * (b_renewable_pct / 100.0)))
        b_grid_kwh = float(baseline_data.get("grid_kwh", max(0.0, b_total_energy - b_renewable_kwh)))
        b_prod_load = float(baseline_data.get("production_load", 80.0))

        b_co2 = calculate_carbon_emissions(
            electricity_kwh=b_total_energy,
            renewable_kwh=b_renewable_kwh,
            grid_emission_factor=grid_emission_factor,
            renewable_emission_factor=renewable_emission_factor
        )

        # Scenario calculations
        s_total_energy = float(scenario_inputs.get("total_energy_kwh", b_total_energy))
        s_renewable_pct = float(scenario_inputs.get("renewable_pct", 40.0))
        s_renewable_kwh = s_total_energy * (s_renewable_pct / 100.0)
        
        # Grid kwh is either explicitly passed or derived
        if "grid_electricity_kwh" in scenario_inputs and scenario_inputs["grid_electricity_kwh"] is not None:
            s_grid_kwh = float(scenario_inputs["grid_electricity_kwh"])
        else:
            s_grid_kwh = max(0.0, s_total_energy - s_renewable_kwh)

        s_prod_load = float(scenario_inputs.get("production_load", b_prod_load))

        s_co2 = calculate_carbon_emissions(
            electricity_kwh=s_total_energy,
            renewable_kwh=s_renewable_kwh,
            grid_emission_factor=grid_emission_factor,
            renewable_emission_factor=renewable_emission_factor
        )

        # Differences
        co2_reduction_kg = round(b_co2 - s_co2, 2)
        co2_reduction_pct = round((co2_reduction_kg / b_co2 * 100), 2) if b_co2 > 0 else 0.0
        energy_diff_kwh = round(s_total_energy - b_total_energy, 2)

        # Carbon intensity per unit of production
        b_intensity = round(b_co2 / b_prod_load, 3) if b_prod_load > 0 else 0.0
        s_intensity = round(s_co2 / s_prod_load, 3) if s_prod_load > 0 else 0.0

        return {
            "baseline": {
                "total_energy_kwh": round(b_total_energy, 2),
                "renewable_pct": round(b_renewable_pct, 2),
                "renewable_kwh": round(b_renewable_kwh, 2),
                "grid_kwh": round(b_grid_kwh, 2),
                "production_load": round(b_prod_load, 1),
                "co2_kg": round(b_co2, 2),
                "carbon_intensity_kg_per_unit": b_intensity
            },
            "scenario": {
                "total_energy_kwh": round(s_total_energy, 2),
                "renewable_pct": round(s_renewable_pct, 2),
                "renewable_kwh": round(s_renewable_kwh, 2),
                "grid_kwh": round(s_grid_kwh, 2),
                "production_load": round(s_prod_load, 1),
                "co2_kg": round(s_co2, 2),
                "carbon_intensity_kg_per_unit": s_intensity
            },
            "reduction": {
                "co2_reduction_kg": co2_reduction_kg,
                "co2_reduction_pct": co2_reduction_pct,
                "energy_difference_kwh": energy_diff_kwh,
                "intensity_reduction_pct": round(((b_intensity - s_intensity) / b_intensity * 100), 2) if b_intensity > 0 else 0.0
            }
        }

