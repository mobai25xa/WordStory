class WordStoryException(Exception):
    def __init__(self, message: str, code: str, status_code: int = 400):
        self.message = message
        self.code = code
        self.status_code = status_code
        super().__init__(message)


class AuthenticationError(WordStoryException):
    def __init__(self, message: str = "Authentication failed"):
        super().__init__(message=message, code="AUTHENTICATION_ERROR", status_code=401)


class AuthorizationError(WordStoryException):
    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(message=message, code="AUTHORIZATION_ERROR", status_code=403)


class NotFoundError(WordStoryException):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message=message, code="NOT_FOUND", status_code=404)


class DuplicateError(WordStoryException):
    def __init__(self, message: str = "Resource already exists"):
        super().__init__(message=message, code="DUPLICATE_RESOURCE", status_code=409)


class LLMServiceError(WordStoryException):
    def __init__(self, message: str = "Failed to call LLM service"):
        super().__init__(message=message, code="LLM_SERVICE_ERROR", status_code=502)


class RateLimitError(WordStoryException):
    def __init__(self, message: str = "Rate limit exceeded"):
        super().__init__(message=message, code="RATE_LIMIT", status_code=429)
