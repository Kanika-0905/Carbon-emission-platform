"""
Emission Factors and Environmental Carbon Calculation Utilities.
General Formula:
Carbon Emissions (kg CO2e) = Energy Consumption (kWh) * Emission Factor (kg CO2e/kWh)
"""

# Default regional emission factors (kg CO2e / kWh)
EMISSION_FACTORS = {
    "India (CEA Central Grid Baseline)": 0.82,
    "US Average (eGRID National)": 0.385,
    "EU Average": 0.23,
    "China National Grid": 0.581,
    "Global Average": 0.475,
    "On-site Solar Photovoltaic (Lifecycle)": 0.041,
    "Wind Energy (Lifecycle)": 0.015,
    "Hydroelectric (Lifecycle)": 0.024,
    "Natural Gas (Direct generation)": 0.490,
    "Diesel Generator (Captive)": 0.780
}

def calculate_carbon_emissions(
    electricity_kwh: float,
    renewable_kwh: float = 0.0,
    grid_emission_factor: float = 0.82,
    renewable_emission_factor: float = 0.041
) -> float:
    """
    Computes total carbon emissions in kg CO2e based on grid and renewable components.
    If renewable_kwh is not provided or 0, assumes all consumption is from grid electricity.
    """
    if electricity_kwh < 0:
        return 0.0
    
    # Cap renewable consumption at total electricity consumption
    renewable_used = min(max(0.0, renewable_kwh), electricity_kwh)
    grid_used = max(0.0, electricity_kwh - renewable_used)

    grid_co2 = grid_used * grid_emission_factor
    renewable_co2 = renewable_used * renewable_emission_factor
    
    total_co2 = round(grid_co2 + renewable_co2, 4)
    return total_co2

