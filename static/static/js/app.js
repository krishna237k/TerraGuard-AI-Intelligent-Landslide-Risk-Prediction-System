const form = document.getElementById("predictionForm");
const message = document.getElementById("formMessage");

function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function setRiskColor(level) {
    const colors = {
        "VERY LOW": "#63bf98",
        "LOW": "#3b9a75",
        "MODERATE": "#d2aa32",
        "HIGH": "#d87527",
        "CRITICAL": "#d44a43"
    };
    return colors[level] || "#79d1ad";
}

function updateRiskUI(data) {
    const score = Number(data.risk_score || 0);
    const level = data.risk_level || "—";

    document.getElementById("riskScore").textContent = score.toFixed(1);
    document.getElementById("heroScore").textContent = Math.round(score);
    document.getElementById("riskBadge").textContent = level;
    document.getElementById("heroRisk").textContent = level;
    document.getElementById("predictionText").textContent =
        data.prediction === 1 ? "Landslide Risk" : "Lower Risk";
    document.getElementById("probabilityText").textContent =
        `${(Number(data.probability) * 100).toFixed(2)}%`;
    document.getElementById("resultStatus").textContent = "ANALYSIS COMPLETE";

    const meter = document.getElementById("riskMeter");
    meter.style.width = `${Math.min(score, 100)}%`;
    meter.style.background = setRiskColor(level);

    const badge = document.getElementById("riskBadge");
    badge.style.color = setRiskColor(level);
    badge.style.background = `${setRiskColor(level)}20`;

    const warning = document.getElementById("warningText");

    if (level === "CRITICAL") {
        warning.textContent =
            "Very high model-estimated risk. In a real deployment, this should trigger urgent field verification and emergency-response workflows.";
    } else if (level === "HIGH") {
        warning.textContent =
            "High model-estimated risk. Prioritize monitoring, field inspection and connectivity checks.";
    } else if (level === "MODERATE") {
        warning.textContent =
            "Moderate model-estimated risk. Continue monitoring rainfall, slope and soil conditions.";
    } else {
        warning.textContent =
            "The model estimates relatively lower risk under the submitted conditions. Continue routine monitoring.";
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";

    const button = form.querySelector(".predict-btn");
    const oldText = button.querySelector("span").textContent;
    button.querySelector("span").textContent = "Running XGBoost...";
    button.disabled = true;

    const payload = {};
    new FormData(form).forEach((value, key) => {
        payload[key] = value;
    });

    try {
        const response = await fetch("/predict", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Prediction failed.");
        }

        updateRiskUI(data);
        document.getElementById("resultCard").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    } catch (error) {
        message.textContent =
            "Prediction error: " + error.message +
            " Make sure the trained .pkl file is inside models/.";
    } finally {
        button.querySelector("span").textContent = oldText;
        button.disabled = false;
    }
});

function openReportModal() {
    document.getElementById("reportModal").classList.add("open");
}

function closeReportModal() {
    document.getElementById("reportModal").classList.remove("open");
}

function submitReport() {
    const type = document.getElementById("reportType").value;
    const location = document.getElementById("reportLocation").value.trim();
    const success = document.getElementById("reportSuccess");

    if (!location) {
        success.style.color = "#b9342c";
        success.textContent = "Please enter a location.";
        return;
    }

    success.style.color = "#0f5d45";
    success.textContent =
        `Report received: ${type}. This prototype stores the report in the UI workflow.`;

    setTimeout(closeReportModal, 1500);
}

document.getElementById("reportModal").addEventListener("click", (e) => {
    if (e.target.id === "reportModal") closeReportModal();
});

document.querySelectorAll(".map-filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".map-filter").forEach(b => b.classList.remove("active"));
        button.classList.add("active");
    });
});

// Placeholder for the metric from the notebook.
// Replace with your final measured ROC-AUC after training.
document.getElementById("modelAuc").textContent = "CV";
