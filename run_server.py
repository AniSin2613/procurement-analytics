import os
import uvicorn

if __name__ == "__main__":
    # Ensure we run from repo root so 'backend.main' is importable
    repo_root = os.path.dirname(os.path.abspath(__file__))
    os.chdir(repo_root)

    # Run with autoreload, watching backend dir
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=[os.path.join(repo_root, "backend")],
        log_level="info",
    )
