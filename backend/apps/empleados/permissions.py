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
    - Jefes activos (ABAC por cargo sobre el SOLICITANTE, sin grupo artificial),
      replicando legacy `permiso_jefe()`.
    """
    codigo = EmpleadosPermisos.VER_CERTIFICADO_ARL
    message = "No tienes autorización para consultar certificados de ARL."

    @classmethod
    def tiene_acceso(cls, user, perfil_objetivo=None) -> bool:
        # 1. Superusuario o permiso explícito 'empleados.ver_certificado_arl'.
        if super().tiene_acceso(user):
            return True

        # 2. ABAC legacy `permiso_jefe()`:
        #    se evalúa al SOLICITANTE (user.empleado_perfil), NUNCA al perfil objetivo.
        perfil_solicitante = getattr(user, 'empleado_perfil', None)
        if not perfil_solicitante:
            return False

        # El legacy exige que el SOLICITANTE esté activo.
        if getattr(perfil_solicitante, 'estado', None) != 'ACTIVO':
            return False

        laboral = getattr(perfil_solicitante, 'laboral', None)
        if not laboral:
            return False

        cargo = (getattr(laboral, 'cargo', None) or '').upper()
        area = (getattr(laboral, 'area', None) or '').upper()
        carpeta = (getattr(laboral, 'carpeta', None) or '').upper()

        # No se quema ninguna cédula en código. Para dar acceso a una persona concreta
        # sin cargo Jefe, otorgar 'empleados.ver_certificado_arl' en BD (user_permissions/grupo)
        # o usar is_superuser. `estado == 'ACTIVO'` ya revoca el acceso si la persona sale.
        es_jefe = (
            'JEFE' in cargo
            or 'DIRECTOR' in cargo
            or 'GEREN' in cargo  # GERENTE / GERENCIA
            or ('DEPARTAMENTO TI' in area and 'PROGRAMACION' in carpeta)
        )
        return bool(es_jefe)

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        # La regla por cargo se resuelve en has_object_permission contra el solicitante.
        return True

    def has_object_permission(self, request, view, obj) -> bool:
        perfil = getattr(obj, 'empleado', obj)
        return self.tiene_acceso(request.user, perfil)


class PuedeEditarCertificadoArl(_PermisoSemantico):
    """Carga, reemplazo y eliminación del certificado de ARL."""
    codigo = EmpleadosPermisos.EDITAR_CERTIFICADO_ARL
    message = "No tienes autorización para modificar certificados de ARL."


class PuedeVerDocumentosSst(_PermisoSemantico):
    """
    Visualización segura de documentos (documento seguro genérico):
    certificados SST (alturas/coordinador/técnico), licencias, comprobantes de dotación
    y documentos adjuntos no sensibles. `is_superuser` bypass.
    Nota: los documentos de identidad (cédula) usan `PuedeVerDocumentoIdentidad` y ARL usa `PuedeVerCertificadoArl`.
    """
    codigo = EmpleadosPermisos.VER_DOCUMENTOS_SST
    message = "No tienes autorización para consultar este documento."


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

