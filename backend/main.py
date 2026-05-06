import asyncio
import json
import uuid
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from parsers.document_parser import parse_document
from team.orchestrator import run_pipeline

app = FastAPI(title="LexVault API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOADS_DIR = Path("uploads")
REPORTS_DIR = Path("reports")
UPLOADS_DIR.mkdir(exist_ok=True)
REPORTS_DIR.mkdir(exist_ok=True)

# In-memory job store: job_id -> { status, report, queue }
jobs: dict[str, dict] = {}


@app.get("/health")
async def health():
    return {"status": "ok", "service": "LexVault"}


@app.post("/upload")
async def upload_contract(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in (".pdf", ".docx", ".doc"):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    job_id = str(uuid.uuid4())
    upload_path = UPLOADS_DIR / f"{job_id}{suffix}"

    content = await file.read()
    upload_path.write_bytes(content)

    job_output_dir = REPORTS_DIR / job_id
    queue: asyncio.Queue = asyncio.Queue()

    jobs[job_id] = {
        "status": "pending",
        "filename": file.filename,
        "report": None,
        "queue": queue,
    }

    asyncio.create_task(_run_pipeline_task(job_id, upload_path, job_output_dir, queue))

    return {"job_id": job_id, "filename": file.filename}


async def _run_pipeline_task(
    job_id: str,
    upload_path: Path,
    output_dir: Path,
    queue: asyncio.Queue,
) -> None:
    jobs[job_id]["status"] = "running"

    async def on_progress(step: int, agent: str, message: str) -> None:
        await queue.put({
            "type": "progress",
            "step": step,
            "agent": agent,
            "message": message,
        })

    try:
        contract_text = parse_document(upload_path)

        await queue.put({
            "type": "progress",
            "step": 0,
            "agent": "Parser",
            "message": f"Document parsed — {len(contract_text):,} characters extracted",
        })

        report = await run_pipeline(contract_text, output_dir, on_progress)

        jobs[job_id]["status"] = "complete"
        jobs[job_id]["report"] = report

        await queue.put({
            "type": "complete",
            "report": json.loads(report.model_dump_json()),
        })

    except Exception as exc:
        jobs[job_id]["status"] = "error"
        await queue.put({"type": "error", "message": str(exc)})

    finally:
        # Keep upload file for debugging; remove if privacy is paramount
        pass


@app.websocket("/ws/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    if job_id not in jobs:
        await websocket.close(code=4004)
        return

    await websocket.accept()
    queue: asyncio.Queue = jobs[job_id]["queue"]

    try:
        while True:
            try:
                message = await asyncio.wait_for(queue.get(), timeout=300.0)
                await websocket.send_json(message)
                if message["type"] in ("complete", "error"):
                    break
            except asyncio.TimeoutError:
                await websocket.send_json({"type": "ping"})
    except WebSocketDisconnect:
        pass


@app.get("/report/{job_id}")
async def get_report(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    job = jobs[job_id]

    if job["status"] == "error":
        raise HTTPException(status_code=500, detail="Analysis failed")

    if job["status"] != "complete":
        raise HTTPException(status_code=202, detail="Analysis still in progress")

    return JSONResponse(content=json.loads(job["report"].model_dump_json()))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
