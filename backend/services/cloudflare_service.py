
import base64
from io import BytesIO

import httpx
from PIL import Image, ImageOps

from config import CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN


MODEL_ID = "@cf/black-forest-labs/flux-2-klein-4b"

API_URL = (
    f"https://api.cloudflare.com/client/v4/accounts/"
    f"{CLOUDFLARE_ACCOUNT_ID}/ai/run/{MODEL_ID}"
)


async def prepare_headshot(headshot_url: str) -> bytes:
    """
    Download and resize the headshot.
    Klein 4B requires reference images smaller than 512x512.
    """

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(headshot_url, follow_redirects=True)
        response.raise_for_status()

    image = Image.open(BytesIO(response.content))

    # Correct image orientation using EXIF metadata.
    image = ImageOps.exif_transpose(image)

    # Keep aspect ratio and ensure both dimensions are below 512.
    image.thumbnail((511, 511))

    # Convert to RGB and save as JPEG.
    image = image.convert("RGB")

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=90)

    return buffer.getvalue()


async def generate_thumbnail(
    prompt: str,
    style_prompt: str,
    headshot_url: str
) -> bytes:

    """
    Generate a thumbnail using Cloudflare Workers AI.
    Takes a prompt, style prompt and reference headshot URL.
    Returns raw PNG bytes.
    """

    # 1. Prepare the headshot.
    headshot_bytes = await prepare_headshot(headshot_url)

    # 2. Combine style and user prompts.
    full_prompt = (
        f"{style_prompt}\n\n"
        f"User request: {prompt}\n\n"
        "IMPORTANT INSTRUCTIONS:\n"
        "Use the person from the provided reference image as "
        "the main subject of the thumbnail.\n"
        "Preserve their facial appearance and recognizable identity "
        "as closely as possible.\n"
        "Create a visually striking YouTube thumbnail.\n"
        "Use dramatic lighting, strong composition and vibrant colors.\n"
        "Do not add random text or watermarks."
    )

    # 3. Prepare Cloudflare API headers.
    headers = {
        "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}"
    }

    # 4. Prepare multipart request data.
    data = {
        "prompt": full_prompt,
        "width": "1280",
        "height": "720"
    }

    files = {
        "input_image_0": (
            "headshot.jpg",
            headshot_bytes,
            "image/jpeg"
        )
    }

    # 5. Send asynchronous request to Cloudflare.
    async with httpx.AsyncClient(timeout=180.0) as client:

        response = await client.post(
            API_URL,
            headers=headers,
            data=data,
            files=files
        )

        response.raise_for_status()

    # 6. Extract generated image.
    result = response.json()

    image_base64 = result.get("result", {}).get("image")

    if not image_base64:
        raise RuntimeError(
            f"Cloudflare did not return an image: {result}"
        )

    # 7. Decode Base64 into raw image bytes.
    image_bytes = base64.b64decode(image_base64)

    return image_bytes
