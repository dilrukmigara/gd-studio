# GoalDigital AI Studio V3

## Run the full studio on a Mac

Install Docker Desktop for Apple silicon and start it. In Terminal run

```sh
git clone https://github.com/dilrukmigara/gd-studio.git
cd gd-studio
docker compose up -d --build
curl http://127.0.0.1:8787/health
```

If you already have a checkout, use git pull --ff-only instead of cloning. Stop any copy using port 8787 first. The first build downloads IS-Net (about 170 MiB), Python dependencies and Node packages. Wait for health to report ready. Open http://127.0.0.1:8787 and check Server AI is selected. Use docker compose logs studio to troubleshoot and docker compose down to stop. This local mode has no login. Keep it bound to loopback. Docker runs both the UI and the model locally. A hosted Vercel frontend cannot access this private endpoint.

## Vercel frontend and Docker cloud backend

Use a Linux host with Docker Compose, a DNS hostname pointing to it and ports 80 and 443 available to Caddy. Start with a 4 GB or larger test machine and measure peak memory before increasing concurrency. Clone this repository and run the following from its root, replacing the hostname. Only create a fresh .env if it does not already exist.

```sh
umask 077
test -e .env || printf 'AI_DOMAIN=ai.example.com\nAI_TOKEN=%s\n' "$(openssl rand -hex 32)" > .env
docker compose -f compose.cloud.yaml up -d --build
docker compose -f compose.cloud.yaml ps
curl https://ai.example.com/health
```

Cloud mode serves the inference API behind HTTPS. Leave port 8080 internal. Set these server-side Vercel environment variables and redeploy the Vite project from the repository root.

| Name | Value |
| --- | --- |
| STUDIO_PASSWORD | Long random ASCII login password for username studio |
| AI_URL | https://ai.example.com with the real hostname |
| AI_TOKEN | Exact secret from the server's .env |

Do not expose secrets in VITE_ variables, repo files or chat. Set credentials only for trusted deployments. The /api/mask Vercel function forwards authenticated requests to Docker. Browser AI stays available if cloud variables are missing. Server AI sends a resized JPEG through Vercel and receives a grayscale mask. No application photo database is used. The server handles one inference at a time. A busy server returns 429. Verify both login and an actual product upload after deployment.

## Product workflow

1. Choose Browser AI for local-only processing or Server AI before uploading. Switching affects future uploads and selections.
2. Upload a photo. If several objects are present, choose Select product / refine. Drag a box around the item with a narrow margin and click Isolate selection.
3. Erase unwanted areas or restore missing edges. Apply and compare against Original. Brushes cannot recover pixels hidden behind a hand. For rectangular books use Book scan and adjust the four corners. Optional thumb repair copies nearby texture for dark covers only.
4. Choose a scene, logo and export size. Inspect product details before saving.

IS-Net general use weights come from https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx and are verified during Docker build. Review upstream model terms before offering a paid service.


## Browser-only alternative after npm ci and npm run build
Unzip and open Terminal in the Studio folder. Run `sh start.sh` with Python 3 installed. Open http://127.0.0.1:8787 in Chrome. Keep Terminal open and press Control+C to stop. This only serves the prebuilt files on your computer. No local password is required. Opening index.html directly will not work.

## Edit and build
Use Node 24 and run `npm ci`, then `npm run dev`. Run `npm run build` after changes to regenerate dist. The public directory includes the matching ONNX Runtime Web 1.22 WASM files. Update both if changing runtime versions.

## Browser-only Vercel setup
Push the contents of Studio to your private GitHub repository, including public and middleware.js. Import the repository in Vercel. Choose Vite, build command npm run build, output dist. Set STUDIO_PASSWORD to a long random ASCII password in Production and Preview before deployment. Use the username studio. Never prefix the secret with VITE_. Redeploy after password changes. Test access from a private browser window before use. The middleware is specific to Vercel. Publishing dist alone on static hosting omits password protection.

## Photos
The speaker is an illustration. Add up to six JPG, WebP or PNG images. Convert HEIC to JPEG first. Use a contrasting backdrop and one product per photo. The first inference loads local model assets. Use Original for comparison. Check thin cables, glass, labels and colour accuracy. If needed disable background removal and auto brightness. Scene, adjustments, logo, price and store name apply to every selected image. Use separate batches for different prices. Clear exports transparent pixels without a shadow. Download before refreshing or replacing photos. No cloud photo storage or generative backgrounds. Processing uses a maximum 1800 px input edge and 320 px segmentation. Try one photo on memory-constrained phones.

## Credits
U²-Net small by Xuebin Qin et al. https://github.com/xuebinqin/U-2-Net
ONNX weights distributed by rembg https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
ONNX Runtime Web by Microsoft https://github.com/microsoft/onnxruntime
