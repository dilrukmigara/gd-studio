"""Single-worker, stateless product segmentation service."""
import io, os, secrets, threading
import numpy as np
import onnxruntime as ort
from PIL import Image, UnidentifiedImageError
from fastapi import FastAPI, Request, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

local = os.getenv("LOCAL_STUDIO") == "1"
token = os.getenv("AI_TOKEN", "")
if not local and len(token) < 32:
    raise RuntimeError("Set a strong AI_TOKEN of at least 32 characters")
options = ort.SessionOptions()
options.intra_op_num_threads = 3
options.enable_cpu_mem_arena = False
net = ort.InferenceSession(os.getenv("MODEL_PATH", "/app/net.onnx"), options,
                           providers=["CPUExecutionProvider"])
slot = threading.Lock()
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
if local:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost","127.0.0.1"])

@app.get("/health")
def health():
    return {"ready": True, "model": "isnet-general-use"}

@app.get("/api/mask")
def config():
    return {"available": local}

def predict(raw):
    try:
        im = Image.open(io.BytesIO(raw), formats=["JPEG","PNG","WEBP"])
        if max(im.size)>2048 or min(im.size)<8:
            raise HTTPException(413, "Resize the image")
        rgb = im.convert("RGB").resize((1024,1024), Image.Resampling.LANCZOS)
    except (ValueError, OSError, UnidentifiedImageError, Image.DecompressionBombError):
        raise HTTPException(422, "Invalid image")
    x = np.asarray(rgb, dtype=np.float32)
    x = x/max(1.,float(x.max()))-.5
    y = net.run([net.get_outputs()[0].name], {net.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]
    spread = float(np.ptp(y))
    if not np.isfinite(spread) or spread < .02:
        raise HTTPException(422, "Try a closer selection")
    alpha = np.clip(((y-y.min())/spread-.02)*265,0,255).astype(np.uint8)
    buffer = io.BytesIO()
    Image.fromarray(alpha).save(buffer, "PNG")
    return Response(buffer.getvalue(), media_type="image/png",headers={"Cache-Control":"no-store"})

@app.post("/api/mask")
async def segment(req: Request):
    if local:
        if req.headers.get("x-studio")!="1":
            raise HTTPException(403)
    elif not secrets.compare_digest(req.headers.get("authorization","").encode(),("Bearer "+token).encode()):
        raise HTTPException(401)
    if req.headers.get("content-type") not in ("application/octet-stream","image/jpeg","image/png","image/webp"):
        raise HTTPException(415)
    if not slot.acquire(False):
        raise HTTPException(429, "Busy")
    try:
        data=bytearray()
        async for part in req.stream():
            if len(data)+len(part)>4000000:
                raise HTTPException(413)
            data.extend(part)
        return await run_in_threadpool(predict,data)
    finally:
        slot.release()

if local:
    app.mount("/", StaticFiles(directory="dist",html=True),name="studio")
