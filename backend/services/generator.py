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
        "Create a bold, dramatic YouTube thumbnail with ultra-high contrast, "
        "cinematic chiaroscuro lighting, a dark moody atmospheric background, "
        "and a powerful, symmetrical or rule-of-thirds composition. Use strong "
        "rim lighting around the subject to create depth and separation from "
        "the background. The person's face should be large, sharply focused, "
        "and prominent with an intense, dramatic, or serious expression. "
        "Ensure clean negative space on one side for text overlays. "
        "No watermarks, no random text, photorealistic, 8k quality."
    ),
    "clean_minimal": (
        "Create a clean, minimal, Apple-inspired YouTube thumbnail with bright "
        "softbox studio lighting, a crisp white or soft pastel gradient background, "
        "a modern professional aesthetic, and generous whitespace. Keep the "
        "composition sharp, balanced, and clutter-free with subtle natural shadows. "
        "The person should be sharply in focus, dressed neatly, looking approachable, "
        "confident, and professional with a warm natural smile. Leave open space "
        "for clean typography. No watermarks, no random text, crisp editorial look."
    ),
    "vibrant_energetic": (
        "Create a vibrant, high-energy YouTube thumbnail bursting with colorful "
        "neon or tropical gradients, dynamic slightly tilted angles, eye-catching "
        "pop-art style accent colors, and glowing background effects. Use bright, "
        "punchy lighting with crisp edge highlights on the subject. The person should "
        "be close-up with a highly expressive, excited, shocked, or engaging "
        "expression and dynamic hand gestures if fitting. Keep one area slightly "
        "uncluttered for bold overlay text. No watermarks, no random text."
    ),
    "tech_futuristic": (
        "Create a sleek, futuristic tech YouTube thumbnail featuring a dark navy "
        "or charcoal background accented with glowing cyan, electric blue, or "
        "purple neon light trails, subtle holographic UI elements, and soft bokeh "
        "depth of field. Apply cool-toned cinematic key lighting with contrasting "
        "neon rim lights on the subject. The person should look focused, sharp, "
        "and forward-thinking, positioned prominently to one side. Keep the background "
        "clean enough for readable title text. No watermarks, no random gibberish text."
    ),
    "warm_storytelling": (
        "Create a warm, cinematic storytelling YouTube thumbnail reminiscent of a "
        "documentary film still. Use golden-hour natural sunlight, rich warm earth "
        "tones, soft film grain, shallow depth of field, and an authentic, inviting "
        "environment in the background. The person should appear candid, thoughtful, "
        "or deeply engaged with genuine emotion on their face. Compose using the "
        "rule of thirds with soft dark shadows on one side for easy text placement. "
        "No water"
    )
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
            image_byte = await generate_thumbnail(prompt, style_prompt, headshot_url)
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
