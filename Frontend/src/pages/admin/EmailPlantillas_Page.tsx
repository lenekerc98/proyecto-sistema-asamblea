import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Form, Button, Table, Modal, Spinner, Badge, Tabs, Tab } from 'react-bootstrap';
import { Plus, Trash2, Edit2, Save, FileText, Image as ImageIcon, Search, FileBarChart, AlertTriangle, Settings } from 'lucide-react';
import { plantillasService, type EmailPlantilla, type PlantillaReporte } from '../../services/plantillas.service';
import { configService } from '../../services/config.service';
import { userService } from '../../services/user.service';
import { authService } from '../../services/auth.service';
import JoditEditor from 'jodit-react';
import Swal from 'sweetalert2';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/Glassmorphism.css';
import '../../styles/EmailPlantillas.css';

export const EmailPlantillas_Page: React.FC = () => {
    const { theme } = useTheme();
    const [loading, setLoading] = useState(true);
    const [plantillas, setPlantillas] = useState<EmailPlantilla[]>([]);
    const [reportes, setReportes] = useState<PlantillaReporte[]>([]);
    const [firma, setFirma] = useState('');
    const [isUsingFallback, setIsUsingFallback] = useState(false);
    const [savingFirma, setSavingFirma] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [activeTab, setActiveTab] = useState('email');
    const [currentPlantilla, setCurrentPlantilla] = useState<Partial<EmailPlantilla>>({
        nombre: '', asunto: '', cuerpo: '', asignacion: 'global'
    });
    const [currentReporte, setCurrentReporte] = useState<Partial<PlantillaReporte>>({
        nombre: '', contenido_html: '', estilos_css: '', slug: ''
    });


    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [dataPlantillas, dataReportes, dataConfig] = await Promise.all([
                plantillasService.listar(),
                plantillasService.listarReportes(),
                configService.getAsambleaConfig()
            ]);
            setPlantillas(dataPlantillas);
            setReportes(dataReportes);

            const isEmptyHtml = (htmlStr: string | null | undefined) => {
                if (!htmlStr) return true;
                const stripped = htmlStr.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, '').trim();
                return stripped === '';
            };

            // Cargar firma del usuario actual (si existe en el perfil), forzando refresco desde BD
            let user = authService.getCurrentUser();
            let miFirma = user?.firma_email || '';

            try {
                if (user && user.access_token) {
                    const profile = await authService.getProfile(user.access_token);
                    if (profile) {
                        miFirma = profile.firma_email;
                        user = { ...user, ...profile };
                        localStorage.setItem('user', JSON.stringify(user));
                    }
                }
            } catch (e) {
                console.error("No se pudo refrescar el perfil del usuario", e);
            }

            if (!isEmptyHtml(miFirma)) {
                setFirma(miFirma);
                setIsUsingFallback(false);
            } else {
                setFirma(dataConfig.firma_email || '');
                setIsUsingFallback(true);
            }
        } catch (error) {
            console.error("Error cargando datos:", error);
            Swal.fire({ icon: 'error', title: 'Error de Conexión', text: 'No se pudieron cargar las plantillas o la conexión a la base de datos ha fallado.', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
            setPlantillas([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveFirma = async () => {
        setSavingFirma(true);
        const user = authService.getCurrentUser();
        if (!user || !user.id) {
            Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo identificar al usuario actual', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
            setSavingFirma(false);
            return;
        }

        try {
            const updatedUser = await userService.updateUser(user.id, { firma_email: firma });
            // Actualizar localStorage para reflejar la nueva firma
            const newUser = { ...user, ...updatedUser };
            localStorage.setItem('user', JSON.stringify(newUser));
            
            // Actualizar estado para quitar alerta
            setIsUsingFallback(false);

            Swal.fire({ icon: 'success', title: 'Tu Firma ha sido Guardada', timer: 1500, showConfirmButton: false, background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
        } catch (error) {
            console.error(error);
            Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la firma', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
        } finally {
            setSavingFirma(false);
        }
    };

    const handleEliminar = async (id: number) => {
        const result = await Swal.fire({
            icon: 'warning',
            title: '¿Eliminar Plantilla?',
            text: 'Esta acción no se puede deshacer.',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            confirmButtonText: 'Sí, Eliminar',
            cancelButtonText: 'Cancelar',
            background: 'var(--bg-card-solid)', color: 'var(--text-main)'
        });

        if (result.isConfirmed) {
            try {
                await plantillasService.eliminar(id);
                setPlantillas(plantillas.filter(p => p.id !== id));
                Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1000, showConfirmButton: false, background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
            } catch {
                Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo eliminar', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
            }
        }
    };

    const handleOpenModal = (plantilla?: EmailPlantilla) => {
        if (plantilla) {
            setCurrentPlantilla(plantilla);
        } else {
            setCurrentPlantilla({ nombre: '', asunto: '', cuerpo: '', asignacion: 'global' });
        }
        setShowModal(true);
    };

    const handleSavePlantilla = async () => {
        try {
            if (currentPlantilla.id) {
                await plantillasService.actualizar(currentPlantilla.id, currentPlantilla);
            } else {
                await plantillasService.crear(currentPlantilla);
            }
            setShowModal(false);
            loadData();
            Swal.fire({ icon: 'success', title: 'Plantilla Guardada', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
        } catch {
            Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar la plantilla', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
        }
    };

    const handleSaveReporte = async () => {
        try {
            if (currentReporte.id) {
                // ANTES de guardar, transformamos las etiquetas amigables [CORCHETES] de vuelta al código de programación {JINJA}
                let finalHtml = currentReporte.contenido_html || '';
                
                finalHtml = finalHtml.replace(/\[FECHA_ASAMBLEA\]/g, '{{ fecha }}');
                finalHtml = finalHtml.replace(/\[PERIODO_EJERCICIO\]/g, '{{ periodo }}');
                finalHtml = finalHtml.replace(/\[QUORUM_INICIAL\]/g, '{{ quorum_inicial }}');

                // Si encuentran la etiqueta de la tabla, la reemplazamos por todo el doloroso código HTML de Jinja
                const tablaVotacionesHTML = `
<div class="resultados-votaciones mt-4">
    {% for pregunta in preguntas %}
    <div class="card mb-3 border-0 shadow-sm">
        <div class="card-header bg-light border-bottom-0 pt-3 pb-2">
            <h5 class="mb-1 text-primary fw-bold">Pregunta {{ loop.index }}: {{ pregunta.enunciado }}</h5>
            <span class="badge bg-secondary">Estado: {{ pregunta.estado.upper() }}</span>
        </div>
        <div class="card-body p-0">
            <table class="table table-hover mb-0" style="width: 100%; border-collapse: collapse;">
                <thead class="table-light">
                    <tr>
                        <th style="padding: 10px; border-bottom: 2px solid #dee2e6;">Opción</th>
                        <th style="padding: 10px; border-bottom: 2px solid #dee2e6;">Votos (Acciones)</th>
                        <th style="padding: 10px; border-bottom: 2px solid #dee2e6;">% Representación</th>
                    </tr>
                </thead>
                <tbody>
                    {% for r in pregunta.resultados %}
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #dee2e6;"><strong>{{ r.opcion }}</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #dee2e6;">{{ r.votos_count }}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #dee2e6;">{{ r.porcentaje_total }}%</td>
                    </tr>
                    {% endfor %}
                </tbody>
            </table>
        </div>
    </div>
    {% endfor %}
</div>`;
                
                // Buscar si tienen la etiqueta, si no, igual lo dejamos pasar
                // Consideramos que pueden ponerla en un párrafo p.
                finalHtml = finalHtml.replace(/<p>\[TABLA_RESULTADOS_VOTACIONES\]<\/p>/g, tablaVotacionesHTML);
                finalHtml = finalHtml.replace(/\[TABLA_RESULTADOS_VOTACIONES\]/g, tablaVotacionesHTML);

                const reporteParaGuardar = { ...currentReporte, contenido_html: finalHtml };

                await plantillasService.actualizarReporte(currentReporte.id, reporteParaGuardar);
                setShowReportModal(false);
                loadData();
                Swal.fire({ icon: 'success', title: 'Diseño de Reporte Guardado', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
            }
        } catch {
            Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo guardar el diseño del reporte', background: 'var(--bg-card-solid)', color: 'var(--text-main)' });
        }
    };

    const handleOpenReportModal = (reporte: PlantillaReporte) => {
        // AL ABRIR: Convertir el terrorífico HTML de Jinja a simple texto [ETIQUETA]
        let displayHtml = reporte.contenido_html || '';

        // 1. Quitar las llaves base
        displayHtml = displayHtml.replace(/\{\{\s*fecha\s*\}\}/g, '[FECHA_ASAMBLEA]');
        displayHtml = displayHtml.replace(/\{\{\s*periodo\s*\}\}/g, '[PERIODO_EJERCICIO]');
        displayHtml = displayHtml.replace(/\{\{\s*quorum_inicial\s*\}\}/g, '[QUORUM_INICIAL]');

        // 2. Extraer TODA la tabla de resultados gigante y reemplazarla por el shortcode
        // Usamos una Regex agresiva que asume que todo lo que esté entre {% for pregunta in preguntas %} 
        // y su respectivo {% endfor %} (del final) es la bendita tabla.
        // Como Jodit envuelve en HTML, buscamos el for principal.
        const forStart = displayHtml.indexOf('{% for pregunta in preguntas %}');
        
        if (forStart !== -1) {
             // Buscar el último endfor que podría ser el cierre principal. 
             // Como puede haber múltiples for anidados, buscamos desde el final o usamos RegExp cuidadosa.
             // Para ser seguros con la estructura de tabla inyectada, buscamos el contenedor (si lo hubo)
             const regexTabla = /<div class="resultados-votaciones[^>]*>[\s\S]*?\{% endfor %\}[\s\S]*?<\/div>/;
             if (regexTabla.test(displayHtml)) {
                 displayHtml = displayHtml.replace(regexTabla, '<p>[TABLA_RESULTADOS_VOTACIONES]</p>');
             } else {
                 // Si era el código viejo o no tenía formato estricto: fallback crudo
                 displayHtml = displayHtml.replace(/\{% for pregunta in preguntas %\}[\s\S]*?\{% endfor %\}(?![\s\S]*\{% endfor %\})/g, '<p>[TABLA_RESULTADOS_VOTACIONES]</p>');
                 // Limpia cualquier endfor residual extra que el editor de texto haya dejado descolgado
                 displayHtml = displayHtml.replace(/<p><br><\/p>\s*<p>\{% endfor %\}<\/p>/g, '');
                 displayHtml = displayHtml.replace(/\{% endfor %\}/g, '');
             }
        }

        setCurrentReporte({ ...reporte, contenido_html: displayHtml });
        setShowReportModal(true);
    };

    const plantillasFiltradas = plantillas.filter(p =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.asunto.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.asignacion.toLowerCase().includes(busqueda.toLowerCase())
    );

    const reportesFiltrados = reportes.filter(r =>
        r.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        r.slug.toLowerCase().includes(busqueda.toLowerCase())
    );

    const editorConfig = {
        theme: theme === 'light' ? 'default' : 'dark',
        readonly: false,
        minHeight: 400,
        height: 500, // Fijar la altura permite mostrar la barra de scroll vertical
        placeholder: 'Escriba o pegue el contenido aquí...',
        defaultActionOnPaste: 'insert_as_html' as const,
        colorPickerDefaultTab: 'background' as const,
        toolbarSticky: false,
        showCharsCounter: false,
        showWordsCounter: false,
        showXPathInStatusbar: false,
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center vh-100 bg-surface">
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <div className="admin-dashboard p-4 min-vh-100">
            {/* Sección: Firma Personal (Ancho Completo) */}
            <Row className="g-4 mb-5">
                <Col lg={12}>
                    <Card className="bg-glass border-glass rounded-4 shadow-lg overflow-hidden">
                        <Card.Header className="bg-surface border-bottom border-main-opacity p-4 d-flex justify-content-between align-items-center">
                            <div>
                                <h2 className="h5 text-main fw-bold mb-1">Mi Firma Personal</h2>
                                <p className="text-dim small mb-0">Esta firma se adjuntará automáticamente al pie de todos los correos que envíes.</p>
                            </div>
                            <div className="text-end">
                                <Button
                                    variant="success"
                                    className="fw-bold py-2 btn-gradient-success d-flex align-items-center justify-content-center gap-2 border-0 shadow rounded-pill hover-scale px-4"
                                    onClick={handleSaveFirma}
                                    disabled={savingFirma}
                                >
                                    {savingFirma ? <Spinner size="sm" animation="border" /> : <Save size={20} />}
                                    GUARDAR MI FIRMA
                                </Button>
                            </div>
                        </Card.Header>
                        <Card.Body className="p-4 bg-surface bg-opacity-10">
                            <Form.Group>
                                <Form.Label className="text-dim small mb-3 d-flex align-items-center gap-2 fw-bold">
                                    <ImageIcon size={14} className="text-primary" /> DISEÑO DE FIRMA (SIMULADOR DE PAPEL)
                                </Form.Label>
                                {isUsingFallback && (
                                    <div className="alert alert-warning border-0 bg-warning bg-opacity-10 text-warning small mb-3 d-flex align-items-center">
                                        <AlertTriangle size={18} className="me-2 text-warning flex-shrink-0" />
                                        <span><strong>Plantilla Base / Vacía:</strong> Por favor, actualice sus datos personales y/o diseño en el editor de abajo antes de pulsar en "Guardar Mi Firma".</span>
                                    </div>
                                )}
                                <div className="quill-paper-theme rounded-4 border border-main-opacity overflow-hidden mb-0">
                                    <JoditEditor
                                        value={firma}
                                        config={{ ...editorConfig, placeholder: "Diseñe su firma aquí (se recomienda copiar y pegar desde su correo)..." }}
                                        onBlur={newContent => setFirma(newContent)}
                                    />
                                </div>
                            </Form.Group>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Sección: Listado de Plantillas */}
            <Row className="g-4">
                <Col lg={12}>
                    <Tabs
                        activeKey={activeTab}
                        onSelect={(k) => setActiveTab(k || 'email')}
                        className="mb-4 custom-tabs"
                    >
                        <Tab eventKey="email" title={<span><FileText size={18} className="me-2" /> Plantillas de Email</span>}>
                            <header className="mb-4 d-flex justify-content-between align-items-center mt-3">
                                <div>
                                    <h2 className="h4 fw-bold text-main mb-1">Plantillas de Correo</h2>
                                    <p className="text-dim small mb-0">Gestione los mensajes automáticos que el sistema envía.</p>
                                </div>
                                <Button variant="primary" onClick={() => handleOpenModal()} className="btn-gradient-primary d-flex align-items-center gap-2 px-4 shadow-sm border-0 rounded-pill hover-scale">
                                    <Plus size={20} /> NUEVA PLANTILLA
                                </Button>
                            </header>

                            {/* Barra de Búsqueda */}
                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4">
                                <Card.Body className="p-3">
                                    <Row className="g-3 align-items-center">
                                        <Col md={8}>
                                            <div className="position-relative">
                                                <Search size={18} className="text-dim position-absolute top-50 start-0 translate-middle-y ms-3" />
                                                <Form.Control
                                                    className="bg-surface text-main border-main-opacity ps-5 shadow-none rounded-pill"
                                                    placeholder="Buscar por nombre o asunto..."
                                                    value={busqueda}
                                                    onChange={(e) => setBusqueda(e.target.value)}
                                                />
                                            </div>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>

                            {/* Tabla de Plantillas */}
                            <div className="glass-table-container shadow-lg">
                                <Table responsive hover className="glass-table align-middle">
                                    <thead>
                                        <tr>
                                            <th className="ps-4 py-3">Nombre</th>
                                            <th className="py-3">Asunto</th>
                                            <th className="py-3 text-center">Asignación</th>
                                            <th className="text-end pe-4 py-3">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {plantillasFiltradas.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="text-center py-5 text-dim border-0">
                                                    No se encontraron plantillas de correo.
                                                </td>
                                            </tr>
                                        ) : (
                                            plantillasFiltradas.map(p => (
                                                <tr key={p.id}>
                                                    <td className="ps-4">
                                                        <div className="d-flex align-items-center gap-3">
                                                            <div className="bg-primary bg-opacity-10 p-2 rounded-circle">
                                                                <FileText size={18} className="text-primary" />
                                                            </div>
                                                            <span className="text-main fw-bold">{p.nombre}</span>
                                                        </div>
                                                    </td>
                                                    <td className="text-dim small">{p.asunto}</td>
                                                    <td className="text-center">
                                                        <Badge className="badge-primary-glass text-uppercase" style={{ fontSize: '0.7rem' }}>
                                                            {p.asignacion}
                                                        </Badge>
                                                    </td>
                                                    <td className="text-end pe-4">
                                                        <div className="d-flex justify-content-end gap-2">
                                                            <Button variant="link" className="btn-circle-action text-info" onClick={() => handleOpenModal(p)} title="Editar">
                                                                <Edit2 size={16} />
                                                            </Button>
                                                            <Button variant="link" className="btn-circle-action text-danger" onClick={() => handleEliminar(p.id)} title="Eliminar">
                                                                <Trash2 size={16} />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </Tab>

                        <Tab eventKey="pdf" title={<span><FileBarChart size={18} className="me-2" /> Reportes PDF / Acta</span>}>
                            <header className="mb-4 d-flex justify-content-between align-items-center mt-3">
                                <div>
                                    <h2 className="h4 fw-bold text-main mb-1">Diseño de Reportes PDF</h2>
                                    <p className="text-dim small mb-0">Personalice el diseño HTML/CSS de los documentos oficiales (Acta, Quórum, etc).</p>
                                </div>
                            </header>

                            <div className="glass-table-container shadow-lg">
                                <Table responsive hover className="glass-table align-middle">
                                    <thead>
                                        <tr>
                                            <th className="ps-4 py-3">Documento</th>
                                            <th className="py-3">Identificador (Slug)</th>
                                            <th className="text-end pe-4 py-3">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportesFiltrados.map(r => (
                                            <tr key={r.id}>
                                                <td className="ps-4">
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div className="bg-info bg-opacity-10 p-2 rounded-circle">
                                                            <FileBarChart size={18} className="text-info" />
                                                        </div>
                                                        <span className="text-main fw-bold">{r.nombre}</span>
                                                    </div>
                                                </td>
                                                <td className="text-dim font-monospace small">{r.slug}</td>
                                                <td className="text-end pe-4">
                                                    <Button
                                                        variant="primary"
                                                        className="btn-gradient-primary rounded-pill px-4 btn-sm"
                                                        onClick={() => handleOpenReportModal(r)}
                                                    >
                                                        <Edit2 size={14} className="me-2" /> DISEÑAR PDF
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </Tab>
                    </Tabs>
                </Col>
            </Row>

            {/* Modal para Email */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered contentClassName="glass-modal">
                <Modal.Header closeButton className="border-bottom border-main-opacity">
                    <Modal.Title className="fw-bold text-main">
                        {currentPlantilla.id ? 'Editar Plantilla' : 'Nueva Plantilla'}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-4 bg-surface bg-opacity-10">
                    <Form>
                        <Row className="g-4">
                            <Col md={8}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold mb-2">NOMBRE INTERNO</Form.Label>
                                    <Form.Control
                                        type="text"
                                        className="bg-surface text-main border-main-opacity shadow-none py-2"
                                        value={currentPlantilla.nombre}
                                        onChange={e => setCurrentPlantilla({ ...currentPlantilla, nombre: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold mb-2">ASIGNACIÓN</Form.Label>
                                    <Form.Select
                                        className="bg-surface text-main border-main-opacity shadow-none py-2"
                                        value={currentPlantilla.asignacion}
                                        onChange={e => setCurrentPlantilla({ ...currentPlantilla, asignacion: e.target.value })}
                                    >
                                        <option value="global">Global</option>
                                        <option value="asistencia">Asistencia</option>
                                        <option value="votacion">Votación</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold mb-2">ASUNTO DEL EMAIL</Form.Label>
                                    <Form.Control
                                        type="text"
                                        className="bg-surface text-main border-main-opacity shadow-none py-2"
                                        value={currentPlantilla.asunto}
                                        onChange={e => setCurrentPlantilla({ ...currentPlantilla, asunto: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={12}>
                                <JoditEditor
                                    value={currentPlantilla.cuerpo || ''}
                                    config={editorConfig}
                                    onBlur={val => setCurrentPlantilla({ ...currentPlantilla, cuerpo: val })}
                                />
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer className="border-top border-main-opacity bg-surface bg-opacity-10">
                    <Button variant="outline-primary" onClick={() => setShowModal(false)} className="rounded-pill px-4">Cancelar</Button>
                    <Button variant="primary" onClick={handleSavePlantilla} className="btn-gradient-primary rounded-pill px-4">Guardar</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal para Reportes PDF */}
            <Modal show={showReportModal} onHide={() => setShowReportModal(false)} size="xl" centered contentClassName="glass-modal">
                <Modal.Header closeButton className="border-bottom border-main-opacity">
                    <Modal.Title className="fw-bold text-main">
                        Diseñador de Reporte: {currentReporte.nombre}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="p-0 bg-surface bg-opacity-10 overflow-hidden">
                    <Row className="g-0 h-100">
                        <Col lg={9} className="p-4 border-end border-main-opacity">
                            <div className="alert alert-success border-0 bg-success bg-opacity-10 text-success small mb-4 d-flex align-items-center">
                                <FileText size={16} className="me-2 flex-shrink-0" />
                                <span><strong>Redacción Simplificada:</strong> Modifique el texto libremente. Use los botones del panel derecho para insertar <strong>[ETIQUETAS]</strong> en el lugar donde desea que aparezca esa información en el PDF final.</span>
                            </div>
                            <Form.Group>
                                <JoditEditor
                                    value={currentReporte.contenido_html || ''}
                                    config={{ ...editorConfig, height: 600, placeholder: 'Redacte el cuerpo de su acta aquí...' }}
                                    onBlur={val => setCurrentReporte({ ...currentReporte, contenido_html: val })}
                                />
                            </Form.Group>
                        </Col>
                        
                        {/* PANEL LATERAL DE VARIABLES - MODO FÁCIL */}
                        <Col lg={3} className="bg-glass p-0 h-100 d-flex flex-column">
                            <div className="p-3 border-bottom border-main-opacity bg-primary bg-opacity-10">
                                <h3 className="h6 fw-bold text-primary mb-1 d-flex align-items-center gap-2">
                                    <Settings size={16} /> Variables Rápidas
                                </h3>
                                <p className="small text-dim mb-0" style={{ fontSize: '0.75rem' }}>
                                    Haga clic en un botón para copiar la etiqueta y péguela (Ctrl+V) en el editor.
                                </p>
                            </div>
                            <div className="p-3 overflow-auto flex-grow-1" style={{ maxHeight: '600px' }}>
                                
                                <h6 className="text-dim fw-bold small text-uppercase mb-3 mt-2 letter-spacing-wide">Datos Principales</h6>
                                
                                <div className="d-grid gap-2 mb-4">
                                    <Button 
                                        variant="outline-secondary" 
                                        className="text-start border-main-opacity bg-surface hover-scale d-flex align-items-center justify-content-between py-2 px-3"
                                        onClick={() => { navigator.clipboard.writeText('[FECHA_ASAMBLEA]'); Swal.fire({title: 'Copiado', text: 'Pegue (Ctrl+V) en el editor', timer: 1200, showConfirmButton: false, icon: 'success'}); }}
                                    >
                                        <div className="d-flex flex-column">
                                            <span className="fw-bold text-main small">Fecha Generación</span>
                                            <code className="text-primary mt-1" style={{fontSize: '0.7rem'}}>[FECHA_ASAMBLEA]</code>
                                        </div>
                                    </Button>

                                    <Button 
                                        variant="outline-secondary" 
                                        className="text-start border-main-opacity bg-surface hover-scale d-flex align-items-center justify-content-between py-2 px-3"
                                        onClick={() => { navigator.clipboard.writeText('[PERIODO_EJERCICIO]'); Swal.fire({title: 'Copiado', text: 'Pegue (Ctrl+V) en el editor', timer: 1200, showConfirmButton: false, icon: 'success'}); }}
                                    >
                                        <div className="d-flex flex-column">
                                            <span className="fw-bold text-main small">Periodo Actual</span>
                                            <code className="text-primary mt-1" style={{fontSize: '0.7rem'}}>[PERIODO_EJERCICIO]</code>
                                        </div>
                                    </Button>

                                    <Button 
                                        variant="outline-secondary" 
                                        className="text-start border-main-opacity bg-surface hover-scale d-flex align-items-center justify-content-between py-2 px-3"
                                        onClick={() => { navigator.clipboard.writeText('[QUORUM_INICIAL]'); Swal.fire({title: 'Copiado', text: 'Pegue (Ctrl+V) en el editor', timer: 1200, showConfirmButton: false, icon: 'success'}); }}
                                    >
                                        <div className="d-flex flex-column">
                                            <span className="fw-bold text-main small">Quórum de Instalación</span>
                                            <code className="text-primary mt-1" style={{fontSize: '0.7rem'}}>[QUORUM_INICIAL]%</code>
                                        </div>
                                    </Button>
                                </div>

                                <h6 className="text-dim fw-bold small text-uppercase mb-3 mt-4 letter-spacing-wide">Bloques Dinámicos</h6>
                                
                                <div className="d-grid gap-2">
                                    <Button 
                                        variant="primary" 
                                        className="text-start btn-gradient-primary border-0 shadow-sm hover-scale d-flex align-items-center gap-3 py-3 px-3"
                                        onClick={() => { navigator.clipboard.writeText('[TABLA_RESULTADOS_VOTACIONES]'); Swal.fire({title: 'Copiado', text: 'Bloque copiado. Péguelo (Ctrl+V) entero en una línea nueva del editor.', timer: 2000, showConfirmButton: false, icon: 'success'}); }}
                                    >
                                        <div className="bg-white bg-opacity-25 p-2 rounded text-white">
                                            <FileBarChart size={18} />
                                        </div>
                                        <div className="d-flex flex-column">
                                            <span className="fw-bold text-white mb-1">Tabla de Votaciones</span>
                                            <code className="text-white bg-black bg-opacity-25 px-1 rounded d-inline-block" style={{fontSize: '0.65rem'}}>[TABLA_RESULTADOS_VOTACIONES]</code>
                                        </div>
                                    </Button>
                                    <p className="small text-dim mt-2 lh-sm" style={{fontSize: '0.75rem'}}>
                                        Este bloque mágico será reemplazado por la tabla oficial completa con porcentajes, opciones y estados del escrutinio general.
                                    </p>
                                </div>

                            </div>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer className="border-top border-main-opacity bg-surface bg-opacity-10">
                    <Button variant="outline-primary" onClick={() => setShowReportModal(false)} className="rounded-pill px-4">Cerrar</Button>
                    <Button variant="primary" onClick={handleSaveReporte} className="btn-gradient-primary rounded-pill px-4">
                        <Save size={18} className="me-2" /> GUARDAR DISEÑO DOCUMENTO
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};
