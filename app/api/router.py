from fastapi import APIRouter

from app.api import auth, quiz, review, statistics, stories, users, words

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/api/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/api/users", tags=["users"])
api_router.include_router(words.router, prefix="/api/words", tags=["words"])
api_router.include_router(stories.router, prefix="/api/stories", tags=["stories"])
api_router.include_router(quiz.router, prefix="/api/quiz", tags=["quiz"])
api_router.include_router(review.router, prefix="/api/review", tags=["review"])
api_router.include_router(statistics.router, prefix="/api/statistics", tags=["statistics"])
