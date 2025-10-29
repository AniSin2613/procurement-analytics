import time
from fastapi import FastAPI, Request

def add_request_logging(app: FastAPI):
    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        start = time.time()
        tenant_hint = request.query_params.get("tenant_id") or request.headers.get("x-tenant-id") or "-"
        debug_mark = request.headers.get("x-debug-log", "0")
        try:
            response = await call_next(request)
        except Exception as e:
            duration = (time.time() - start) * 1000
            print(f'[DEBUG] {request.method} {request.url.path} 500 {duration:.1f}ms tenant={tenant_hint} debug={debug_mark} error="{str(e)}"')
            raise
        duration = (time.time() - start) * 1000
        print(f'[DEBUG] {request.method} {request.url.path} {response.status_code} {duration:.1f}ms tenant={tenant_hint} debug={debug_mark}')
        return response
