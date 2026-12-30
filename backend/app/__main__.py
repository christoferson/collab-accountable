import uvicorn

from backend.app import config


def main() -> None:
    uvicorn.run(
        "backend.app.main:create_app",
        factory=True,
        host=config.host(),
        port=config.port(),
    )


if __name__ == "__main__":
    main()
