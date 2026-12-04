"""
Servicio de `/media` con DEFAULT-DENY (hardening).

Reemplaza `django.views.static.serve` público. Por defecto NO se sirve nada.
Solo se permiten explícitamente los prefijos PÚBLICOS (logos, avatares, fotos de perfil, placeholders).
Todo lo sensible (documentos de empleado: cédula, ARL, certificados SST, licencias, comprobantes)
NO se sirve por `/media`; debe ir por endpoints protegidos con permiso + auditoría
(p. ej. `documento-cedula`, `documento-arl`, `documento-adjunto`, `documento-sst`...).

NOTA PRODUCCIÓN: aún mejor no exponer `/media` en Django; servir lo público por nginx
y lo sensible por endpoint con `X-Accel-Redirect` (Django autoriza, nginx sirve el archivo).
"""
from django.http import Http404
from django.views.static import serve as django_static_serve

# Prefijos PÚBLICOS permitidos (todo lo demás se bloquea por defecto).
PUBLIC_MEDIA_PREFIXES = (
    'public/',
    'logos/',
    'logo/',
    'avatares/',
    'avatar/',
    'fotos_perfil/',
    'photos/',          # fotos de perfil (foto_url / subir-foto) + placeholder `photos/Default.png`
    'infraestructura/fotos/',
    'infraestructura/fotos_empleados/',  # fotos de perfil subidas por subir-foto (`<img>` sin token)
    'Default.png',
)

# Carpetas sensibles de empleado (recordatorio; con default-deny no se sirven igual).
SENSITIVE_MEDIA_PREFIXES = (
    'infraestructura/arl/',
    'infraestructura/alturas/',
    'infraestructura/examenes_medicos/',
    'infraestructura/dotacion/',
    'infraestructura/licencias/',
    'infraestructura/otros/',
    'documentos_empleados/',
    'infraestructura/cedula/',
)


def _norm(path: str) -> str:
    return (path or '').lstrip('/').replace('\\', '/')


def serve_media(request, path, document_root=None):
    """
    `/media/<path>`: DEFAULT-DENY.
    - Si la ruta no está bajo un prefijo público explícito -> 404.
    - Los prefijos públicos se sirven con `django.views.static.serve`.
    - Protección anti path-traversal delegada a `django_static_serve`.
    """
    rel = _norm(path)

    # Bloqueo explícito de carpetas sensibles (defensa en profundidad; ya sería 404 por default-deny).
    for sens in SENSITIVE_MEDIA_PREFIXES:
        if rel.startswith(sens):
            raise Http404()

    # Por defecto NO se sirve: solo prefijos públicos.
    if not any(rel == p or rel.startswith(p) for p in PUBLIC_MEDIA_PREFIXES):
        raise Http404()

    return django_static_serve(request, path, document_root=document_root)
