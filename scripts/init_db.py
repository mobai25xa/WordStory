from __future__ import annotations

import asyncio

import app.models  # noqa: F401
from app.database import Base, engine


async def _init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()


def main() -> None:
    asyncio.run(_init_db())
    print("Database tables initialized.")


if __name__ == "__main__":
    main()
