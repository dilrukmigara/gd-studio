FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY package*.json ./
RUN npm ci
COPY *.tsx *.ts *.css *.html tsconfig.json ./
COPY public public
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 curl && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN curl -fSL --retry 3 https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx -o net.onnx && echo "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a  net.onnx" | sha256sum -c -
COPY --from=ui /ui/dist dist
COPY backend/app.py .
USER 10001
EXPOSE 8080
HEALTHCHECK --start-period=25s CMD curl -fsS http://127.0.0.1:8080/health || exit 1
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8080","--no-access-log"]
