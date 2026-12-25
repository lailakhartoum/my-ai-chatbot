
import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_PUBLISHABLE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY")

print("SUPABASE URL:", SUPABASE_URL)
print("SUPABASE KEY EXISTS:", bool(SUPABASE_PUBLISHABLE_KEY))

if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:
    raise ValueError("Supabase environment variables are missing.")


def authenticate_user(access_token: str):
    """
    Verify the Supabase access token and create
    a user-scoped Supabase client.
    """

    if not access_token:
        raise ValueError("Access token is missing.")

    auth_client = create_client(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )

    response = auth_client.auth.get_user(access_token)
    user = response.user

    if not user:
        raise ValueError("Invalid user session.")

    user_client = create_client(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    )

    user_client.postgrest.auth(access_token)

    return user, user_client


def test_supabase_auth(access_token: str):
    try:
        user, user_client = authenticate_user(access_token)

        print("AUTH SUCCESS")
        print("USER ID:", user.id)

        return True

    except Exception as e:
        print("AUTH TEST FAILED:", repr(e))
        return False
