# Proyecto Luz · demo v0.1

Demo navegable de la **primera versión** de Proyecto Luz: una plataforma SaaS de salud financiera para PyMEs combinada con acompañamiento de CFO fraccional (modelo *tech-enabled service*).

**Ver la demo:** https://luisalbertopaezduran-maker.github.io/proyecto-luz-demo/

> Todos los datos son ficticios. La demo corre entera en el navegador y no se conecta a ningún OCR, ERP ni Power BI real.

## Qué incluye

| Módulo | Qué se puede probar |
|---|---|
| **Propuesta** | Problema, los cuatro pilares, arquitectura, comparación de ERP en la nube, modelo de ingresos, presupuesto de capital semilla Fondo Emprender SENA ($73.000.000 COP) y hoja de ruta. |
| **A · Portal OCR** | Carga de facturas. Los XML de factura electrónica DIAN (UBL 2.1, también dentro de un `AttachedDocument`) **se leen de verdad**; para PDF e imágenes el OCR se simula. Incluye revisión humana con validación de cuadre y del NIT receptor, y muestra la solicitud que se enviaría al ERP. |
| **B · Termómetro pre-operativo** | Punto de equilibrio, TIR anual, recuperación de la inversión y sensibilidad de la demanda (−30 %, −10 %, +20 %). Exporta el informe a PDF con la impresión del navegador. |
| **C · Tablero ejecutivo** | Las cuatro vistas de la especificación (termómetro del negocio, caja a 13 semanas, provisión tributaria y simulador «¿y si…?») más estados financieros comparativos (estado de resultados y flujo de efectivo indirecto) con una lectura automática del mes. |

El selector **Empresa** muestra el aislamiento multi-tenant y el selector **Rol** simula RBAC (`Client_Viewer` no puede cargar facturas).

## Ejecutar en local

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

No requiere compilación ni dependencias.

## De la demo al producto (stack de la especificación técnica)

- **Frontend:** Next.js + TypeScript + Tailwind.
- **Backend:** NestJS o FastAPI; PostgreSQL; almacenamiento S3/GCS.
- **OCR:** AWS Textract, Azure Document Intelligence o Google Document AI.
- **ERP:** software contable en la nube con API REST (Siigo Nube, Alegra o Loggro) en lugar de Helisa local.
- **BI:** Power BI Embedded con Row-Level Security por `tenant_id`.
- **Seguridad:** TLS 1.3, AES-256 en reposo, Ley 1581 de 2012 (Habeas Data), Docker/Kubernetes.

## Estructura

```
index.html                 página única con las cuatro secciones
css/styles.css             estilos (modo claro y oscuro)
js/app.js                  lógica de los módulos y gráficas SVG
muestras/factura-ejemplo.xml  factura UBL ficticia para probar el módulo A
```
