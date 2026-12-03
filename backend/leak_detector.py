from collections import defaultdict, deque
from datetime import datetime

# This is a heuristic: sustained RSS growth can indicate a leak, but is not proof.
_samples = defaultdict(lambda: deque(maxlen=6))
_last_alert = {}


def analyze_processes(processes):
    alerts = []
    active_pids = set()
    now = datetime.now().isoformat(timespec="seconds")
    for proc in processes:
        pid = proc["pid"]
        active_pids.add(pid)
        history = _samples[pid]
        history.append(proc["memory_bytes"])
        if len(history) >= 5:
            growth = history[-1] - history[0]
            # Require growth across consecutive observations and at least 50 MiB.
            increasing_steps = sum(1 for a, b in zip(history, list(history)[1:]) if b > a)
            if growth >= 50 * 1024 * 1024 and increasing_steps >= 4:
                if _last_alert.get(pid) != now:
                    alerts.append({
                        "pid": pid,
                        "process": proc["name"],
                        "growth_bytes": growth,
                        "message": f"{proc['name']} (PID {pid}) showed sustained memory growth.",
                        "timestamp": now,
                        "severity": "warning",
                    })
                    _last_alert[pid] = now
    # Drop histories for processes no longer present to keep memory bounded.
    for pid in list(_samples.keys()):
        if pid not in active_pids:
            _samples.pop(pid, None)
            _last_alert.pop(pid, None)
    return alerts
