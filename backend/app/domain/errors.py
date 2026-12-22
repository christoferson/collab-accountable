class DomainError(Exception):
    """Base for the three ways a request can be refused."""


class ValidationFailed(DomainError):
    """One or more fields are not acceptable. Holds a plain-words message for each field."""

    def __init__(self, errors: dict[str, str]) -> None:
        super().__init__("; ".join(f"{field}: {message}" for field, message in errors.items()))
        self.errors = errors


class NotFound(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class Conflict(DomainError):
    """The request is fine, but a rule blocks it in the current state."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message
