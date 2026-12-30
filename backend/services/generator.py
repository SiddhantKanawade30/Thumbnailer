import asyncio
import logging

from sqlmodel import Session, select
from database import engine
from models import Job, Thumbnail
from services.cloudflare_service import generate_thumbnail
from services.imagekit_service import upload_file

logger = logging.getLogger(__name__)

STYLES = {
    "bold_dramatic": (
        "Bold, dramatic YouTube thumbnail aesthetic: ultra-high contrast, "
        "cinematic chiaroscuro key lighting with crisp rim light separating the "
        "subject from a deep dark atmospheric backdrop. Intense, focused, "
        "authoritative presentation with clean editorial typography and sharp props."
    ),
    "clean_minimal": (
        "Clean, minimal, Apple-inspired editorial YouTube thumbnail aesthetic: "
        "bright softbox studio lighting, crisp off-white or warm neutral studio "
        "backdrop (no cheap gradients), balanced composition, subtle natural "
        "shadows, approachable confident expression, and sharp minimal typography."
    ),
    "vibrant_energetic": (
        "Vibrant, high-energy YouTube thumbnail aesthetic: punchy studio lighting "
        "with crisp edge highlights, dynamic slightly angled composition, bold "
        "high-contrast color accents, expressive engaging facial expression, and "
        "large punchy display typography."
    ),
    "tech_futuristic": (
        "Sleek, futuristic tech YouTube thumbnail aesthetic: deep charcoal or "
        "dark slate studio backdrop, subtle crisp UI/code/architecture cards in "
        "soft depth of field, cool-toned cinematic key lighting, sharp subject "
        "focus, and crisp modern geometric typography."
    ),
    "warm_storytelling": (
        "Warm, cinematic documentary YouTube thumbnail aesthetic: golden-hour "
        "natural studio sunlight, rich warm neutral/earth tones, subtle film "
        "texture, shallow depth of field, authentic thoughtful expression, and "
        "refined editorial typography."
    ),
}

STYLE_ORDER = ["bold_dramatic", "clean_minimal", "vibrant_energetic", "tech_futuristic", "warm_storytelling"]

async def generate_single_thumbnail(thumbnail_id: str, prompt:str, headshot_url: str):
    # in db mark as generating
    with Session(engine) as session:
        thumb = session.get(Thumbnail, thumbnail_id)
        thumb.status = "generating"
        style_name = thumb.style_name
        session.add(thumb)
        session.commit()

        style_prompt = STYLES[style_name]
    # make a Ai call to generate 

        try:
            image_byte = await generate_thumbnail(
                prompt,
                style_prompt,
                headshot_url,
                style_name=style_name,
            )
            with Session(engine) as session:
                thumb = session.get(Thumbnail, thumbnail_id) 
                job_id = thumb.job_id   
    # upload the generated image
            url = upload_file(
                file_bytes=image_byte,
                file_name=f"{thumbnail_id}",
                folder=f"/thumbnails/{job_id}/"
            )
    # in db save the url and mark as uploaded 
            with Session(engine) as session:
                thumb = session.get(Thumbnail, thumbnail_id)
                thumb.imagekit_url = url
                thumb.status = "uploaded"
                session.add(thumb)
                session.commit()
            logger.info(f"Thumbnail {thumbnail_id} generated and uploaded successfully")
        except Exception as e:
            logger.error(f"Error generating thumbnail in id {thumbnail_id} : {e}")
            with Session(engine) as session:
                thumb = session.get(Thumbnail, thumbnail_id)
                thumb.status = "failed"
                thumb.error_message = str(e)[:500]
                session.add(thumb)
                session.commit()


async def process_job(job_id: str):
    # mark job as processing
    # find all the thumbnails for this job 
    # start one worker for each thumbnail
    # wait for all workers to finish
    # mark job as completed/fail
    with Session(engine) as session:
        job = session.get(Job, job_id)
        job.status = "processing"
        prompt = job.prompt
        headshot_url = job.headshot_url
        session.add(job)
        session.commit()

        thumbnails = session.exec(
            select(Thumbnail).where(Thumbnail.job_id == job_id)
        ).all()

        thumbnails_ids = [t.id for t in thumbnails]

        tasks = [
            generate_single_thumbnail(tid, prompt, headshot_url)
            for tid in thumbnails_ids
        ]

        await asyncio.gather(*tasks, return_exceptions=True)

        with Session(engine) as session:
            thumbnails = session.exec(
            select(Thumbnail).where(Thumbnail.job_id == job_id)
            ).all()
            all_failed = all(t.status == "failed" for t in thumbnails)
            job = session.get(Job, job_id)
            job.status = "failed" if all_failed else "completed" 
            session.add(job)
            session.commit()
