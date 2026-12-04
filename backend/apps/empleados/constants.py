"""
Constantes semánticas de permisos y roles para el módulo de Empleados / Personal.
Centraliza los identificadores utilizados con `request.user.has_perm(...)` y evita strings mágicos.
"""


class EmpleadosPermisos:
    VER_CEDULA = "empleados.ver_cedula"
    VER_TODOS = "empleados.ver_todos_empleados"
    VER_EQUIPO = "empleados.ver_equipo_empleados"
    SOLICITAR_TRASLADO = "empleados.solicitar_traslado"
    IMPORTAR_CONCILIACION = "empleados.importar_conciliacion"
    VER_CERTIFICADO_ARL = "empleados.ver_certificado_arl"
    EDITAR_CERTIFICADO_ARL = "empleados.editar_certificado_arl"
    VER_DOCUMENTOS_SST = "empleados.ver_documentos_sst"
    DESACTIVAR_EMPLEADO = "empleados.desactivar_empleado"
    REACTIVAR_EMPLEADO = "empleados.reactivar_empleado"
    RESTABLECER_CONTRASENA = "empleados.restablecer_contrasena"
    ASIGNAR_PLACA = "empleados.asignar_placa"


class GruposCorporativos:
    GESTION_HUMANA = "Gestión Humana"
    SST = "SST"
    LIDERES_OPERACION = "Líderes de Operación"
    PROGRAMACION_TI = "Programación / TI"
    TRANSPORTE = "Transporte"

