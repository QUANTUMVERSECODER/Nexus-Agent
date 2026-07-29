import asyncio
from app.models.base import get_sessionmaker
from app.models.user import User
from app.core.security import hash_password

async def seed():
    async with get_sessionmaker()() as db:
        u = User(email='admin@nexus.com', password_hash=hash_password('admin123'))
        db.add(u)
        await db.commit()
        print("Created user: admin@nexus.com / admin123")

if __name__ == "__main__":
    asyncio.run(seed())
