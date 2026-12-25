# GoalDigital AI Studio V2

## Mac quick start
Unzip and open Terminal in the Studio folder. Run `sh start.sh` with Python 3 installed. Open http://127.0.0.1:8787 in Chrome. Keep Terminal open and press Control+C to stop. This only serves the prebuilt files on your computer. No local password or npm install is needed. Opening index.html directly will not work.

## Edit and build
Use Node 24 and run `npm ci`, then `npm run dev`. Run `npm run build` after changes to regenerate dist. The public directory includes the matching ONNX Runtime Web 1.22 WASM files. Update both if changing runtime versions.

## Vercel
Push the contents of Studio to your private GitHub repository, including public and middleware.js. Import the repository in Vercel. Choose Vite, build command npm run build, output dist. Set STUDIO_PASSWORD to a long random ASCII password in Production and Preview before deployment. Use the username studio. Never prefix the secret with VITE_. Redeploy after password changes. Test access from a private browser window before use. The middleware is specific to Vercel. Publishing dist alone on static hosting omits password protection.

## Photos
The speaker is an illustration. Add up to six JPG, WebP or PNG images. Convert HEIC to JPEG first. Use a contrasting backdrop and one product per photo. The first inference loads local model assets. Use Original for comparison. Check thin cables, glass, labels and colour accuracy. If needed disable background removal and auto brightness. Scene, adjustments, logo, price and store name apply to every selected image. Use separate batches for different prices. Clear exports transparent pixels without a shadow. Download before refreshing or replacing photos. No cloud photo storage or generative backgrounds. Processing uses a maximum 1800 px input edge and 320 px segmentation. Try one photo on memory-constrained phones.

## Credits
U²-Net small by Xuebin Qin et al. https://github.com/xuebinqin/U-2-Net
ONNX weights distributed by rembg https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
ONNX Runtime Web by Microsoft https://github.com/microsoft/onnxruntime
