import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor

from backend.app.config import MODEL_DIR
from backend.app.utils.metrics import compute_regression_metrics

ALGORITHM_MAP = {
    "linear_regression": {
        "name": "Linear Regression",
        "constructor": lambda: LinearRegression()
    },
    "random_forest": {
        "name": "Random Forest Regressor",
        "constructor": lambda: RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42)
    },
    "gradient_boosting": {
        "name": "Gradient Boosting Regressor",
        "constructor": lambda: GradientBoostingRegressor(n_estimators=100, learning_rate=0.08, max_depth=5, random_state=42)
    }
}

class ModelTrainer:
    def __init__(self, feature_columns: List[str], target_column: str = "carbon_emissions_kg"):
        self.feature_columns = feature_columns
        self.target_column = target_column

    def train_and_evaluate(
        self,
        algorithm_key: str,
        train_df: pd.DataFrame,
        test_df: pd.DataFrame,
        model_id: str,
        scaler: Any = None
    ) -> Dict[str, Any]:
        """
        Trains the specified model on train_df, evaluates on test_df,
        and saves the serialized model package to disk.
        """
        if algorithm_key not in ALGORITHM_MAP:
            raise ValueError(f"Unknown algorithm '{algorithm_key}'. Must be one of {list(ALGORITHM_MAP.keys())}")

        X_train = train_df[self.feature_columns].values
        y_train = train_df[self.target_column].values

        X_test = test_df[self.feature_columns].values
        y_test = test_df[self.target_column].values

        config = ALGORITHM_MAP[algorithm_key]
        model = config["constructor"]()
        model.fit(X_train, y_train)

        # Predict on test set
        y_pred = model.predict(X_test)
        metrics = compute_regression_metrics(y_test, y_pred)

        # Feature importances
        feature_importances = {}
        if hasattr(model, "feature_importances_"):
            importances = model.feature_importances_
            total = float(np.sum(importances))
            if total > 0:
                for col, imp in zip(self.feature_columns, importances):
                    feature_importances[col] = round(float(imp / total) * 100, 2)
        elif hasattr(model, "coef_"):
            coefs = np.abs(model.coef_)
            total = float(np.sum(coefs))
            if total > 0:
                for col, cf in zip(self.feature_columns, coefs):
                    feature_importances[col] = round(float(cf / total) * 100, 2)
            else:
                for col in self.feature_columns:
                    feature_importances[col] = round(100.0 / len(self.feature_columns), 2)

        # Prepare actual vs predicted sample for display (sample up to 40 chronological points)
        sample_size = min(40, len(y_test))
        step = max(1, len(y_test) // sample_size)
        actual_vs_predicted = []
        for i in range(0, len(y_test), step):
            if len(actual_vs_predicted) >= sample_size:
                break
            actual_vs_predicted.append({
                "index": int(i),
                "actual": round(float(y_test[i]), 2),
                "predicted": round(float(y_pred[i]), 2),
                "error": round(float(abs(y_test[i] - y_pred[i])), 2)
            })

        # Save model artifact
        model_filename = f"{model_id}.joblib"
        model_file_path = os.path.join(MODEL_DIR, model_filename)
        model_package = {
            "model_id": model_id,
            "algorithm_key": algorithm_key,
            "model_name": config["name"],
            "model": model,
            "feature_columns": self.feature_columns,
            "target_column": self.target_column,
            "scaler": scaler,
            "metrics": metrics
        }
        joblib.dump(model_package, model_file_path)

        return {
            "model_id": model_id,
            "model_name": config["name"],
            "algorithm_key": algorithm_key,
            "metrics": metrics,
            "feature_importances": feature_importances,
            "actual_vs_predicted": actual_vs_predicted,
            "model_file_path": model_file_path
        }

