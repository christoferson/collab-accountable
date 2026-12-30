"""Serves the built frontend beside the API, so one server is the whole app."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse, Response


def serve_built_app(app: FastAPI, directory: Path) -> None:
    """Any address that isn't an API route or one of the built files opens the app. Call after the API routes."""
    root = directory.resolve()
    page = root / "index.html"
    if not page.is_file():
        raise RuntimeError(f"The app has not been built: {page} is missing. Run `npm run build` first.")
    # Listed once, so an address from a request is only ever compared with these names and never opened. Opening it
    # could leave the folder, or on Windows reach another computer.
    files = {file.relative_to(root).as_posix(): file for file in root.rglob("*") if file.is_file() and file != page}

    @app.api_route("/{address:path}", methods=["GET", "HEAD"], include_in_schema=False)
    def built_app(address: str) -> Response:
        if address == "api" or address.startswith("api/"):
            return JSONResponse(status_code=404, content={"message": "Not found."})
        if address in files:
            return FileResponse(files[address])
        # Always checked with the server again, so that a new deploy is picked up.
        return FileResponse(page, headers={"Cache-Control": "no-cache"})
