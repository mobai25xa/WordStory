def test_register_success(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "alice@example.com", "password": "abc12345", "nickname": "Alice"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["token_type"] == "bearer"
    assert payload["access_token"]
    assert payload["user"]["email"] == "alice@example.com"


def test_register_duplicate_email(client):
    payload = {"email": "dup@example.com", "password": "abc12345", "nickname": "Dup"}
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 200

    second = client.post("/api/auth/register", json=payload)
    assert second.status_code == 409
    body = second.json()
    assert body["success"] is False
    assert body["error"]["code"] == "DUPLICATE_RESOURCE"


def test_login_success(client):
    client.post(
        "/api/auth/register",
        json={"email": "login@example.com", "password": "abc12345", "nickname": "Login"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "abc12345"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["access_token"]
    assert payload["user"]["nickname"] == "Login"


def test_login_wrong_password(client):
    client.post(
        "/api/auth/register",
        json={"email": "wrong@example.com", "password": "abc12345", "nickname": "Wrong"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "wrong@example.com", "password": "wrong-password"},
    )
    assert response.status_code == 401
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "AUTHENTICATION_ERROR"


def test_get_me_authenticated(client):
    register_resp = client.post(
        "/api/auth/register",
        json={"email": "me@example.com", "password": "abc12345", "nickname": "Me"},
    )
    token = register_resp.json()["access_token"]
    response = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["email"] == "me@example.com"
    assert payload["nickname"] == "Me"


def test_get_me_unauthenticated(client):
    response = client.get("/api/users/me")
    assert response.status_code == 401
