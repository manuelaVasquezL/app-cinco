from typing import TYPE_CHECKING, List, Dict, Any, Optional
from django.db import models
from django.contrib.auth import get_user_model

if TYPE_CHECKING:
    from apps.empleados.models.laboral_model import EmpleadoLaboral
    from apps.empleados.models.contacto_model import EmpleadoContacto
    from apps.empleados.models.movilidad_model import EmpleadoMovilidad
    from apps.empleados.models.seguridad_social_model import EmpleadoSeguridadSocial
    from apps.empleados.models.sst_model import EmpleadoCertificacionesSST
    from apps.empleados.models.dotacion_model import EmpleadoDotacionActivos

User = get_user_model()


class EmpleadoPerfil(models.Model):
    """
    Entidad principal de identidad y perfil del colaborador.
    Cada empleado tiene obligatoriamente un usuario vinculado en auth_user.
    """
    if TYPE_CHECKING:
        user: Any
        laboral: EmpleadoLaboral
        contacto: EmpleadoContacto
        movilidad: EmpleadoMovilidad
        seguridad_social: EmpleadoSeguridadSocial
        sst: EmpleadoCertificacionesSST
        dotacion: EmpleadoDotacionActivos
        auxiliares_desvinculados: List[Dict[str, Any]]

    ESTADO_CHOICES = [
        ('ACTIVO', 'Activo'),
        ('INACTIVO', 'Inactivo'),
        ('SUSPENDIDO', 'Suspendido'),
        ('RETIRADO', 'Retirado'),
    ]

    TIPO_DOC_CHOICES = [
        ('CC', 'Cédula de Ciudadanía'),
        ('CE', 'Cédula de Extranjería'),
        ('PASAPORTE', 'Pasaporte'),
        ('PPT', 'Permiso por Protección Temporal'),
        ('PEP', 'Permiso Especial de Permanencia'),
    ]

    GENERO_CHOICES = [
        ('MASCULINO', 'Masculino'),
        ('FEMENINO', 'Femenino'),
        ('OTRO', 'Otro'),
    ]

    ESTADO_CIVIL_CHOICES = [
        ('SOLTERO', 'Soltero(a)'),
        ('CASADO', 'Casado(a)'),
        ('UNION_LIBRE', 'Unión Libre'),
        ('DIVORCIADO', 'Divorciado(a)'),
        ('VIUDO', 'Viudo(a)'),
    ]

    id = models.BigAutoField(primary_key=True)
    user = models.OneToOneField(
        User,
        on_delete=models.PROTECT,
        related_name='empleado_perfil',
        help_text="Cuenta de acceso del colaborador en el aplicativo"
    )
    tipo_documento = models.CharField(max_length=10, choices=TIPO_DOC_CHOICES, default='CC')
    numero_documento = models.CharField(max_length=50, unique=True, db_index=True)
    fecha_expedicion_documento = models.DateField(blank=True, null=True)
    pasaporte = models.CharField(max_length=50, blank=True, null=True, help_text="Cédula SIIGO / Alterno")
    nombres = models.CharField(max_length=150)
    apellidos = models.CharField(max_length=150)
    fecha_nacimiento = models.DateField(blank=True, null=True)
    genero = models.CharField(max_length=20, choices=GENERO_CHOICES, blank=True, null=True)
    estado_civil = models.CharField(max_length=30, choices=ESTADO_CIVIL_CHOICES, blank=True, null=True)
    foto_url = models.CharField(max_length=255, blank=True, null=True, default='photos/Default.png')
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='ACTIVO', db_index=True)
    datos_adicionales = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = 'empleados'
        db_table = 'empleados_perfil'
        ordering = ['apellidos', 'nombres']
        permissions = [
            ("ver_cedula", "Puede ver y descargar copias de documentos de identidad (Habeas Data)"),
            ("ver_todos_empleados", "Puede consultar colaboradores de toda la organización"),
            ("ver_equipo_empleados", "Puede consultar colaboradores de su propia área o equipo"),
            ("solicitar_traslado", "Puede emitir solicitudes de traslado de área y carpeta"),
            ("importar_conciliacion", "Puede importar archivos de conciliación SIIGO y SSFF"),
            ("ver_certificado_arl", "Puede visualizar certificados de ARL"),
            ("editar_certificado_arl", "Puede cargar, reemplazar y eliminar certificados de ARL"),
            ("ver_documentos_sst", "Puede ver certificados SST, licencias y comprobantes (documento seguro)"),
            ("desactivar_empleado", "Puede retirar/desactivar colaboradores"),
            ("reactivar_empleado", "Puede reactivar colaboradores"),
            ("restablecer_contrasena", "Puede restablecer contraseñas de acceso de colaboradores"),
            ("asignar_placa", "Puede asignar placa, medio de transporte y conducción de vehículos"),
        ]

    def __str__(self):
        return f"{self.numero_documento} - {self.nombres} {self.apellidos}"

    @property
    def nombre_completo(self):
        return f"{self.nombres} {self.apellidos}".strip()

    @property
    def dias_en_empresa(self):
        if hasattr(self, 'laboral') and self.laboral and self.laboral.fecha_ingreso:
            from django.utils import timezone
            fin = self.laboral.fecha_egreso or timezone.now().date()
            return max(0, (fin - self.laboral.fecha_ingreso).days)
        return 0

    @property
    def meses_en_empresa(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.meses_en_empresa
        return 0

    @property
    def dias_para_periodo_prueba(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.dias_para_periodo_prueba
        return None

    @property
    def en_periodo_prueba(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.en_periodo_prueba
        return False

    @property
    def dias_para_fin_practica(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.dias_para_fin_practica
        return None

    @property
    def etapa_practica_activa(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.etapa_practica_activa
        return None

    @property
    def en_practicas(self):
        if hasattr(self, 'laboral') and self.laboral:
            return self.laboral.en_practicas
        return False

