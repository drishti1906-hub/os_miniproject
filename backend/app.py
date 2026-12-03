from flask import Flask, jsonify
from flask_cors import CORS
from monitor import get_metrics, get_processes
from leak_detector import analyze_processes
import database

app = Flask(__name__)
CORS(app)
database.init_db()


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "application": "KernelWatch"})


@app.get("/api/metrics")
def metrics():
    data = get_metrics()
    processes = get_processes(limit=50)
    new_alerts = analyze_processes(processes)
    for alert in new_alerts:
        database.save_alert(alert)
    database.save_history(data["timestamp"], data["cpu_percent"], data["memory"]["percent"], data["disk"]["percent"])
    data["process_count"] = len(list(__import__("psutil").process_iter()))
    data["top_processes"] = processes[:8]
    return jsonify(data)


@app.get("/api/processes")
def processes():
    return jsonify(get_processes(limit=100))


@app.get("/api/history")
def history():
    return jsonify(database.get_history())


@app.get("/api/alerts")
def alerts():
    return jsonify(database.get_alerts())


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
