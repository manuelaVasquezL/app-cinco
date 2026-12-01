// src/modules/infraestructura/personal/components/personalTable.utils.tsx
import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import {
  Eye,
  SendHorizontal,
  Car,
  UserMinus,
  UserCheck,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { EmpleadoPerfilItem } from "@/types/empleado";
import { CsvColumn } from "@/utils/csv";

import { API_BASE_URL } from "@/lib/apiConfig";

export const resolveFotoUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/media/")) {
    const base = API_BASE_URL.replace(/\/+$/, "");
    return `${base}${url}`;
  }
  if (url.startsWith("photos/")) {
    return `https://www.cincosas.com/2mp21d4s/${url}`;
  }
  return url;
};

export const getInitials = (nombre: string) => {
  const parts = nombre.split(" ").filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0]?.[0] || "U").toUpperCase();
};

export interface AntiguedadInfo {
  texto: string;
  isBadgeSinFecha: boolean;
  meses: number;
}

export const getAntiguedadInfo = (
  fechaIngreso?: string | null,
  fechaEgreso?: string | null,
  estado?: string | null,
  diasEnEmpresa?: number | null,
  mesesEnEmpresa?: number | null
): AntiguedadInfo => {
  const est = (estado || "").toUpperCase();
  const fEgreso = (fechaEgreso || "").trim();

  // Regla legacy: si está inactivo y no tiene fecha de egreso válida
  if (
    est === "INACTIVO" &&
    (!fEgreso ||
      fEgreso.includes("1970-01-01") ||
      fEgreso.includes("0000-00-00") ||
      fEgreso.toLowerCase() === "null" ||
      fEgreso.toLowerCase() === "undefined")
  ) {
    return {
      texto: "Sin fecha egreso",
      isBadgeSinFecha: true,
      meses: 0,
    };
  }

  if (!fechaIngreso || fechaIngreso.includes("0000-00-00") || fechaIngreso.includes("1970-01-01")) {
    return {
      texto: "Sin fecha ingreso",
      isBadgeSinFecha: true,
      meses: 0,
    };
  }

  let meses = 0;
  if (mesesEnEmpresa !== undefined && mesesEnEmpresa !== null) {
    meses = mesesEnEmpresa;
  } else if (diasEnEmpresa !== undefined && diasEnEmpresa !== null) {
    meses = Math.floor(diasEnEmpresa / 30);
  } else {
    try {
      const inicio = new Date(fechaIngreso);
      const fin = est === "ACTIVO" || !fEgreso ? new Date() : new Date(fEgreso);
      const diffDays = Math.max(0, Math.floor((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)));
      meses = Math.floor(diffDays / 30);
    } catch {
      meses = 0;
    }
  }

  return {
    texto: `${meses} ${meses === 1 ? "mes" : "meses"}`,
    isBadgeSinFecha: false,
    meses,
  };
};

export const personalCsvColumns: CsvColumn<EmpleadoPerfilItem>[] = [
  { header: "ID", accessor: (row) => row.id },
  { header: "Tipo Documento", accessor: (row) => row.tipo_documento },
  { header: "Documento", accessor: (row) => row.numero_documento },
  { header: "Colaborador", accessor: (row) => row.nombre_completo },
  { header: "Área", accessor: (row) => row.area || "" },
  { header: "Carpeta", accessor: (row) => row.carpeta || "" },
  { header: "Cargo", accessor: (row) => row.cargo || "" },
  {
    header: "Sede / Ciudad",
    accessor: (row) => row.sede || row.ciudad_operacion || "",
  },
  { header: "Estado", accessor: (row) => row.estado },
  { header: "Etapa Inducción", accessor: (row) => row.etapa_induccion || "" },
  {
    header: "Período de Prueba",
    accessor: (row) => (row.en_periodo_prueba ? "SÍ" : "NO"),
  },
  { header: "Móvil", accessor: (row) => row.movil || "" },
  { header: "Placa", accessor: (row) => row.placa_vehiculo || "" },
  { header: "Actas Dotación", accessor: (row) => row.cnt_dotacion ?? 0 },
  {
    header: "Antigüedad",
    accessor: (row) =>
      getAntiguedadInfo(
        row.fecha_ingreso,
        row.fecha_egreso,
        row.estado,
        row.dias_en_empresa,
        row.meses_en_empresa
      ).texto,
  },
  { header: "Fecha Ingreso", accessor: (row) => row.fecha_ingreso || "" },
];

export const PERSONAL_TABLE_CONFIG = {
  defaultPageSize: 10,
  defaultPageIndex: 0,
  pageSizeOptions: [5, 10, 25, 50, 100],
  csvFileName: "personal_export.csv",
} as const;

interface ColumnProps {
  onSelectEmpleado: (
    id: number,
    initialTab?: "laboral" | "datos" | "sst" | "movilidad" | "cuentas" | "auditoria"
  ) => void;
  openAction: (
    emp: EmpleadoPerfilItem,
    action: "entrega" | "placa" | "desactivar" | "reactivar" | "dotacion"
  ) => void;
  puedeAsignarPlaca: boolean;
  puedeDesactivar: boolean;
  puedeReactivar: boolean;
}

export const getPersonalColumns = ({
  onSelectEmpleado,
  openAction,
  puedeAsignarPlaca,
  puedeDesactivar,
  puedeReactivar,
}: ColumnProps): ColumnDef<EmpleadoPerfilItem>[] => [
  {
    id: "acciones",
    header: "ACCIONES",
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onSelectEmpleado(emp.id)}
            title="Ver Ficha 360°"
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-brand-400"
          >
            <Eye className="h-4 w-4" />
          </button>

          {emp.etapa_induccion !== "ENTREGADO" &&
            emp.estado !== "INACTIVO" && (
              <button
                onClick={() => openAction(emp, "entrega")}
                title="Entrega de Personal (GH a Operaciones)"
                className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            )}

          {puedeAsignarPlaca && (
            <button
              onClick={() => openAction(emp, "placa")}
              title="Asignar Placa Vehicular"
              className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/15"
            >
              <Car className="h-4 w-4" />
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => openAction(emp, "dotacion")}
              title="Gestión de Dotación"
              className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
            {emp.cnt_dotacion !== undefined &&
              emp.cnt_dotacion !== null &&
              emp.cnt_dotacion > 0 && (
                <span
                  title={`${emp.cnt_dotacion} acta(s) física(s) de dotación registrada(s)`}
                  className="pointer-events-none absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-xs"
                >
                  {emp.cnt_dotacion}
                </span>
              )}
          </div>

          {puedeDesactivar && (emp.estado === "ACTIVO" || emp.estado === "EN_FORMACION") && (
            <button
              onClick={() => openAction(emp, "desactivar")}
              title="Desactivar / Retirar Colaborador"
              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
            >
              <UserMinus className="h-4 w-4" />
            </button>
          )}
          {puedeReactivar && emp.estado !== "ACTIVO" && emp.estado !== "EN_FORMACION" && (
            <button
              onClick={() => openAction(emp, "reactivar")}
              title="Reactivar Colaborador"
              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/15"
            >
              <UserCheck className="h-4 w-4" />
            </button>
          )}
        </div>
      );
    },
  },
  {
    id: "colaborador",
    header: "COLABORADOR",
    accessorFn: (row) => row.nombre_completo,
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const nombre = (row.original.nombre_completo || "").toLowerCase();
      const doc = (row.original.numero_documento || "").toLowerCase();
      const tipo = (row.original.tipo_documento || "").toLowerCase();
      return (
        nombre.includes(search) ||
        doc.includes(search) ||
        tipo.includes(search)
      );
    },
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 text-xs font-bold text-white shadow-xs overflow-hidden">
            {resolveFotoUrl(emp.foto_url || emp.foto_perfil_url) ? (
              <img
                src={resolveFotoUrl(emp.foto_url || emp.foto_perfil_url)}
                alt={emp.nombre_completo}
                className="h-full w-full rounded-xl object-cover"
              />
            ) : (
              getInitials(emp.nombre_completo)
            )}
          </div>
          <div>
            <button
              onClick={() => onSelectEmpleado(emp.id)}
              className="font-bold text-gray-900 hover:text-brand-600 hover:underline dark:text-white dark:hover:text-brand-400 text-left"
            >
              {emp.nombre_completo}
            </button>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                {emp.tipo_documento} {emp.numero_documento}
              </p>
              {emp.dias_para_periodo_prueba !== undefined &&
                emp.dias_para_periodo_prueba !== null &&
                emp.dias_para_periodo_prueba >= 0 && (
                  <span
                    title={`Tiempo Periodo Prueba - ${emp.dias_para_periodo_prueba} días restantes`}
                    className={`inline-flex items-center cursor-help ${
                      emp.dias_para_periodo_prueba > 30
                        ? "text-emerald-500 hover:text-emerald-600"
                        : emp.dias_para_periodo_prueba > 15
                        ? "text-amber-500 hover:text-amber-600"
                        : "text-rose-500 hover:text-rose-600 animate-pulse"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                  </span>
                )}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    id: "area_carpeta",
    header: "ÁREA / CARPETA",
    accessorKey: "area",
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const area = (row.original.area || "").toLowerCase();
      const carpeta = (row.original.carpeta || "").toLowerCase();
      return area.includes(search) || carpeta.includes(search);
    },
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div>
          <p className="font-semibold text-gray-800 dark:text-gray-200">
            {emp.area || "Sin área"}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {emp.carpeta || "Sin carpeta"}
          </p>
        </div>
      );
    },
  },
  {
    id: "cargo",
    header: "CARGO / CIUDAD",
    accessorKey: "cargo",
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const cargo = (row.original.cargo || "").toLowerCase();
      const ciudad = (
        row.original.sede ||
        row.original.ciudad_operacion ||
        ""
      ).toLowerCase();
      return cargo.includes(search) || ciudad.includes(search);
    },
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div>
          <p className="font-semibold text-gray-800 dark:text-gray-200">
            {emp.cargo || "Sin cargo"}
          </p>
          <p className="text-[11px] text-gray-400">
            {emp.sede || emp.ciudad_operacion || "Sin ciudad"}
          </p>
        </div>
      );
    },
  },
  {
    id: "estado",
    header: "ESTADO / INDUCCIÓN",
    accessorKey: "estado",
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const estado = (row.original.estado || "").toLowerCase();
      const prueba = row.original.en_periodo_prueba
        ? "período de prueba periodo prueba"
        : "";
      const induccion = (row.original.etapa_induccion || "").toLowerCase();
      return (
        estado.includes(search) ||
        prueba.includes(search) ||
        induccion.includes(search)
      );
    },
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div className="flex flex-col gap-1 items-start">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              emp.estado === "ACTIVO"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                : emp.estado === "EN_FORMACION"
                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
            }`}
          >
            {emp.estado}
          </span>
          {emp.en_periodo_prueba && (
            <span
              title={
                typeof emp.dias_para_periodo_prueba === "number" && emp.dias_para_periodo_prueba >= 0
                  ? `Tiempo Periodo Prueba - ${emp.dias_para_periodo_prueba} días restantes`
                  : "Período de Prueba"
              }
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                typeof emp.dias_para_periodo_prueba === "number"
                  ? emp.dias_para_periodo_prueba > 30
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : emp.dias_para_periodo_prueba > 15
                    ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-500/10 dark:text-amber-400"
                    : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/40 dark:bg-rose-500/10 dark:text-rose-400 animate-pulse"
                  : "border-orange-200 bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
              }`}
            >
              <Clock className="h-2.5 w-2.5 shrink-0" />
              <span>
                {typeof emp.dias_para_periodo_prueba === "number" && emp.dias_para_periodo_prueba >= 0
                  ? `Prueba: ${emp.dias_para_periodo_prueba}d`
                  : "Período de Prueba"}
              </span>
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "movil_placa",
    header: "MÓVIL / PLACA",
    accessorKey: "movil",
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const movil = (row.original.movil || "").toLowerCase();
      const placa = (row.original.placa_vehiculo || "").toLowerCase();
      return movil.includes(search) || placa.includes(search);
    },
    cell: ({ row }) => {
      const emp = row.original;
      return (
        <div className="space-y-0.5">
          <p className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
            {emp.movil || "Sin móvil"}
          </p>
          {emp.placa_vehiculo ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-600 dark:text-amber-400">
              <Car className="h-3 w-3" />
              {emp.placa_vehiculo}
            </span>
          ) : (
            <span className="text-[11px] text-gray-400">Sin vehículo</span>
          )}
        </div>
      );
    },
  },
  {
    id: "antiguedad",
    header: "ANTIGÜEDAD",
    accessorKey: "meses_en_empresa",
    filterFn: (row, _columnId, filterValue) => {
      const search = String(filterValue).toLowerCase();
      const emp = row.original;
      const info = getAntiguedadInfo(
        emp.fecha_ingreso,
        emp.fecha_egreso,
        emp.estado,
        emp.dias_en_empresa,
        emp.meses_en_empresa
      );
      const mesesStr = String(info.meses);
      const textoStr = info.texto.toLowerCase();
      const fecha = (emp.fecha_ingreso || "").toLowerCase();
      return (
        mesesStr.includes(search) ||
        textoStr.includes(search) ||
        fecha.includes(search)
      );
    },
    cell: ({ row }) => {
      const emp = row.original;
      const info = getAntiguedadInfo(
        emp.fecha_ingreso,
        emp.fecha_egreso,
        emp.estado,
        emp.dias_en_empresa,
        emp.meses_en_empresa
      );
      return (
        <div>
          {info.isBadgeSinFecha ? (
            <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
              {info.texto}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
              {info.texto}
            </span>
          )}
          <p className="mt-0.5 text-[11px] text-gray-400">
            {emp.estado === "INACTIVO" && emp.fecha_egreso
              ? `Egreso: ${emp.fecha_egreso}`
              : `Desde: ${emp.fecha_ingreso || "N/A"}`}
          </p>
        </div>
      );
    },
  },
];
