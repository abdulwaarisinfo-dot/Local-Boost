from starlette.testclient import TestClient


def test_health_returns_ok_and_db_connected(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["db"] == "connected"
