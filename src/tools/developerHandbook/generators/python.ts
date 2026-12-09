import type { GeneratedFile, ScaffolderState } from '../types';

export function isFastApi(state: ScaffolderState): boolean {
    return state.framework === 'fastapi' || state.framework === 'pytorch-fastapi';
}

export function generatePythonFiles(state: ScaffolderState): GeneratedFile[] {
    if (!state.languages.includes('python')) return [];

    const files: GeneratedFile[] = [];
    const fastapi = isFastApi(state);
    const isMl = state.archetype === 'python-ml';
    const name = state.projectName;

    const deps = ['pydantic>=2.10.0'];
    if (fastapi) deps.push('fastapi>=0.115.0', 'uvicorn[standard]>=0.32.0');
    if (isMl || state.framework === 'huggingface') deps.push('torch>=2.5.0', 'numpy>=2.0.0');
    if (state.framework === 'huggingface') deps.push('transformers>=4.46.0');
    if (isMl && fastapi) deps.push('httpx>=0.28.0');
    if (state.database === 'sqlalchemy') deps.push('sqlalchemy>=2.0.36', 'aiosqlite>=0.20.0');

    const dev: string[] = [];
    if (state.linter === 'ruff') dev.push('ruff>=0.8.0');
    if (state.testFramework === 'pytest') {
        dev.push('pytest>=8.3.0');
        if (fastapi) dev.push('httpx>=0.28.0');
    }

    files.push({
        path: 'pyproject.toml',
        description: 'PEP 621 project metadata, dependencies and tool settings (uv)',
        badge: 'TOML',
        content: `[project]
name = "${name}"
version = "0.1.0"
description = "Python ${isMl ? 'machine learning project' : 'project'}"
readme = "README.md"
requires-python = ">=3.11"
dependencies = [
${deps.map(d => `    "${d}"`).join(',\n')}
]

[dependency-groups]
dev = [
${dev.map(d => `    "${d}"`).join(',\n')}
]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["src"]
${
    state.testFramework === 'pytest'
        ? `
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
`
        : ''
}`.trimEnd()
    });

    if (state.linter === 'ruff') {
        files.push({
            path: 'ruff.toml',
            description: 'Ruff linter and formatter rules',
            badge: 'TOML',
            content: `line-length = 100
indent-width = 4
target-version = "py311"

[lint]
select = ["E4", "E7", "E9", "F", "I", "B", "C4", "UP", "SIM"]
fixable = ["ALL"]`
        });
    }

    files.push({
        path: 'src/main.py',
        description: fastapi ? 'FastAPI application with health endpoint and uvicorn runner' : 'Python entrypoint',
        badge: 'Python',
        content: fastapi
            ? `import uvicorn
from fastapi import FastAPI

app = FastAPI(title="${name}")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "online", "service": "${name}"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
`
            : `def main() -> None:
    print("${name} initialized.")


if __name__ == "__main__":
    main()
`
    });

    if (state.database === 'sqlalchemy') {
        files.push({
            path: 'src/db.py',
            description: 'SQLAlchemy 2.0 async engine and session factory (SQLite)',
            badge: 'Python',
            content: `import os

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite+aiosqlite:///local.db")

engine = create_async_engine(DATABASE_URL)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass
`
        });
    }

    if (state.testFramework === 'pytest') {
        files.push({
            path: 'tests/test_main.py',
            description: 'Sample pytest test (replace with real tests)',
            badge: 'Python',
            content: fastapi
                ? `from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health() -> None:
    assert client.get("/health").json()["status"] == "online"
`
                : `from main import main


def test_main_runs() -> None:
    main()
`
        });
    }

    return files;
}
