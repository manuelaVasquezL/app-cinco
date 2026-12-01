"""
Permisos personalizados de Django REST Framework para el módulo de empleados.
Cumplimiento estricto de Habeas Data y control de acciones sensibles.
"""
from rest_framework.permissions import BasePermission
from apps.empleados.constants import EmpleadosPermisos


class PuedeVerDocumentoIdentidad(BasePermission):
    """
    Permiso para visualizar y descargar documentos de identidad (cédula digital frontal/reverso).
    Permite acceso únicamente a:
    1. Superusuarios.
    2. Usuarios con el permiso 'empleados.ver_cedula' (Gestión Humana, SST o asignación individual).
    3. El propio colaborador consultando su propio documento (auto-consulta).
    """
    message = "No tienes autorización para consultar documentos de identidad sensibles (Habeas Data)."

    @classmethod
    def tiene_acceso(cls, user, perfil_objetivo=None) -> bool:
        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        if user.has_perm(EmpleadosPermisos.VER_CEDULA):
            return True

        # Auto-consulta del propio colaborador
        if perfil_objetivo:
            if getattr(perfil_objetivo, 'user_id', None) == user.id:
                return True
            if getattr(perfil_objetivo, 'numero_documento', None) == user.username:
                return True

        return False

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False

        if request.user.is_superuser or request.user.has_perm(EmpleadosPermisos.VER_CEDULA):
            return True

        # Para acciones detail, se evalúa en has_object_permission contra el perfil objetivo
        return True

    def has_object_permission(self, request, view, obj) -> bool:
        perfil = getattr(obj, 'empleado', obj)
        return self.tiene_acceso(request.user, perfil)


class PuedeAprobarTraslado(BasePermission):
    """
    Permiso exclusivo para aprobar o rechazar solicitudes de traslado (Gestión Humana).
    """
    message = "No tienes autorización para aprobar o rechazar traslados de personal."

    def has_permission(self, request, view) -> bool:
        user = getattr(request, 'user', None)
        return bool(user and (user.is_superuser or user.has_perm(EmpleadosPermisos.APROBAR_TRASLADO)))


class PuedeImportarConciliacion(BasePermission):
    """
    Permiso para cargar e importar archivos de conciliación SIIGO / SSFF.
    """
    message = "No tienes autorización para importar archivos de conciliación de nómina."

    def has_permission(self, request, view) -> bool:
        user = getattr(request, 'user', None)
        return bool(user and (user.is_superuser or user.has_perm(EmpleadosPermisos.IMPORTAR_CONCILIACION)))


class _PermisoSemantico(BasePermission):
    """Base común para los permisos semánticos del módulo de Infraestructura."""
    codigo = None
    message = "No tienes autorización para realizar esta acción."

    @classmethod
    def tiene_acceso(cls, user) -> bool:
        if not user or not getattr(user, 'is_authenticated', False):
            return False
        return bool(getattr(user, 'is_superuser', False) or user.has_perm(cls.codigo))

    def has_permission(self, request, view) -> bool:
        return self.tiene_acceso(getattr(request, 'user', None))


class PuedeVerCertificadoArl(_PermisoSemantico):
    """
    Visualización de certificados ARL:
    - Superusuarios.
    - Usuarios con 'empleados.ver_certificado_arl'.
    - Jefes activos (ABAC por cargo, sin grupo artificial).
    """
    codigo = EmpleadosPermisos.VER_CERTIFICADO_ARL
    message = "No tienes autorización para consultar certificados de ARL."

    @classmethod
    def tiene_acceso(cls, user, perfil_objetivo=None) -> bool:
        if super().tiene_acceso(user):
            return True

        if not perfil_objetivo:
            return False

        # ABAC legacy: solo cargo Jefe, con información laboral y colaborador activo.
        if getattr(perfil_objetivo, 'estado', None) != 'ACTIVO':
            return False
        laboral = getattr(perfil_objetivo, 'laboral', None)
        cargo = (getattr(laboral, 'cargo', None) or '').upper()
        return 'JEFE' in cargo

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        # La regla por cargo se resuelve en has_object_permission contra el perfil objetivo.
        return True

    def has_object_permission(self, request, view, obj) -> bool:
        perfil = getattr(obj, 'empleado', obj)
        return self.tiene_acceso(request.user, perfil)


class PuedeEditarCertificadoArl(_PermisoSemantico):
    """Carga, reemplazo y eliminación del certificado de ARL."""
    codigo = EmpleadosPermisos.EDITAR_CERTIFICADO_ARL
    message = "No tienes autorización para modificar certificados de ARL."


class PuedeDesactivarEmpleado(_PermisoSemantico):
    """Retiro/desactivación formal de colaboradores."""
    codigo = EmpleadosPermisos.DESACTIVAR_EMPLEADO
    message = "No tienes autorización para retirar colaboradores."


class PuedeReactivarEmpleado(_PermisoSemantico):
    """Reactivación de colaboradores inactivos."""
    codigo = EmpleadosPermisos.REACTIVAR_EMPLEADO
    message = "No tienes autorización para reactivar colaboradores."


class PuedeRestablecerContrasena(_PermisoSemantico):
    """Restablecimiento de contraseñas de acceso (TI/Programación o superusuario)."""
    codigo = EmpleadosPermisos.RESTABLECER_CONTRASENA
    message = "No tienes autorización para restablecer contraseñas de acceso."


class PuedeAsignarPlaca(_PermisoSemantico):
    """Bloque completo de movilidad: placa, medio de transporte y conducción."""
    codigo = EmpleadosPermisos.ASIGNAR_PLACA
    message = "No tienes autorización para asignar placa, medio de transporte o conducción."

