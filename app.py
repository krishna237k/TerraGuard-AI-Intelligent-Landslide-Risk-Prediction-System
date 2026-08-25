from flask import Flask, render_template, request, jsonify
import os
import joblib
import numpy as np
import pandas as pd

app = Flask(__name__)

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "models",
    "landslide_model.pkl"
)

model = joblib.load("models/landslide_model.pkl")

FEATURES = [
    "Rainfall_mm", "Slope_Angle", "Soil_Saturation", "Vegetation_Cover",
    "Rainfall_3Day", "Rainfall_7Day", "Aspect", "Elevation_m", "NDVI_Index",
    "Land_Use_Urban", "Land_Use_Forest", "Land_Use_Agriculture",
    "Earthquake_Activity", "Proximity_to_Water", "Distance_to_Road_m",
    "Temperature_C", "Humidity_percent", "Soil_pH", "Clay_Content",
    "Sand_Content", "Silt_Content", "Soil_Erosion_Rate",
    "Historical_Landslide_Count", "Soil_Type_Gravel", "Soil_Type_Sand",
    "Soil_Type_Silt", "Soil_Type_Clay", "Pore_Water_Pressure_kPa",
    "Soil_Moisture_Content", "Microseismic_Activity", "Acoustic_Emission_dB",
    "Soil_Strain", "Soil_Temperature_C", "TDR_Reflection_Index"
]

try:
    model = joblib.load(MODEL_PATH)
    print("✅ Model loaded successfully!")
except Exception as e:
    print("❌ Model loading failed:", e)
    model = None


def risk_level(probability):
    if probability < 0.20:
        return "VERY LOW"
    elif probability < 0.40:
        return "LOW"
    elif probability < 0.60:
        return "MODERATE"
    elif probability < 0.80:
        return "HIGH"
    return "CRITICAL"


def predict_risk(payload):
    if model is None:
        raise FileNotFoundError(
            "Model not found. Make sure landslide_model.pkl is inside models/."
        )

    row = {}
    for feature in FEATURES:
        value = payload.get(feature, np.nan)
        try:
            row[feature] = float(value)
        except (TypeError, ValueError):
            row[feature] = np.nan

    X = pd.DataFrame([row], columns=FEATURES)

    probability = float(model.predict_proba(X)[0, 1])
    prediction = int(model.predict(X)[0])

    return {
        "prediction": prediction,
        "probability": probability,
        "risk_score": round(probability * 100, 2),
        "risk_level": risk_level(probability)
    }


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True)
        if not data:
            return jsonify({"success": False, "error": "No input data received."}), 400

        result = predict_risk(data)
        return jsonify({"success": True, **result})

    except Exception as exc:
        print("❌ Prediction error:", str(exc))
        return jsonify({"success": False, "error": str(exc)}), 400


@app.route("/health")
def health():
    return jsonify({
        "status": "online",
        "model_loaded": model is not None
    })


if __name__ == "__main__":
    app.run(debug=True)