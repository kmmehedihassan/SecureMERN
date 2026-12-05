"""Credential-stuffing simulation against your OWN local SecureMERN instance.

Sends a stream of bad logins and reports the status-code mix, demonstrating
that the per-IP auth limiter (HTTP 429) and per-account lockout (HTTP 423)
kick in. Only run this against a deployment you own.

    pip install requests
    LOGIN_URL=http://localhost:5002/api/auth/login DURATION_SEC=30 python scripts/cred_stuff.py
"""
import os
import threading
import time
from collections import Counter

import requests

LOGIN_URL = os.getenv("LOGIN_URL", "http://localhost:5002/api/auth/login")
DURATION_SEC = int(os.getenv("DURATION_SEC", "60"))
REQUESTS_PER_MIN = int(os.getenv("REQUESTS_PER_MIN", "600"))
THREAD_COUNT = int(os.getenv("THREADS", "10"))
EMAIL_TEMPLATE = os.getenv("EMAIL_TEMPLATE", "victim{}@example.com")

counts = Counter()
lock = threading.Lock()


def worker(thread_id: int) -> None:
    session = requests.Session()
    end_time = time.time() + DURATION_SEC
    interval = 60.0 / (REQUESTS_PER_MIN / THREAD_COUNT)
    i = thread_id
    while time.time() < end_time:
        payload = {"email": EMAIL_TEMPLATE.format(i % 50), "password": "Password123!", "code": "000000"}
        try:
            status = session.post(LOGIN_URL, json=payload, timeout=5).status_code
        except requests.RequestException:
            status = "error"
        with lock:
            counts[status] += 1
        time.sleep(interval)
        i += THREAD_COUNT


if __name__ == "__main__":
    threads = [threading.Thread(target=worker, args=(t,)) for t in range(THREAD_COUNT)]
    for th in threads:
        th.start()
    for th in threads:
        th.join()

    total = sum(counts.values()) or 1
    labels = {401: "rejected", 423: "account locked", 429: "rate limited"}
    for code, ct in counts.most_common():
        print(f"{code} {labels.get(code, '')}: {ct} ({ct / total * 100:.1f}%)")
