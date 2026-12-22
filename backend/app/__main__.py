import uvicorn

from backend.app import config


def main() -> None:
    uvicorn.run(
        "backend.app.main:create_app",
        factory=True,
        host=config.HOST,
        port=config.port(),
    )


if __name__ == "__main__":
    main()
