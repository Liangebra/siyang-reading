FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m app && mkdir -p /app/data && chown app:app /app/data
COPY . .
USER app
EXPOSE 8080
CMD ["waitress-serve","--listen=0.0.0.0:8080","app:app"]
