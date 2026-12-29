from services.cloudflare_service import generate_thumbnail

image_bytes = await generate_thumbnail(
    prompt=prompt,
    style_prompt=style_prompt,
    headshot_url=headshot_url
)