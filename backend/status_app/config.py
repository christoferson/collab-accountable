"""Settings. Every value can be overridden by an environment variable, which the tests use."""

import json
import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Service:
    id: str
    name: str
    page_url: str
    api_url: str


def _path(variable: str, default: Path) -> Path:
    value = os.environ.get(variable)
    # Relative paths are read from the repo root, whatever the working directory is.
    return ROOT / value if value else default


def database_path() -> Path:
    return _path("STATUS_DB", ROOT / "data" / "status.db")


def check_interval() -> float:
    return float(os.environ.get("STATUS_INTERVAL_SECONDS", "60"))


def load_services(path: Path | None = None) -> list[Service]:
    path = path or _path("STATUS_SERVICES_FILE", ROOT / "backend" / "services.json")
    services = [Service(**entry) for entry in json.loads(path.read_text(encoding="utf-8"))]
    if len({service.id for service in services}) != len(services):
        raise ValueError(f"Service ids must be unique in {path}")
    for service in services:
        for url in (service.page_url, service.api_url):
            if not url.startswith(("http://", "https://")):
                raise ValueError(f"Address of {service.id} must start with http:// or https://: {url}")
    return services
