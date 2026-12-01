# 🏛️ Sistema de Gestión de Asambleas de Accionistas & Votación en Tiempo Real

![React 19](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Bootstrap 5](https://img.shields.io/badge/Bootstrap_5-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)

Plataforma corporativa **Full-Stack** desarrollada para automatizar de principio a fin las **Juntas y Asambleas Generales de Accionistas**. Permite el registro de asistencia, validación de representaciones/vínculos, **cálculo dinámico de quórum en tiempo real**, votación electrónica ponderada desde dispositivos móviles (`Votacion_App_Page`), control de pantallas de proyección en sala, generación de reportes firmados digitalmente y comunicaciones masivas por correo electrónico.

---

## ✨ Módulos y Funcionalidades Clave

### 📊 1. Control de Quórum y Asistencia en Tiempo Real
- Registro ágil de accionistas titulares, apoderados y familiares/vínculos (`Asistencia_Page`, `Familiares_Page`, `TiposVinculo_Page`).
- Cálculo automático e instantáneo del porcentaje de capital social presente vs. ausente (`Quorum_Page`).
- Gráficos estadísticos en vivo con **Recharts** para monitoreo de la mesa directiva.

### 🗳️ 2. Sistema de Votación Electrónica Ponderada
- **Panel de Configuración de Mociones (`Preguntas_Config_Page`, `Votaciones_Page`):** Apertura, cierre y gestión de preguntas del orden del día.
- **App Web de Votación para el Accionista (`Votacion_App_Page`):** Interfaz móvil optimizada para que cada accionista emita su voto (A favor, En contra, Abstención, Blanco) ponderado automáticamente según su participación accionaria.

### 📽️ 3. Modo Proyector y Cabina de Control en Sala
- **Control de Proyección (`ProyeccionControl_Page`):** Permite al operador decidir qué se muestra en la pantalla gigante del salón (Quórum actual, pregunta activa, temporizador o resultados finales de votación).
- **Vista de Proyector (`Proyector_Page`):** Pantalla limpia de alto contraste diseñada para auditorios y salones de eventos.

### ✉️ 4. Comunicaciones Masivas, Actas y Reportería PDF
- Editor enriquecido de plantillas de correo (`Jodit` / `React-Quill`) y motor de envío masivo de convocatorias y credenciales (`EmailMasivo_Page`, `EmailPlantillas_Page`).
- Generación automatizada de reportes en **PDF y Excel** (`ReportLab`, `xhtml2pdf`, `openpyxl`) y soporte criptográfico de documentos PDF con **`pyHanko`**.
- Bitácora de auditoría completa (`SystemLogs_Page`) y administración de respaldos/base de datos desde el panel (`Database_Page`).

---

## 🏗️ Diagrama de Arquitectura del Sistema

```mermaid
flowchart TD
    subgraph Clients["Clientes Web en Sala y Móvil"]
        ADM["Panel Admin / Mesa Directiva"]
        ACC["App Móvil Accionista (Votacion_App)"]
        PROY["Pantalla Gigante Auditorio (Proyector)"]
    end
    ADM -->|"REST / Tiempo Real"| API["FastAPI Backend + SQLAlchemy 2"]
    ACC -->|"Voto Ponderado + JWT"| API
    PROY -->|"Estado de Quórum y Resultados"| API
    subgraph Services["Módulos del Servidor"]
        API --> QUO["Motor de Quórum y Escrutinio"]
        API --> DOC["Generador PDF / Excel + Firma pyHanko"]
        API --> MAIL["Motor de Envíos Masivos HTML"]
        API --> LOG["Auditoría RBAC y Logs"]
    end
    QUO --> DB[("PostgreSQL")]
    LOG --> DB
```

```text
proyecto-sistema-asamblea/
├── Frontend/                         # SPA en React 19 + TypeScript + Vite
│   └── src/
│       ├── pages/
│       │   ├── accionista/           # Votacion_App_Page.tsx (Portal móvil de votación)
│       │   ├── admin/                # Quórum, Votaciones, Proyector, Accionistas, Reportería, Logs
│       │   └── all/                  # Autenticación, Recuperación y Perfil
│       ├── components/               # Modales de registro, Layout Glassmorphism, Formularios
│       └── services/                 # Clientes HTTP (Axios) por dominio de negocio
│
├── Backend/                          # API REST en FastAPI + SQLAlchemy 2.0
│   ├── app/
│   │   ├── main.py                   # Punto de entrada ASGI y configuración CORS
│   │   └── routers/
│   │       ├── accionistas.py        # Gestión de padrón accionario y vínculos
│   │       ├── votaciones.py         # Motor de escrutinio y control de preguntas
│   │       ├── votaciones_accionista.py # Recepción y validación de votos ponderados
│   │       ├── plantillas.py         # Plantillas HTML y notificaciones por correo
│   │       ├── database_admin.py     # Mantenimiento y administración de BD
│   │       ├── usuarios.py & roles.py# Seguridad RBAC y autenticación JWT
│   │       └── logs.py               # Auditoría transaccional del evento
│   └── scripts_bd/                   # Scripts de migración y estructura PostgreSQL
│
└── control/                          # Vistas auxiliares de visualización y monitoreo de sala
```

---

## 🛠️ Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.9, Vite 7, React-Bootstrap, Recharts, Jodit Editor, Lucide Icons, SweetAlert2 |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic v2 |
| **Base de Datos** | PostgreSQL (`psycopg2-binary`) |
| **Seguridad & Documentos** | JWT (`python-jose`), Bcrypt (`passlib`), `pyHanko` (Firma PDF), `ReportLab`, `xhtml2pdf`, `openpyxl` |

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar el repositorio
```bash
git clone https://github.com/lenekerc98/proyecto-sistema-asamblea.git
cd proyecto-sistema-asamblea
```

### 2. Levantar el Backend (FastAPI)
```bash
cd Backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Levantar el Frontend (React + TypeScript)
```bash
cd ../Frontend
npm install
npm run dev
```

---

## 👨‍💻 Autor

**Ing. Leneker Neil Cedeño Zambrano**  
*Ingeniero de Software — Full-Stack Developer*  
[LinkedIn](https://www.linkedin.com/in/lenekerc98/) • [GitHub](https://github.com/lenekerc98)
