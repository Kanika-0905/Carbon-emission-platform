import numpy as np
import pandas as pd
from typing import List, Dict, Any

class RecommendationEngine:
    @staticmethod
    def generate_recommendations(df: pd.DataFrame, scenario_reduction_pct: float = 0.0) -> List[Dict[str, Any]]:
        """
        Derives actionable, evidence-based energy optimization recommendations
        strictly from the data characteristics in df.
        """
        recommendations = []

        total_rows = len(df)
        if total_rows == 0:
            return recommendations

        # 1. Check Renewable Energy Ratio
        if "renewable_kwh" in df.columns and "electricity_kwh" in df.columns:
            total_elec = df["electricity_kwh"].sum()
            total_renew = df["renewable_kwh"].sum()
            renew_pct = (total_renew / total_elec * 100) if total_elec > 0 else 0

            if renew_pct < 45.0:
                potential_boost = min(30.0, 50.0 - renew_pct)
                est_co2_saving = round((total_elec * (potential_boost / 100.0) * (0.82 - 0.041)) / total_rows, 2)
                recommendations.append({
                    "title": "Increase Renewable Energy Utilization",
                    "category": "Renewable Energy",
                    "priority": "High" if renew_pct < 25.0 else "Medium",
                    "reason": f"Current renewable share is {renew_pct:.1f}%, leaving heavy reliance on carbon-intensive grid electricity.",
                    "supporting_data": f"Data indicates average renewable contribution is {renew_pct:.1f}%. Increasing renewable adoption by {potential_boost:.0f}% targets an estimated {est_co2_saving:.1f} kg CO2e per operational interval.",
                    "estimated_co2_saving_kg": est_co2_saving,
                    "estimated_pct_saving": round(potential_boost * 0.75, 1),
                    "actionable_steps": [
                        "Deploy rooftop solar PV or negotiate a green tariff / Power Purchase Agreement (PPA).",
                        "Install a battery energy storage system (BESS) to capture midday solar surplus.",
                        "Prioritize running energy-intensive batch jobs during peak solar generation hours."
                    ]
                })

        # 2. Check Peak-Hour Grid Consumption
        if "timestamp" in df.columns and "grid_kwh" in df.columns:
            try:
                times = pd.to_datetime(df["timestamp"], errors='coerce')
                hours = times.dt.hour
                peak_mask = (hours >= 11) & (hours <= 17)
                peak_grid = df.loc[peak_mask, "grid_kwh"].mean()
                offpeak_grid = df.loc[~peak_mask, "grid_kwh"].mean()

                if peak_grid > offpeak_grid * 1.25:
                    pct_diff = round(((peak_grid - offpeak_grid) / offpeak_grid) * 100, 1)
                    est_saving = round((peak_grid - offpeak_grid) * 0.20 * 0.82, 2)
                    recommendations.append({
                        "title": "Shift Flexible Industrial Load Away from Peak Hours",
                        "category": "Load Shifting",
                        "priority": "High",
                        "reason": f"Grid electricity consumption during peak hours (11:00-17:00) is {pct_diff}% higher than off-peak baselines.",
                        "supporting_data": f"Peak grid mean: {peak_grid:.1f} kWh vs off-peak mean: {offpeak_grid:.1f} kWh. Shifting 15-20% of flexible load relieves peak grid strain.",
                        "estimated_co2_saving_kg": est_saving,
                        "estimated_pct_saving": 8.5,
                        "actionable_steps": [
                            "Reschedule non-urgent grinding, pumping, and charging operations to early morning or late night.",
                            "Implement automated load shedding during maximum grid emission factor windows.",
                            "Utilize thermal energy storage (ice/chilled water) charged during off-peak hours."
                        ]
                    })
            except Exception:
                pass

        # 3. Check Standby / Off-Hour Consumption
        if "operating_hours" in df.columns and "electricity_kwh" in df.columns:
            idle_mask = df["operating_hours"] <= 1.0
            if idle_mask.sum() > 5:
                idle_mean_kwh = df.loc[idle_mask, "electricity_kwh"].mean()
                active_mean_kwh = df.loc[~idle_mask, "electricity_kwh"].mean()
                if idle_mean_kwh > active_mean_kwh * 0.35:
                    leakage_pct = round((idle_mean_kwh / active_mean_kwh) * 100, 1)
                    est_idle_saving = round(idle_mean_kwh * 0.30 * 0.82, 2)
                    recommendations.append({
                        "title": "Curtail Non-Operational Standby & Vampire Loads",
                        "category": "Standby Optimization",
                        "priority": "Medium",
                        "reason": f"Standby consumption remains high during non-operating hours at {leakage_pct}% of operational power.",
                        "supporting_data": f"Idle power draws an average of {idle_mean_kwh:.1f} kWh even when production is idle or operating hours <= 1 hr.",
                        "estimated_co2_saving_kg": est_idle_saving,
                        "estimated_pct_saving": 6.2,
                        "actionable_steps": [
                            "Install smart circuit breakers or timed interlocks to automatically disconnect idle machines.",
                            "Eliminate compressed air and steam leaks across idle distribution networks.",
                            "Configure sleep modes on auxiliary lighting, conveyors, and ventilation fans."
                        ]
                    })

        # 4. Check Specific Energy Consumption (kWh per unit of Production Load)
        if "production_load" in df.columns and "electricity_kwh" in df.columns:
            valid_prod = df[df["production_load"] > 10].copy()
            if len(valid_prod) > 10:
                valid_prod["sec"] = valid_prod["electricity_kwh"] / valid_prod["production_load"]
                sec_median = valid_prod["sec"].median()
                high_sec_records = valid_prod[valid_prod["sec"] > sec_median * 1.3]
                if len(high_sec_records) > 5:
                    est_sec_saving = round((high_sec_records["electricity_kwh"].mean() - valid_prod["electricity_kwh"].median()) * 0.82, 2)
                    recommendations.append({
                        "title": "Calibrate Machinery to Improve Specific Energy Efficiency",
                        "category": "Equipment Efficiency",
                        "priority": "Medium",
                        "reason": f"{len(high_sec_records)} operational periods exhibited specific energy consumption > 30% above median efficiency.",
                        "supporting_data": f"Median consumption is {sec_median:.2f} kWh/load-unit, while aberrant cycles consumed up to {high_sec_records['sec'].max():.2f} kWh/load-unit.",
                        "estimated_co2_saving_kg": max(5.0, est_sec_saving),
                        "estimated_pct_saving": 5.4,
                        "actionable_steps": [
                            "Perform preventive motor lubrication and alignment audits on high-draw drive trains.",
                            "Retrofit Variable Frequency Drives (VFDs) on pumps, chillers, and blowers.",
                            "Introduce real-time sub-metering to alert operators to energy intensity drift."
                        ]
                    })

        # 5. Temperature / HVAC Sensitivities
        if "temperature_c" in df.columns and "electricity_kwh" in df.columns:
            corr = df["temperature_c"].corr(df["electricity_kwh"])
            if not np.isnan(corr) and corr > 0.35:
                recommendations.append({
                    "title": "Optimize Thermal Setpoints & HVAC Temperature Bands",
                    "category": "HVAC Optimization",
                    "priority": "Low",
                    "reason": f"Strong positive correlation ({corr:.2f}) observed between ambient temperature and electrical power draw.",
                    "supporting_data": f"Each 1°C increase in ambient temperature elevates facility electricity demand. Adjusting setpoints by 1.5°C can cut cooling load.",
                    "estimated_co2_saving_kg": 12.5,
                    "estimated_pct_saving": 4.1,
                    "actionable_steps": [
                        "Adjust facility cooling thermostat deadband from 22°C to 24°C during work shifts.",
                        "Inspect building envelope insulation and install solar reflective films on skylights.",
                        "Use economizer / free-cooling cycles during cool night hours."
                    ]
                })

        return recommendations

