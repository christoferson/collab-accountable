import threading
import time

import uvicorn
from fastapi.testclient import TestClient

from backend.app import config
from backend.app.main import create_app


def test_health_reports_ok(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_unknown_route_is_404(client: TestClient) -> None:
    assert client.get("/api/nothing-here").status_code == 404


def test_server_listens_on_loopback_only() -> None:
    server = uvicorn.Server(
        uvicorn.Config(create_app("sqlite://"), host=config.host(), port=0, lifespan="off", log_level="error")
    )
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    try:
        deadline = time.monotonic() + 10
        while not server.started and time.monotonic() < deadline:
            time.sleep(0.05)
        assert server.started, "server did not start"
        addresses = {sock.getsockname()[0] for srv in server.servers for sock in srv.sockets}
        assert addresses == {"127.0.0.1"}
    finally:
        server.should_exit = True
        thread.join(timeout=10)


def test_a_request_with_another_host_name_is_refused(client: TestClient) -> None:
    # A web page that makes its own name point at 127.0.0.1 must not be able to talk to the app.
    assert client.get("/api/health", headers={"Host": "evil.example"}).status_code == 400
    assert client.get("/api/health", headers={"Host": "localhost:8000"}).status_code == 200
    assert client.get("/api/health").status_code == 200
