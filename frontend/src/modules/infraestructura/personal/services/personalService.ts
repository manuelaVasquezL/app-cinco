// src/modules/infraestructura/personal/services/personalService.ts
import api from "@/lib/api";
import {
  EmpleadoPerfilItem,
  EmpleadoPerfilCompleto,
  EntregaGHPayload,
  AsignarPlacaPayload,
  DesactivarEmpleadoPayload,
  ReactivarEmpleadoPayload,
  GestionarCuentaBancariaPayload,
  EmpleadoCuentaBancaria,
  SolicitarTrasladoPayload,
  SolicitarTrasladoResponse,
  AreasCarpetasResponse,
  EmpleadoAuditoriaLog,
  EmpleadoDocumentoAdjunto,
  EmpleadoDotacionComprobante,
  HistorialDotacionIntegralResponse,
  PersonalFilterParams,
  PersonalEstadisticas,
  EmpleadoPersonaACargo,
  GestionarPersonaACargoPayload,
  EmpleadoSSFFItem,
  EmpleadoSIIGOItem,
  ImportReporteResult,
  InformeCapacidadResponse,
  InformeInfraestructuraResponse,
} from "@/types/empleado";

export interface CuadrillaInfoResponse {
  existe_tecnico: boolean;
  tecnico: {
    id: number;
    nombre_completo: string;
    cargo: string;
    supervisor_id: number | null;
    supervisor_nombre: string | null;
    area: string;
    carpeta: string;
    medio_transporte: string | null;
  } | null;
}

export interface RestablecerContrasenaResponse {
  success: boolean;
  username: string;
  temp_password: string;
  mensaje: string;
}


export interface SupervisorOption {
  id: number;
  nombre: string;
  nombre_completo?: string;
  documento?: string;
  cargo?: string;
  area?: string;
  movil?: string;
}

/**
 * Extrae el mensaje real de un error de descarga/visualización de documentos.
 * El interceptor global puede rechazar un objeto clasificado sin `response`,
 * por lo que también se usa `message` como respaldo.
 */
export const getDocumentoErrorMessage = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  if (data && typeof data === "object") {
    if (typeof data.error === "string" && data.error) return data.error;
    if (typeof data.detail === "string" && data.detail) return data.detail;
  }
  if (
    typeof error?.message === "string" &&
    error.message &&
    !error.message.startsWith("Request failed with status code")
  ) {
    return error.message;
  }
  return fallback;
};

export const personalService = {
  /**
   * Obtiene la lista de perfiles de empleados con filtros y búsqueda.
   */
  async getEmpleados(params?: PersonalFilterParams): Promise<EmpleadoPerfilItem[]> {
    const cleanParams: Record<string, string> = {};
    if (params) {
      if (params.search) cleanParams.search = params.search;
      if (params.estado) cleanParams.estado = params.estado;
      if (params.ciudad) cleanParams.ciudad_operacion = params.ciudad;
      if (params.cargo) cleanParams.cargo = params.cargo;
      if (params.supervisor_id) cleanParams.supervisor_directo = String(params.supervisor_id);
      if (params.etapa_induccion) cleanParams.etapa_induccion = params.etapa_induccion;
      if (params.movil) cleanParams.movil = params.movil;
      if (params.ordering) cleanParams.ordering = params.ordering;
      if (params.periodo_prueba) cleanParams.periodo_prueba = "true";
    }
    const response = await api.get<EmpleadoPerfilItem[]>("/empleados/perfiles/", {
      params: cleanParams,
    });
    return response.data;
  },


  /**
   * Obtiene estadísticas y métricas globales de personal (totales, activos, período de prueba).
   */
  async getEstadisticas(): Promise<PersonalEstadisticas> {
    const response = await api.get<PersonalEstadisticas>("/empleados/perfiles/estadisticas/");
    return response.data;
  },

  /**
   * Obtiene la ficha 360° completa de un empleado con todos sus satélites.
   */
  async getEmpleadoDetail(id: number): Promise<EmpleadoPerfilCompleto> {
    const response = await api.get<EmpleadoPerfilCompleto>(`/empleados/perfiles/${id}/`);
    return response.data;
  },

  /**
   * Crea un nuevo empleado iniciando su ciclo de vida en EN_FORMACION.
   */
  async createEmpleado(data: Partial<EmpleadoPerfilCompleto>): Promise<EmpleadoPerfilCompleto> {
    const response = await api.post<EmpleadoPerfilCompleto>("/empleados/perfiles/", data);
    return response.data;
  },

  /**
   * Actualización completa (PUT) de la ficha 360°.
   */
  async updateEmpleado(id: number, data: Partial<EmpleadoPerfilCompleto>): Promise<EmpleadoPerfilCompleto> {
    const response = await api.put<EmpleadoPerfilCompleto>(`/empleados/perfiles/${id}/`, data);
    return response.data;
  },

  /**
   * Actualización parcial (PATCH) de la ficha 360°.
   */
  async patchEmpleado(id: number, data: Partial<EmpleadoPerfilCompleto>): Promise<EmpleadoPerfilCompleto> {
    const response = await api.patch<EmpleadoPerfilCompleto>(`/empleados/perfiles/${id}/`, data);
    return response.data;
  },

  /**
   * Transfiere el empleado de Gestión Humana a Operaciones.
   */
  async entregarGH(id: number, payload: EntregaGHPayload): Promise<EmpleadoPerfilCompleto> {
    const response = await api.post<EmpleadoPerfilCompleto>(
      `/empleados/perfiles/${id}/entregar-gh/`,
      payload
    );
    return response.data;
  },

  /**
   * Asigna placa vehicular con validación atómica de exclusividad.
   */
  async asignarPlaca(id: number, payload: AsignarPlacaPayload): Promise<any> {
    const response = await api.post(
      `/empleados/perfiles/${id}/asignar-placa/`,
      payload
    );
    return response.data;
  },

  /**
   * Desactiva un empleado con registro dual de retiro y liberación de recursos.
   */
  async desactivarEmpleado(id: number, payload: DesactivarEmpleadoPayload): Promise<EmpleadoPerfilCompleto> {
    const response = await api.post<EmpleadoPerfilCompleto>(
      `/empleados/perfiles/${id}/desactivar/`,
      payload
    );
    return response.data;
  },

  /**
   * Reactiva un empleado marcándolo como ACTIVO.
   */
  async reactivarEmpleado(id: number, payload?: ReactivarEmpleadoPayload): Promise<EmpleadoPerfilCompleto> {
    const response = await api.post<EmpleadoPerfilCompleto>(
      `/empleados/perfiles/${id}/reactivar/`,
      payload || {}
    );
    return response.data;
  },

  /**
   * Emite una solicitud formal de cambio de área y carpeta operativa
   * dirigida a Gestión Humana y Programación con sello de auditoría.
   */
  async solicitarTraslado(
    id: number,
    payload: SolicitarTrasladoPayload
  ): Promise<SolicitarTrasladoResponse> {
    const response = await api.post<SolicitarTrasladoResponse>(
      `/empleados/perfiles/${id}/solicitar-traslado/`,
      payload
    );
    return response.data;
  },

  /**
   * Obtiene el catálogo unificado de áreas y carpetas operativas agrupadas (DISTINCT).
   */
  async getAreasCarpetas(): Promise<AreasCarpetasResponse> {
    const response = await api.get<AreasCarpetasResponse>(
      "/empleados/perfiles/areas-carpetas/"
    );
    return response.data;
  },

  /**
   * Genera una clave temporal para el colaborador y registra auditoría (Regla Legacy: restaurarcontra).
   */
  async restablecerContrasena(id: number): Promise<RestablecerContrasenaResponse> {
    const response = await api.post<RestablecerContrasenaResponse>(
      `/empleados/perfiles/${id}/restablecer-contrasena/`
    );
    return response.data;
  },


  /**
   * Registra o actualiza una cuenta bancaria (normalizada a 12 dígitos).
   */
  /**
   * Sube un documento adjunto del colaborador (ej. CEDULA_FRONTAL, CEDULA_POSTERIOR).
   */
  async subirDocumento(
    id: number,
    tipoDocumento: string,
    file: File
  ): Promise<EmpleadoDocumentoAdjunto> {
    const formData = new FormData();
    formData.append("tipo_documento", tipoDocumento);
    formData.append("archivo", file);
    const response = await api.post<EmpleadoDocumentoAdjunto>(
      `/empleados/perfiles/${id}/subir-documento/`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  /**
   * Elimina un documento adjunto del colaborador.
   */
  async eliminarDocumento(id: number, tipoDocumento: string): Promise<{ success: boolean; msg: string }> {
    const response = await api.delete<{ success: boolean; msg: string }>(
      `/empleados/perfiles/${id}/documentos/${tipoDocumento}/`
    );
    return response.data;
  },

  /**
   * Obtiene la visualización segura del documento de identidad (Habeas Data).
   * Retorna una URL Blob segura para abrir en visor o pestaña nueva.
   */
  async verDocumentoCedula(id: number, lado: 'frontal' | 'posterior' = 'frontal'): Promise<string> {
    const response = await api.get(`/empleados/perfiles/${id}/documento-cedula/`, {
      params: { lado },
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /**
   * Visualización protegida del certificado de ARL. Retorna una URL Blob segura.
   */
  async verDocumentoArl(id: number): Promise<string> {
    const response = await api.get(`/empleados/perfiles/${id}/documento-arl/`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /** Certificado SST protegido (alturas/coordinador/tecnico). URL Blob segura. */
  async verDocumentoSst(id: number, tipo: string): Promise<string> {
    const response = await api.get(`/empleados/perfiles/${id}/documento-sst/${tipo}/`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /** Comprobante de dotación protegido. URL Blob segura. */
  async verDocumentoDotacion(id: number, comprobanteId: number): Promise<string> {
    const response = await api.get(`/empleados/perfiles/${id}/documento-dotacion/${comprobanteId}/`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /** Documento adjunto protegido. URL Blob segura. */
  async verDocumentoAdjunto(id: number, docId: number): Promise<string> {
    const response = await api.get(`/empleados/perfiles/${id}/documento-adjunto/${docId}/`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /**
   * Registra o actualiza un contacto de emergencia (Red de Apoyo).
   */
  async gestionarContactoEmergencia(
    id: number,
    payload: any
  ): Promise<any> {
    const response = await api.post(
      `/empleados/perfiles/${id}/contactos-emergencia/`,
      payload
    );
    return response.data;
  },

  /**
   * Elimina un contacto de emergencia de la red de apoyo.
   */
  async eliminarContactoEmergencia(
    id: number,
    contactoId: number
  ): Promise<{ success: boolean; msg: string }> {
    const response = await api.delete<{ success: boolean; msg: string }>(
      `/empleados/perfiles/${id}/contactos-emergencia/${contactoId}/`
    );
    return response.data;
  },

  async gestionarCuentaBancaria(
    id: number,
    payload: GestionarCuentaBancariaPayload
  ): Promise<EmpleadoCuentaBancaria> {
    const response = await api.post<EmpleadoCuentaBancaria>(
      `/empleados/perfiles/${id}/cuentas-bancarias/`,
      payload
    );
    return response.data;
  },

  /**
   * Obtiene las cuentas bancarias registradas de un empleado.
   */
  async getCuentasBancarias(id: number): Promise<EmpleadoCuentaBancaria[]> {
    const response = await api.get<EmpleadoCuentaBancaria[]>(
      `/empleados/perfiles/${id}/cuentas-bancarias/`
    );
    return response.data;
  },

  /**
   * Obtiene la bitácora cronológica de auditoría de un empleado.
   */
  async getAuditoriaLog(id: number): Promise<EmpleadoAuditoriaLog[]> {
    const response = await api.get<EmpleadoAuditoriaLog[]>(
      `/empleados/perfiles/${id}/auditoria/`
    );
    return response.data;
  },

  /**
   * Lista supervisores / líderes operativos elegibles para asignación.
   */
  async getSupervisores(area?: string): Promise<SupervisorOption[]> {
    const params = area ? { area } : {};
    const response = await api.get<SupervisorOption[]>("/empleados/perfiles/supervisores/", { params });
    return response.data;
  },
  /**
   * Obtiene información de la cuadrilla (técnico asignado, supervisor, etc.)
   */
  async getCuadrillaInfo(params: string | { movil?: string; cargo?: string }): Promise<CuadrillaInfoResponse> {
    const query = typeof params === "string" ? { movil: params } : params;
    const response = await api.get<CuadrillaInfoResponse>("/empleados/perfiles/cuadrilla-info/", { params: query });
    return response.data;
  },

  /**
   * Registra o actualiza una persona a cargo (beneficiario).
   */
  async gestionarPersonaACargo(
    id: number,
    payload: GestionarPersonaACargoPayload
  ): Promise<EmpleadoPersonaACargo> {
    const response = await api.post<EmpleadoPersonaACargo>(
      `/empleados/perfiles/${id}/personas-a-cargo/`,
      payload
    );
    return response.data;
  },

  /**
   * Elimina una persona a cargo.
   */
  async eliminarPersonaACargo(
    empleadoId: number,
    personaId: number
  ): Promise<{ success: boolean; msg: string }> {
    const response = await api.delete<{ success: boolean; msg: string }>(
      `/empleados/perfiles/${empleadoId}/personas-a-cargo/${personaId}/`
    );
    return response.data;
  },

  /**
   * Consulta la móvil previa de un empleado inactivo para reactivación.
   */
  async getMovilPrevia(id: number): Promise<{ movil_previa: string | null; mensaje?: string }> {
    const response = await api.get<{ movil_previa: string | null; mensaje?: string }>(
      `/empleados/perfiles/${id}/movil-previa/`
    );
    return response.data;
  },

  /**
   * Sube la foto de perfil del empleado.
   */
  async subirFotoPerfil(
    id: number,
    file: File
  ): Promise<{ success: boolean; foto_url: string; message: string }> {
    const formData = new FormData();
    formData.append("foto", file);
    const response = await api.post<{ success: boolean; foto_url: string; message: string }>(
      `/empleados/perfiles/${id}/subir-foto/`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data;
  },

  /**
   * Sube un comprobante o acta física de entrega de dotación (Regla Legacy: guardar_dotacion / name-file_entrega_dotacion).
   */
  async subirComprobanteDotacion(
    id: number,
    file: File,
    fechaEntrega: string,
    observaciones?: string
  ): Promise<EmpleadoDotacionComprobante> {
    const formData = new FormData();
    formData.append("archivo", file);
    formData.append("fecha_entrega", fechaEntrega);
    if (observaciones) {
      formData.append("observaciones", observaciones);
    }
    const response = await api.post<EmpleadoDotacionComprobante>(
      `/empleados/perfiles/${id}/comprobantes-dotacion/`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data;
  },

  /**
   * Obtiene el listado de comprobantes de dotación del colaborador.
   */
  async getComprobantesDotacion(id: number): Promise<EmpleadoDotacionComprobante[]> {
    const response = await api.get<EmpleadoDotacionComprobante[]>(
      `/empleados/perfiles/${id}/comprobantes-dotacion/`
    );
    return response.data;
  },

  /**
   * Elimina un comprobante físico de dotación.
   */
  async eliminarComprobanteDotacion(
    empleadoId: number,
    comprobanteId: number
  ): Promise<{ detail: string }> {
    const response = await api.delete<{ detail: string }>(
      `/empleados/perfiles/${empleadoId}/comprobantes-dotacion/${comprobanteId}/`
    );
    return response.data;
  },

  /**
   * Obtiene el historial integral de dotación y logística (Punto 2.11):
   * Actas físicas firmadas (App Cinco + Legacy SST) y despachos de bodega/EPP (Logística).
   */
  async getDotacionIntegral(
    empleadoId: number
  ): Promise<HistorialDotacionIntegralResponse> {
    const response = await api.get<HistorialDotacionIntegralResponse>(
      `/empleados/perfiles/${empleadoId}/dotacion-integral/`
    );
    return response.data;
  },

  /**
   * Obtiene la lista de colaboradores en base SSFF (SuccessFactors).
   */
  async getPersonalSSFF(params?: { search?: string; estado?: string; all?: boolean }): Promise<EmpleadoSSFFItem[]> {
    const cleanParams: Record<string, any> = { all: true, ...params };
    const response = await api.get<any>("/empleados/conciliacion/ssff/", { params: cleanParams });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
  },

  /**
   * Importa archivo CSV de SuccessFactors (SSFF).
   */
  async importarSSFF(file: File): Promise<ImportReporteResult> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post<ImportReporteResult>("/empleados/conciliacion/ssff/importar/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  /**
   * Obtiene la lista de colaboradores en base SIIGO.
   */
  async getPersonalSIIGO(params?: { search?: string; estado?: string; all?: boolean }): Promise<EmpleadoSIIGOItem[]> {
    const cleanParams: Record<string, any> = { all: true, ...params };
    const response = await api.get<any>("/empleados/conciliacion/siigo/", { params: cleanParams });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
  },

  /**
   * Importa archivo CSV de SIIGO.
   */
  async importarSIIGO(file: File): Promise<ImportReporteResult> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post<ImportReporteResult>("/empleados/conciliacion/siigo/importar/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  /**
   * Dispara el envío de alertas por correo institucional para colaboradores en período de prueba crítico (<= 15 días).
   */
  async enviarAlertasPeriodoPrueba(empleadosIds?: number[], forzar?: boolean): Promise<{
    success: boolean;
    total_notificados: number;
    notificacion_id?: number | null;
    idempotente?: boolean;
    msg: string;
  }> {
    const response = await api.post('/empleados/perfiles/enviar-alertas-periodo-prueba/', {
      empleados_ids: empleadosIds,
      forzar,
    });
    return response.data;
  },

  /**
   * Dispara el envío de alertas por correo institucional para aprendices SENA con etapa por culminar (<= 15 días).
   */
  async enviarAlertasPracticas(aprendicesIds?: number[], forzar?: boolean): Promise<{
    success: boolean;
    total_notificados: number;
    notificacion_id?: number | null;
    idempotente?: boolean;
    msg: string;
  }> {
    const response = await api.post('/empleados/perfiles/enviar-alertas-practicas/', {
      aprendices_ids: aprendicesIds,
      forzar,
    });
    return response.data;
  },

  /**
   * Obtiene el informe integral de infraestructura y capacidad (Legacy infraestructura_cinco_informe.php).
   * Incluye capacidad por área/carpeta/empleados, período de prueba, alerta contratos y rotación.
   */
  async getInformeCapacidad(anio?: number): Promise<InformeInfraestructuraResponse> {
    const params: Record<string, number> = {};
    if (anio) params.anio = anio;
    const response = await api.get<InformeInfraestructuraResponse>("/empleados/perfiles/informe-capacidad/", { params });
    return response.data;
  },
};
