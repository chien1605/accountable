"""Builds the app and registers the routes."""

from contextlib import asynccontextmanager
from datetime import date

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from backend.database import Database
from backend.routes import activities, contacts, dashboard, deals, organizations

LABELS = {
    "organization_id": "Organization",
    "contact_id": "Contact",
    "deal_id": "Deal",
    "job_title": "Job title",
    "close_date": "Close date",
    "happened_at": "When",
    "follow_up_date": "Follow-up date",
}


def describe(error: dict) -> str:
    """One sentence a form can show for an input that was refused."""
    fields = [part for part in error["loc"] if isinstance(part, str) and part != "body"]
    if not fields:
        return error["msg"].removeprefix("Value error, ")
    field = fields[-1]
    label = LABELS.get(field, field.capitalize())
    if error["type"] in ("missing", "string_too_short") or error.get("input") is None:
        return f"{label} is required"
    if field == "probability":
        return "Probability must be a whole number from 0 to 100"
    if field == "value":
        return "Value must be a whole number of dollars, 0 or more"
    return f"{label}: {error['msg']}"


async def refused(request: Request, error: RequestValidationError) -> JSONResponse:
    return JSONResponse({"detail": describe(error.errors()[0])}, status_code=422)


def create_app(database: Database | None = None) -> FastAPI:
    database = database or Database()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        database.prepare(date.today())
        yield
        database.engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.state.database = database
    app.add_exception_handler(RequestValidationError, refused)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")

    return app
