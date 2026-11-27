import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from pathlib import Path

def generate_sample_dataset(num_days: int = 45, interval_hours: int = 1) -> pd.DataFrame:
    """
    Generates realistic industrial energy consumption and carbon emission records.
    Contains realistic diurnal patterns, seasonality, weather effects, and production cycles.
    """
    np.random.seed(42)
    start_time = datetime(2026, 1, 1, 0, 0, 0)
    total_steps = (num_days * 24) // interval_hours

    timestamps = []
    electricity_kwh = []
    renewable_kwh = []
    grid_kwh = []
    production_load = []
    operating_hours = []
    temperature_c = []
    humidity_pct = []
    carbon_emissions_kg = []

    for step in range(total_steps):
        current_time = start_time + timedelta(hours=step * interval_hours)
        hour = current_time.hour
        day_of_week = current_time.weekday() # 0 = Monday, 6 = Sunday
        is_weekend = day_of_week >= 5

        # Ambient temperature has daily cycle + noise
        temp = 20.0 + 10.0 * np.sin((hour - 8) * np.pi / 12) + np.random.normal(0, 1.5)
        # Humidity is inversely related to temperature
        humidity = np.clip(75.0 - (temp - 20) * 1.8 + np.random.normal(0, 3.0), 20.0, 95.0)

        # Operational status: full operation on weekdays between 8:00 and 20:00
        if is_weekend:
            prod_load = float(np.clip(np.random.normal(30, 8), 10, 50))
            op_hours = float(np.clip(np.random.normal(4, 1), 0, 8))
            base_power = 180.0
        else:
            if 8 <= hour <= 20:
                prod_load = float(np.clip(np.random.normal(85, 10), 50, 100))
                op_hours = float(interval_hours)
                base_power = 450.0
            else:
                prod_load = float(np.clip(np.random.normal(40, 8), 20, 60))
                op_hours = float(interval_hours * 0.5)
                base_power = 240.0

        # Electricity consumption is driven by base power, production load, and cooling requirement when temp > 24
        cooling_load = max(0.0, (temp - 24.0) * 8.5)
        power_consumption = base_power + (prod_load * 3.2) + cooling_load + np.random.normal(0, 15.0)
        power_consumption = round(max(80.0, power_consumption), 2)

        # Solar renewable generation peaks between 9:00 and 17:00
        if 6 <= hour <= 18:
            solar_peak = np.sin((hour - 6) * np.pi / 12) ** 2
            solar_potential = 260.0 * solar_peak + np.random.normal(0, 10.0)
            solar_generation = round(float(np.clip(solar_potential, 0.0, power_consumption * 0.85)), 2)
        else:
            solar_generation = 0.0

        grid_usage = round(float(max(0.0, power_consumption - solar_generation)), 2)

        # Carbon emissions: Grid electricity (~0.82 kg/kWh) + Lifecycle Solar (~0.041 kg/kWh)
        # Slight combustion/generator usage during peak load (> 650 kWh)
        emissions = (grid_usage * 0.82) + (solar_generation * 0.041)
        if power_consumption > 650.0:
            emissions += (power_consumption - 650.0) * 0.15 # peak inefficiency
        emissions += np.random.normal(0, 3.0)
        emissions = round(float(max(20.0, emissions)), 2)

        timestamps.append(current_time.strftime("%Y-%m-%d %H:%M:%S"))
        electricity_kwh.append(power_consumption)
        renewable_kwh.append(solar_generation)
        grid_kwh.append(grid_usage)
        production_load.append(round(prod_load, 1))
        operating_hours.append(round(op_hours, 1))
        temperature_c.append(round(temp, 1))
        humidity_pct.append(round(humidity, 1))
        carbon_emissions_kg.append(emissions)

    df = pd.DataFrame({
        "timestamp": timestamps,
        "electricity_kwh": electricity_kwh,
        "renewable_kwh": renewable_kwh,
        "grid_kwh": grid_kwh,
        "production_load": production_load,
        "operating_hours": operating_hours,
        "temperature_c": temperature_c,
        "humidity_pct": humidity_pct,
        "carbon_emissions_kg": carbon_emissions_kg
    })
    return df

if __name__ == "__main__":
    out_dir = Path(__file__).resolve().parent
    df = generate_sample_dataset(num_days=45, interval_hours=1)
    file_path = out_dir / "sample_energy_data.csv"
    df.to_csv(file_path, index=False)
    print(f"Sample dataset generated successfully at {file_path} with {len(df)} records.")

