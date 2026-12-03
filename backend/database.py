import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("kernelwatch.db")


def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with connect() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            cpu REAL NOT NULL,
            ram REAL NOT NULL,
            disk REAL NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            pid INTEGER,
            process TEXT,
            message TEXT NOT NULL,
            severity TEXT NOT NULL
        )""")


def save_history(timestamp, cpu, ram, disk):
    with connect() as conn:
        conn.execute("INSERT INTO history(timestamp,cpu,ram,disk) VALUES(?,?,?,?)", (timestamp, cpu, ram, disk))
        conn.execute("DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT 300)")


def save_alert(alert):
    with connect() as conn:
        conn.execute("INSERT INTO alerts(timestamp,pid,process,message,severity) VALUES(?,?,?,?,?)",
                     (alert["timestamp"], alert["pid"], alert["process"], alert["message"], alert["severity"]))


def get_history():
    with connect() as conn:
        rows = conn.execute("SELECT timestamp,cpu,ram,disk FROM history ORDER BY id DESC LIMIT 60").fetchall()
    return [dict(row) for row in reversed(rows)]


def get_alerts():
    with connect() as conn:
        rows = conn.execute("SELECT id,timestamp,pid,process,message,severity FROM alerts ORDER BY id DESC LIMIT 30").fetchall()
    return [dict(row) for row in rows]
