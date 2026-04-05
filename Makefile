dev:
	uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

db-up:
	docker compose up -d

db-migrate:
	alembic revision --autogenerate -m "$(msg)"

db-upgrade:
	alembic upgrade head

test:
	pytest tests/ -v

seed:
	python scripts/import_wordlists.py
