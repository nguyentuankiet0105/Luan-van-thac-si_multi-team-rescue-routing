FROM python:3.12-slim
WORKDIR /app
COPY pyproject.toml ./
COPY research_core research_core
COPY apps apps
RUN pip install --no-cache-dir ".[api]"
COPY data data
COPY artifacts artifacts
ENV RESCUE_ARTIFACTS=/app/artifacts RESCUE_GRAPHS=/app/data/graphs
EXPOSE 8000
CMD ["uvicorn", "apps.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
