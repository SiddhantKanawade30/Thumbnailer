import base64
import json
import logging
import re
from io import BytesIO

import httpx
from PIL import Image, ImageOps

from config import CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN

logger = logging.getLogger(__name__)

REASONING_MODEL_ID = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
FALLBACK_REASONING_MODEL_ID = "@cf/qwen/qwen3.8-27b"
IMAGE_MODEL_ID = "@cf/black-forest-labs/flux-2-klein-4b"


def _cf_ai_url(model_id: str) -> str:
    return (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{CLOUDFLARE_ACCOUNT_ID}/ai/run/{model_id}"
    )


ART_DIRECTOR_SYSTEM_PROMPT = """You are an elite YouTube Thumbnail Art Director and Visual Prompt Engineer.
Your job is to transform a short user request and a visual style directive into a complete, high-converting, unambiguous prompt for an image generation model (FLUX.2 Klein) that receives the creator's reference headshot.

Before writing the final prompt, you MUST reason internally through these exact design questions and return ONLY a valid JSON object with these keys:
1. "topic_and_intent": What is the exact subject, domain, product, or skill? What tone (authoritative, minimalist editorial, energetic, documentary) should the creator project?
2. "recognizable_logo_and_props": Which iconic logo, symbol, or domain visual makes this topic instantly recognizable in 0.5 seconds? Describe the logo's exact visual geometry and brand colors (e.g., for FastAPI: a clean teal #009688 circular badge containing a sharp white lightning bolt icon; for Python: intertwined blue and yellow geometric serpents; for Docker: clean blue container whale; for Next.js: sharp monochrome N circle mark; for Finance/Trading: clean candlestick chart card; etc.). Also specify 1-2 clean supporting props or UI cards in soft depth-of-field (e.g., a crisp API endpoint card or minimal code window) so the frame looks purposeful and rich, never an empty portrait.
3. "text_overlay": Choose ONE short, ultra-punchy headline (1 to 3 words MAX, e.g., "FASTAPI" or "FASTAPI COURSE") and at most ONE tiny 2-word sub-badge (e.g., "FULL COURSE") so the image generator spells every letter cleanly without typos. Specify exact font style (bold geometric sans-serif), color, and high contrast against its background.
4. "spatial_layout": Divide the 16:9 (1280x720) widescreen frame into clean zones:
   - Subject zone (e.g., right third): chest-up portrait of the person from the reference headshot, facing the camera with an authentic, confident expression, clearly separated from the backdrop.
   - Text zone (e.g., left third): bold headline text stacked cleanly with generous margin, never overlapping the subject's face or shoulders.
   - Emblem & depth zone (left/center-left): place the recognizable topic logo right above or beside the headline, with subtle soft-focus UI/prop cards behind it.
5. "constraints_check": Confirm all user constraints (e.g., if user asks for clean/professional/no cheap gradients, use matte solid architectural studio surfaces and crisp natural lighting with zero rainbow/neon gradients).
6. "final_image_prompt": A single cohesive, concrete, 120-180 word image-generation prompt for FLUX.2 Klein incorporating:
   - Explicit identity preservation ("Use the person from the provided reference image as the main subject on the right third of the frame, preserving their exact facial features, skin tone, hair, and recognizable identity...").
   - Exact expression, wardrobe, lighting, and background texture matching the requested style.
   - Exact quoted headline text (e.g., large bold clean geometric sans-serif letters reading "FASTAPI" and smaller crisp subtitle reading "FULL COURSE") with exact placement.
   - Exact visual shape and color description of the topic logo/icon and supporting background props/UI cards.
   - NEVER include hex color codes (write "teal", "deep charcoal", "warm cream" instead) and NEVER include meta-labels like "font style:" or "sub-badge:" inside final_image_prompt.
   - End with: "Crisp legible typography with exact spelling, balanced 16:9 YouTube thumbnail composition, photorealistic editorial quality, no watermarks, no gibberish extra text."

Return ONLY valid JSON (no markdown fences, no commentary outside JSON)."""


def _extract_llm_content(payload: dict) -> str:
    result = payload.get("result", {})
    if isinstance(result, dict):
        choices = result.get("choices")
        if isinstance(choices, list) and choices:
            message = choices[0].get("message", {})
            if isinstance(message, dict) and message.get("content"):
                return str(message["content"]).strip()
        if result.get("response"):
            return str(result["response"]).strip()
    return ""


def _parse_art_director_json(raw_text: str) -> dict | None:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            try:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                return None
    return None


async def reason_thumbnail_prompt(
    user_prompt: str,
    style_prompt: str,
    style_name: str = "",
) -> str:
    """
    Use a Cloudflare Workers AI reasoning LLM to expand a short user prompt
    into a detailed art-directed FLUX prompt with text, logo, and layout zoning.
    """
    headers = {"Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}"}
    user_message = (
        f"User request: {user_prompt}\n"
        f"Selected style ({style_name or 'custom'}): {style_prompt}\n\n"
        "Reason through all 6 JSON fields carefully and produce final_image_prompt."
    )

    for model_id in (REASONING_MODEL_ID, FALLBACK_REASONING_MODEL_ID):
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(
                    _cf_ai_url(model_id),
                    headers=headers,
                    json={
                        "messages": [
                            {"role": "system", "content": ART_DIRECTOR_SYSTEM_PROMPT},
                            {"role": "user", "content": user_message},
                        ],
                        "max_tokens": 900,
                        "temperature": 0.35,
                    },
                )
                response.raise_for_status()

            raw_content = _extract_llm_content(response.json())
            parsed = _parse_art_director_json(raw_content)
            if parsed and isinstance(parsed.get("final_image_prompt"), str):
                final_prompt = parsed["final_image_prompt"].strip()
                if len(final_prompt) > 40:
                    logger.info(
                        "Art director (%s) reasoned prompt [%s] -> headline=%s | prompt=%s",
                        model_id,
                        style_name,
                        parsed.get("text_overlay"),
                        final_prompt,
                    )
                    return final_prompt
        except Exception as exc:
            logger.warning("Reasoning model %s failed: %s", model_id, exc)

    # Fallback if both reasoning calls fail
    return (
        f"{style_prompt}\n\n"
        f"Topic and scene request: {user_prompt}\n"
        "Use the person from the provided reference image on the right third of the "
        "16:9 frame, preserving their exact facial appearance and recognizable identity. "
        "On the left two-thirds, include a crisp, relevant topic icon/logo, subtle "
        "supporting visual elements in soft depth of field, and a bold, short, "
        "clearly spelled 2-word title in clean high-contrast sans-serif typography. "
        "No watermarks, no gibberish text."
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
    image = ImageOps.exif_transpose(image)
    image.thumbnail((511, 511))
    image = image.convert("RGB")

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=90)
    return buffer.getvalue()


async def generate_thumbnail(
    prompt: str,
    style_prompt: str,
    headshot_url: str,
    style_name: str = "",
) -> bytes:
    """
    Reason over the user prompt using Cloudflare LLM, then generate a thumbnail
    using Cloudflare Workers AI FLUX.2 Klein 4B. Returns raw image bytes.
    """
    headshot_bytes = await prepare_headshot(headshot_url)
    full_prompt = await reason_thumbnail_prompt(
        user_prompt=prompt,
        style_prompt=style_prompt,
        style_name=style_name,
    )

    headers = {
        "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
    }

    data = {
        "prompt": full_prompt,
        "width": "1280",
        "height": "720",
    }

    files = {
        "input_image_0": (
            "headshot.jpg",
            headshot_bytes,
            "image/jpeg",
        )
    }

    async with httpx.AsyncClient(timeout=180.0) as client:
        response = await client.post(
            _cf_ai_url(IMAGE_MODEL_ID),
            headers=headers,
            data=data,
            files=files,
        )
        response.raise_for_status()

    result = response.json()
    image_base64 = result.get("result", {}).get("image")

    if not image_base64:
        raise RuntimeError(
            f"Cloudflare did not return an image: {result}"
        )

    return base64.b64decode(image_base64)
