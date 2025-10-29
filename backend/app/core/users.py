from typing import Optional
from app.schemas import UserInDB

fake_users_data = {
    # ...existing code...
}

def get_user(username: str) -> Optional[UserInDB]:
    if username in fake_users_data:
        user_data = fake_users_data[username].copy()
        user_data.pop("password", None)
        user_data["hashed_password"] = "dummy_hash"
        return UserInDB(**user_data)
    return None

def authenticate_user(username: str, password: str) -> Optional[UserInDB]:
    if username not in fake_users_data:
        return None
    if fake_users_data[username]["password"] == password:
        return get_user(username)
    return None