import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple, Optional
from sklearn.preprocessing import StandardScaler, MinMaxScaler

class DataPreprocessor:
    def __init__(
        self,
        missing_strategy: str = "median",
        remove_duplicates: bool = True,
        handle_outliers: bool = True,
        outlier_method: str = "clip_iqr",
        selected_features: Optional[List[str]] = None,
        target_column: str = "carbon_emissions_kg",
        normalization: str = "StandardScaler",
        test_size: float = 0.2,
        split_method: str = "chronological"
    ):
        self.missing_strategy = missing_strategy
        self.remove_duplicates = remove_duplicates
        self.handle_outliers = handle_outliers
        self.outlier_method = outlier_method
        self.selected_features = selected_features
        self.target_column = target_column
        self.normalization = normalization
        self.test_size = test_size
        self.split_method = split_method

        self.scaler = None
        self.feature_names = []
        self.summary_before = {}
        self.summary_after = {}

    def extract_datetime_features(self, df: pd.DataFrame, time_col: str = "timestamp") -> pd.DataFrame:
        """Extracts temporal features like hour, day of week, is_weekend."""
        if time_col in df.columns:
            try:
                dt_series = pd.to_datetime(df[time_col], errors='coerce')
                df["hour"] = dt_series.dt.hour.fillna(12).astype(int)
                df["day_of_week"] = dt_series.dt.dayofweek.fillna(0).astype(int)
                df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)
            except Exception:
                pass
        return df

    def get_summary_stats(self, df: pd.DataFrame) -> Dict[str, Any]:
        """Calculates descriptive summary statistics for numerical columns."""
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        stats = {}
        for col in num_cols:
            series = df[col].dropna()
            if len(series) > 0:
                stats[col] = {
                    "count": int(series.count()),
                    "mean": round(float(series.mean()), 2),
                    "std": round(float(series.std()), 2) if len(series) > 1 else 0.0,
                    "min": round(float(series.min()), 2),
                    "q25": round(float(series.quantile(0.25)), 2),
                    "median": round(float(series.median()), 2),
                    "q75": round(float(series.quantile(0.75)), 2),
                    "max": round(float(series.max()), 2),
                    "missing": int(df[col].isna().sum())
                }
        return {
            "total_rows": len(df),
            "columns": list(df.columns),
            "column_stats": stats
        }

    def process(self, raw_df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame, Dict[str, Any]]:
        """
        Executes full preprocessing pipeline and returns (train_df, test_df, metadata_dict).
        """
        df = raw_df.copy()
        self.summary_before = self.get_summary_stats(df)

        # 1. Deduplication
        duplicates_removed = 0
        if self.remove_duplicates:
            orig_len = len(df)
            df = df.drop_duplicates()
            duplicates_removed = orig_len - len(df)

        # 2. Datetime feature extraction
        df = self.extract_datetime_features(df)

        # 3. Handle missing values
        num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        if self.missing_strategy == "median":
            for col in num_cols:
                median_val = df[col].median()
                df[col] = df[col].fillna(median_val if not pd.isna(median_val) else 0.0)
        elif self.missing_strategy == "mean":
            for col in num_cols:
                mean_val = df[col].mean()
                df[col] = df[col].fillna(mean_val if not pd.isna(mean_val) else 0.0)
        elif self.missing_strategy == "forward_fill":
            df[num_cols] = df[num_cols].ffill().bfill()
        elif self.missing_strategy == "drop":
            df = df.dropna(subset=num_cols)

        # 4. Outlier detection and treatment
        outliers_detected = 0
        if self.handle_outliers:
            for col in num_cols:
                if col == self.target_column:
                    continue
                q25 = df[col].quantile(0.25)
                q75 = df[col].quantile(0.75)
                iqr = q75 - q25
                lower_bound = q25 - 1.5 * iqr
                upper_bound = q75 + 1.5 * iqr
                
                col_outliers = ((df[col] < lower_bound) | (df[col] > upper_bound)).sum()
                outliers_detected += int(col_outliers)

                if self.outlier_method == "clip_iqr":
                    df[col] = df[col].clip(lower=lower_bound, upper=upper_bound)
                elif self.outlier_method == "drop_iqr":
                    df = df[(df[col] >= lower_bound) & (df[col] <= upper_bound)]

        # 5. Feature selection
        default_candidate_features = [
            "electricity_kwh", "renewable_kwh", "grid_kwh",
            "production_load", "operating_hours", "temperature_c",
            "humidity_pct", "hour", "day_of_week"
        ]
        available_features = [f for f in default_candidate_features if f in df.columns and f != self.target_column]
        if self.selected_features and len(self.selected_features) > 0:
            final_features = [f for f in self.selected_features if f in df.columns and f != self.target_column]
            if len(final_features) > 0:
                available_features = final_features

        self.feature_names = available_features

        # Ensure target column is present
        if self.target_column not in df.columns:
            # Fallback calculation if target is emissions
            if "electricity_kwh" in df.columns:
                grid = df["grid_kwh"] if "grid_kwh" in df.columns else df["electricity_kwh"]
                solar = df["renewable_kwh"] if "renewable_kwh" in df.columns else 0.0
                df[self.target_column] = (grid * 0.82) + (solar * 0.041)
            else:
                raise ValueError(f"Target column '{self.target_column}' not found and cannot be derived.")

        self.summary_after = self.get_summary_stats(df)

        # 6. Train/Test splitting
        if self.split_method == "chronological":
            split_idx = int(len(df) * (1.0 - self.test_size))
            train_df = df.iloc[:split_idx].copy()
            test_df = df.iloc[split_idx:].copy()
        else:
            shuffled = df.sample(frac=1.0, random_state=42)
            split_idx = int(len(df) * (1.0 - self.test_size))
            train_df = shuffled.iloc[:split_idx].copy()
            test_df = shuffled.iloc[split_idx:].copy()

        # 7. Normalization fit on train only to prevent leakage
        if self.normalization == "StandardScaler":
            self.scaler = StandardScaler()
            train_df[self.feature_names] = self.scaler.fit_transform(train_df[self.feature_names])
            test_df[self.feature_names] = self.scaler.transform(test_df[self.feature_names])
        elif self.normalization == "MinMaxScaler":
            self.scaler = MinMaxScaler()
            train_df[self.feature_names] = self.scaler.fit_transform(train_df[self.feature_names])
            test_df[self.feature_names] = self.scaler.transform(test_df[self.feature_names])

        metadata = {
            "missing_strategy": self.missing_strategy,
            "duplicates_removed": duplicates_removed,
            "outliers_detected": outliers_detected,
            "total_original_rows": len(raw_df),
            "train_rows": len(train_df),
            "test_rows": len(test_df),
            "feature_columns": self.feature_names,
            "target_column": self.target_column,
            "normalization": self.normalization,
            "split_method": self.split_method,
            "summary_before": self.summary_before,
            "summary_after": self.summary_after
        }

        return train_df, test_df, metadata

