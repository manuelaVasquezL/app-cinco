/**
 * Catálogo centralizado de permisos semánticos de la aplicación.
 * Mapeo 1:1 con auth_permission en el backend.
 */
export const PERMISOS = {
  // Módulo Empleados / Personal
  EMPLEADOS_VER_CEDULA: "empleados.ver_cedula",
  EMPLEADOS_VER_TODOS: "empleados.ver_todos_empleados",
  EMPLEADOS_VER_EQUIPO: "empleados.ver_equipo_empleados",
  EMPLEADOS_SOLICITAR_TRASLADO: "empleados.solicitar_traslado",
  EMPLEADOS_APROBAR_TRASLADO: "empleados.aprobar_traslado",
  EMPLEADOS_IMPORTAR_CONCILIACION: "empleados.importar_conciliacion",
  EMPLEADOS_VER_CERTIFICADO_ARL: "empleados.ver_certificado_arl",
  EMPLEADOS_EDITAR_CERTIFICADO_ARL: "empleados.editar_certificado_arl",
  EMPLEADOS_DESACTIVAR_EMPLEADO: "empleados.desactivar_empleado",
  EMPLEADOS_REACTIVAR_EMPLEADO: "empleados.reactivar_empleado",
  EMPLEADOS_RESTABLECER_CONTRASENA: "empleados.restablecer_contrasena",
  EMPLEADOS_ASIGNAR_PLACA: "empleados.asignar_placa",
} as const;

export type AppPermiso = typeof PERMISOS[keyof typeof PERMISOS];

