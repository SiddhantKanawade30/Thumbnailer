import os
from dotenv import load_dotenv

load_dotenv()

CLOUDFLARE_ACCOUNT_ID=os.getenv("CLOUDFLARE_ACCOUNT_ID", "")
CLOUDFLARE_API_TOKEN = os.getenv("CLOUDFLARE_API_TOKEN", "")
IMAGE_KIT_PRIVATE_KEY=os.getenv("IMAGE_KIT_PRIVATE_KEY", "")
IMAGE_KIT_PUBLIC_KEY=os.getenv("IMAGE_KIT_PUBLIC_KEY", "")
IMAGE_KIT_URL_ENDPOINT=os.getenv("IMAGE_KIT_URL_ENDPOINT", "")

DATABASE_URL= "sqlite:///./thumbnailbuilder.db"