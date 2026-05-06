import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, Badge, Spinner, Alert } from 'react-bootstrap';
import { Settings, Save, Play } from 'lucide-react';
import { configService, type AsambleaConfig } from '../../services/config.service';
import Swal from 'sweetalert2';
import JoditEditor from 'jodit-react';
import { useTheme } from '../../context/ThemeContext';
import '../../styles/EmailPlantillas.css';
import '../../styles/Glassmorphism.css';

export const ParametrosGenerales: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [config, setConfig] = useState<AsambleaConfig>({
        nombre_evento: '',
        nombre_empresa: '',
        periodo_activo: '',
        limite_registro_asistencia: '',
        porcentaje_minimo_inicio: 50,
        asamblea_iniciada: false,
        asamblea_finalizada: false,
        inicio_automatico: false,
        permitir_registro_publico: true,
        sobrescribir_importacion: false,
        quorum_final_calculado: 0,
        modo_entorno: 'produccion',
        notificar_inicio_asamblea: false,
        tipo_votacion_permitida: 'hibrido',
        asunto_inicio_asamblea: '',
        cuerpo_inicio_asamblea: ''
    });

    const { theme } = useTheme();

    const editorConfig = {
        theme: theme === 'light' ? 'default' : 'dark',
        readonly: false,
        minHeight: 300,
        placeholder: 'Redacte el mensaje de notificación aquí...',
        toolbarSticky: false,
        showCharsCounter: false,
        showWordsCounter: false,
        showXPathInStatusbar: false,
    };

    useEffect(() => {
        loadConfig();
    }, []);

    const loadConfig = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await configService.getAsambleaConfig();

            // Cargar quórum actual (asistentes que no son fuera de quórum)
            // Necesitamos importar listarAccionistas de accionistasService
            // Pero no está importado. Lo añadiré a los imports.

            let formattedDate = data.limite_registro_asistencia;
            if (formattedDate && formattedDate.includes('Z')) {
                formattedDate = new Date(formattedDate).toISOString().slice(0, 16);
            }

            setConfig({
                ...data,
                limite_registro_asistencia: formattedDate
            });
        } catch (err: any) {
            console.error(err);
            if (err.response?.status !== 404) {
                setError('No se pudo cargar la configuración de asamblea.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setConfig(prev => ({
            ...prev,
            [name]: type === 'number' ? Number(value) : value
        }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccessMsg(null);
        try {
            // Add Z if it's a datetime-local without timezone so backend recognizes it better, though backend uses ISO.
            const payload = { ...config };
            if (payload.limite_registro_asistencia && !payload.limite_registro_asistencia.includes('Z')) {
                payload.limite_registro_asistencia = new Date(payload.limite_registro_asistencia).toISOString();
            }

            await configService.updateAsambleaConfig(payload);
            setSuccessMsg('Configuración guardada exitosamente.');
            loadConfig(); // reload to get exact formats/calculated fields back
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.detail || 'Error al guardar la configuración.');
        } finally {
            setSaving(false);
        }
    };

    const handleIniciarAsamblea = async () => {
        const result = await Swal.fire({
            title: '¿Iniciar Asamblea Oficialmente?',
            html: `
                <div class="text-start">
                    <p>Al confirmar, el quórum actual se <strong>congelará</strong> como quórum de instalación.</p>
                    ${config.notificar_inicio_asamblea ? '<p class="text-primary"><strong>Aviso:</strong> Se enviará el correo de notificación programado a todos los participantes.</p>' : ''}
                    <p class="text-danger small">Esta acción no se puede deshacer fácilmente sin reiniciar el proceso.</p>
                </div>
            `,
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Sí, Iniciar Ahora',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#64748b',
            background: 'var(--bg-card-solid)',
            color: 'var(--text-main)'
        });

        if (!result.isConfirmed) return;

        setActionLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
            const data = await configService.iniciarAsamblea();
            if (data.quorum_final_calculado! < config.porcentaje_minimo_inicio) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Quórum Mínimo no Alcanzado',
                    text: `La asamblea inició con ${data.quorum_final_calculado}%, menor al ${config.porcentaje_minimo_inicio}% configurado.`,
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)'
                });
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'Asamblea Iniciada',
                    text: 'El evento ha comenzado y las notificaciones han sido enviadas.',
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
            setConfig(prev => ({ ...prev, asamblea_iniciada: data.asamblea_iniciada, quorum_final_calculado: data.quorum_final_calculado }));
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.detail || 'Error al iniciar la asamblea.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReiniciarAsamblea = async () => {
        const result = await Swal.fire({
            title: '¿Reiniciar Asamblea?',
            text: '¿Estás SEGURO de reiniciar la asamblea? El quórum se descongelará y volverá a estado NO INICIADA.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#3b82f6',
            confirmButtonText: 'Sí, reiniciar',
            cancelButtonText: 'Cancelar',
            background: 'var(--bg-card-solid)',
            color: 'var(--text-main)'
        });

        if (!result.isConfirmed) return;

        setLoading(true);
        try {
            await configService.reiniciarAsamblea();
            await loadConfig();
            Swal.fire({
                icon: 'success',
                title: 'Asamblea Reiniciada',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)',
                timer: 2000,
                showConfirmButton: false
            });
        } catch (error: any) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.detail || "Error al reiniciar",
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleFinalizarAsamblea = async () => {
        const result = await Swal.fire({
            title: '¿Finalizar Asamblea?',
            text: '¿Estás SEGURO de finalizar la asamblea formalmente? Esto cerrará el evento y bloqueará cambios adicionales. Esta acción es definitiva para el cierre del acta.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#ef4444',
            confirmButtonText: 'Sí, finalizar y cerrar',
            cancelButtonText: 'Cancelar',
            background: 'var(--bg-card-solid)',
            color: 'var(--text-main)'
        });

        if (!result.isConfirmed) return;

        setLoading(true);
        try {
            await configService.finalizarAsamblea();
            await loadConfig();
            Swal.fire({
                icon: 'success',
                title: 'Asamblea Clausurada',
                text: 'El evento ha sido finalizado y cerrado oficialmente.',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)',
                timer: 2500,
                showConfirmButton: false
            });
        } catch (error: any) {
            console.error(error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.detail || "Error al finalizar",
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center h-100">
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <div className="admin-dashboard p-4 h-100 overflow-auto">
            <header className="mb-4">
                <div className="d-flex align-items-center mb-2">
                    <Settings className="text-primary me-2" size={28} />
                    <h1 className="h3 fw-bold text-main mb-0">Parámetros Generales</h1>
                </div>
                <p className="text-dim">Configure las reglas globales de la asamblea y notificaciones del sistema.</p>
            </header>

            <Container fluid className="px-0">
                {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}
                {successMsg && <Alert variant="success" onClose={() => setSuccessMsg(null)} dismissible>{successMsg}</Alert>}

                <Form onSubmit={handleSave}>
                    <Row className="g-4">
                        <Col lg={8}>
                            {/* SECCIÓN 1: Información Base */}
                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4 overflow-hidden">
                                <Card.Header className="bg-surface border-bottom border-main-opacity p-4">
                                    <h3 className="h5 fw-bold text-main mb-0">Información de la Asamblea</h3>
                                </Card.Header>
                                <Card.Body className="p-4 p-md-5">
                                    <Row className="g-4">
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label className="text-dim small fw-bold text-uppercase">Nombre de la Asamblea</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="nombre_evento"
                                                    value={config.nombre_evento}
                                                    onChange={handleChange}
                                                    className="bg-transparent text-main border-main-opacity py-2"
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={12}>
                                            <Form.Group>
                                                <Form.Label className="text-dim small fw-bold text-uppercase">Nombre de la Empresa</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="nombre_empresa"
                                                    value={config.nombre_empresa}
                                                    onChange={handleChange}
                                                    className="bg-transparent text-main border-main-opacity py-2"
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="text-dim small fw-bold text-uppercase">Periodo Activo</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    name="periodo_activo"
                                                    value={config.periodo_activo}
                                                    onChange={handleChange}
                                                    className="bg-transparent text-main border-main-opacity py-2"
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label className="text-dim small fw-bold text-uppercase">Límite Registro de Asistencia</Form.Label>
                                                <Form.Control
                                                    type="datetime-local"
                                                    name="limite_registro_asistencia"
                                                    value={config.limite_registro_asistencia}
                                                    onChange={handleChange}
                                                    className="bg-transparent text-main border-main-opacity py-2"
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>

                            {/* SECCIÓN 2: Automatización y Modalidad */}
                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4 overflow-hidden">
                                <Card.Header className="bg-surface border-bottom border-main-opacity p-4">
                                    <h3 className="h5 fw-bold text-main mb-0">Automatización y Reglas</h3>
                                </Card.Header>
                                <Card.Body className="p-4">
                                    <div className="d-flex flex-column gap-3">
                                        <div className="d-flex justify-content-between align-items-center p-3 rounded-3 bg-surface border border-main-opacity">
                                            <div>
                                                <span className="text-main d-block fw-bold">Inicio Automático</span>
                                                <small className="text-dim">Activa la asamblea al llegar al límite de tiempo.</small>
                                            </div>
                                            <Form.Check
                                                type="switch"
                                                checked={config.inicio_automatico}
                                                onChange={(e) => setConfig(prev => ({ ...prev, inicio_automatico: e.target.checked }))}
                                                className="fs-4"
                                            />
                                        </div>

                                        <div className="d-flex justify-content-between align-items-center p-3 rounded-3 bg-surface border border-main-opacity">
                                            <div>
                                                <span className="text-main d-block fw-bold">Modo Sobrescribir</span>
                                                <small className="text-dim">Reemplaza la base de datos al importar accionistas.</small>
                                            </div>
                                            <Form.Check
                                                type="switch"
                                                checked={config.sobrescribir_importacion}
                                                onChange={(e) => setConfig(prev => ({ ...prev, sobrescribir_importacion: e.target.checked }))}
                                                className="fs-4"
                                            />
                                        </div>

                                        <div className="p-3 rounded-3 bg-surface border border-main-opacity mt-2">
                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                <div className="pe-4">
                                                    <span className="text-main d-block fw-bold">Modalidad de Votación</span>
                                                    <small className="text-dim">Define cómo se registran los votos (App, Papel, Híbrido).</small>
                                                </div>
                                                <Form.Select
                                                    name="tipo_votacion_permitida"
                                                    value={config.tipo_votacion_permitida}
                                                    onChange={handleChange}
                                                    className="bg-transparent text-main border-main-opacity w-auto min-w-200"
                                                >
                                                    <option value="hibrido">Híbrido (App + Papel)</option>
                                                    <option value="telefono">Solo Teléfono (App)</option>
                                                    <option value="papel">Solo Papel (Manual)</option>
                                                </Form.Select>
                                            </div>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* SECCIÓN 3: Notificaciones del Sistema (Email) */}
                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4 overflow-hidden">
                                <Card.Header className="bg-surface border-bottom border-main-opacity p-4 d-flex justify-content-between align-items-center">
                                    <h3 className="h5 fw-bold text-main mb-0">Plantilla de Notificación: Inicio de Asamblea</h3>
                                    <Form.Check
                                        type="switch"
                                        checked={config.notificar_inicio_asamblea}
                                        onChange={(e) => setConfig(prev => ({ ...prev, notificar_inicio_asamblea: e.target.checked }))}
                                        className="fs-4 custom-switch-glow"
                                    />
                                </Card.Header>
                                <Card.Body className={`p-4 ${!config.notificar_inicio_asamblea ? 'opacity-50 grayscale' : ''}`} style={{ transition: 'all 0.3s' }}>
                                    <Form.Group className="mb-4">
                                        <Form.Label className="text-dim small fw-bold text-uppercase">Asunto del Correo</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="asunto_inicio_asamblea"
                                            value={config.asunto_inicio_asamblea}
                                            onChange={handleChange}
                                            disabled={!config.notificar_inicio_asamblea}
                                            className="bg-transparent text-main border-main-opacity py-2"
                                            placeholder="ej. La Asamblea ha Iniciado Oficialmente"
                                        />
                                    </Form.Group>
                                    <Form.Group>
                                        <Form.Label className="text-dim small fw-bold text-uppercase mb-3">Cuerpo del Mensaje (Soporta HTML)</Form.Label>
                                        <div className="quill-paper-theme border border-main-opacity rounded-4 overflow-hidden">
                                            <JoditEditor
                                                value={config.cuerpo_inicio_asamblea || ''}
                                                config={editorConfig}
                                                onBlur={newContent => setConfig(prev => ({ ...prev, cuerpo_inicio_asamblea: newContent }))}
                                            />
                                        </div>
                                    </Form.Group>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={4}>
                            {/* SECCIÓN 4: Quórum y Seguridad */}
                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4">
                                <Card.Header className="bg-surface border-bottom border-main-opacity p-4">
                                    <h3 className="h5 fw-bold text-main mb-0">Configuración de Quórum</h3>
                                </Card.Header>
                                <Card.Body className="p-4">
                                    <Form.Group className="mb-4">
                                        <Form.Label className="text-dim small fw-bold text-uppercase">Mínimo Instalación (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="porcentaje_minimo_inicio"
                                            value={config.porcentaje_minimo_inicio}
                                            onChange={handleChange}
                                            className="bg-transparent text-main border-main-opacity py-2"
                                        />
                                    </Form.Group>
                                    <Form.Group className="mb-2">
                                        <Form.Label className="text-dim small fw-bold text-uppercase">Minutos de Prórroga</Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="minutos_prorroga"
                                            value={config.minutos_prorroga}
                                            onChange={handleChange}
                                            className="bg-transparent text-main border-main-opacity py-2"
                                        />
                                    </Form.Group>
                                </Card.Body>
                            </Card>

                            <Card className="bg-glass border-glass rounded-4 shadow-sm mb-4">
                                <Card.Header className="bg-surface border-bottom border-main-opacity p-4">
                                    <h3 className="h5 fw-bold text-main mb-0">Entorno de Datos</h3>
                                </Card.Header>
                                <Card.Body className="p-4">
                                    <div className="d-flex flex-column gap-3">
                                        <Form.Check
                                            type="radio"
                                            label="🚀 Producción"
                                            name="modo_entorno"
                                            value="produccion"
                                            checked={config.modo_entorno === 'produccion'}
                                            onChange={handleChange}
                                            className="text-main"
                                        />
                                        <Form.Check
                                            type="radio"
                                            label="🧪 Pruebas"
                                            name="modo_entorno"
                                            value="prueba"
                                            checked={config.modo_entorno === 'prueba'}
                                            onChange={handleChange}
                                            className="text-main"
                                        />
                                    </div>
                                </Card.Body>
                            </Card>

                            {/* SECCIÓN 5: Panel de Control */}
                            <Card className="bg-glass border-glass rounded-4 border-primary border-opacity-25 shadow-lg position-sticky" style={{ top: '1.5rem' }}>
                                <Card.Header className="bg-primary bg-opacity-10 border-bottom border-primary border-opacity-10 p-4">
                                    <h3 className="h5 fw-bold text-primary mb-0 d-flex align-items-center gap-2">
                                        <Play size={20} /> Control de Sesión
                                    </h3>
                                </Card.Header>
                                <Card.Body className="p-4 d-flex flex-column gap-3">
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <span className="text-dim small">Estado:</span>
                                        {config.asamblea_finalizada ? (
                                            <Badge bg="danger" className="text-uppercase py-1">Clausurada</Badge>
                                        ) : config.asamblea_iniciada ? (
                                            <Badge bg="success" className="text-uppercase py-1">Activa</Badge>
                                        ) : (
                                            <Badge bg="warning" className="text-dark text-uppercase py-1">En Espera</Badge>
                                        )}
                                    </div>

                                    {!config.asamblea_iniciada ? (
                                        <Button
                                            variant="success"
                                            className="w-100 btn-gradient-success border-0 py-3 d-flex align-items-center justify-content-center gap-2 shadow-sm"
                                            onClick={handleIniciarAsamblea}
                                            disabled={actionLoading}
                                        >
                                            {actionLoading ? <Spinner size="sm" /> : <Play size={20} />}
                                            <span className="fw-bold">INICIAR ASAMBLEA</span>
                                        </Button>
                                    ) : (
                                        <div className="d-grid gap-2">
                                            {!config.asamblea_finalizada && (
                                                <>
                                                    <Button variant="outline-primary" className="py-2" onClick={handleFinalizarAsamblea}>
                                                        Finalizar Oficialmente
                                                    </Button>
                                                    <Button variant="link" className="text-danger small text-decoration-none mt-2" onClick={handleReiniciarAsamblea}>
                                                        Reiniciar Proceso
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    )}

                                    <Button type="submit" variant="primary" disabled={saving} className="w-100 login-btn-gradient border-0 py-3 mt-3 shadow">
                                        {saving ? <Spinner size="sm" /> : <Save size={20} className="me-2" />}
                                        <span className="fw-bold">GUARDAR CONFIGURACIÓN</span>
                                    </Button>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Form>
            </Container>
        </div>
    );
};
