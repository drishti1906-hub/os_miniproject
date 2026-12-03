import platform
import psutil
from datetime import datetime


def get_metrics():
    memory = psutil.virtual_memory()
    swap = psutil.swap_memory()
    disk = psutil.disk_usage('/')
    try:
        battery = psutil.sensors_battery()
        battery_percent = battery.percent if battery else None
    except Exception:
        battery_percent = None

    return {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "system": platform.system(),
        "hostname": platform.node(),
        "cpu_percent": psutil.cpu_percent(interval=0.1),
        "cpu_count": psutil.cpu_count(logical=True),
        "memory": {
            "total": memory.total,
            "used": memory.used,
            "available": memory.available,
            "percent": memory.percent,
        },
        "swap": {"total": swap.total, "used": swap.used, "percent": swap.percent},
        "disk": {"total": disk.total, "used": disk.used, "free": disk.free, "percent": disk.percent},
        "battery_percent": battery_percent,
    }


def get_processes(limit=30):
    rows = []
    for proc in psutil.process_iter(["pid", "name", "username", "status", "memory_info", "cpu_percent"]):
        try:
            info = proc.info
            mem = info.get("memory_info")
            rows.append({
                "pid": info.get("pid"),
                "name": info.get("name") or "Unknown",
                "username": info.get("username") or "—",
                "status": info.get("status") or "unknown",
                "memory_bytes": mem.rss if mem else 0,
                "cpu_percent": info.get("cpu_percent") or 0,
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            continue
    return sorted(rows, key=lambda p: p["memory_bytes"], reverse=True)[:limit]
