import React, { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Button, Badge } from 'react-bootstrap';
import { MonitorPlay, Users, PauseCircle, BarChart3, ExternalLink } from 'lucide-react';
import Swal from 'sweetalert2';
import { configService } from '../../services/config.service';

export const ProyeccionControl_Page: React.FC = () => {
    const [vistaProyector, setVistaProyector] = useState<string>('espera');

    useEffect(() => {
        const cargarConfig = async () => {
            try {
                const config = await configService.getAsambleaConfig();
                if (config.vista_proyector) {
                    setVistaProyector(config.vista_proyector);
                }
            } catch (error) {
                console.error('Error cargando configuración:', error);
            }
        };
        cargarConfig();
    }, []);

    const handleCambiarVista = async (vista: string) => {
        try {
            await configService.cambiarVistaProyector(vista);
            setVistaProyector(vista);
            Swal.fire({
                icon: 'success',
                title: `Vista: ${vista.replace('_', ' ').toUpperCase()}`,
                toast: true,
                position: 'bottom-end',
                showConfirmButton: false,
                timer: 1500,
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        } catch (error) {
            console.error('Error cambiar vista:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'No se pudo cambiar la vista del proyector.',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        }
    };

    const abrirProyector = () => {
        window.open('/proyector', '_blank');
    };

    return (
        <Container fluid className="px-4 py-4 min-vh-100">
            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom border-main-opacity pb-3">
                <h2 className="text-main mb-0 d-flex align-items-center gap-3">
                    <div className="p-2 rounded-3 bg-primary bg-opacity-10 border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
                        <MonitorPlay size={28} className="text-primary" />
                    </div>
                    Control de Proyección
                </h2>
                <Badge className="badge-glass-primary text-uppercase px-3 py-2 fs-6">
                    PANEL DE CONTROL
                </Badge>
            </div>

            <Row className="justify-content-center">
                <Col lg={8}>
                    <Card className="bg-glass border-glass p-0 overflow-hidden shadow-lg">
                        <div className="p-4 bg-surface border-bottom border-glass">
                            <h4 className="text-main h5 mb-0 d-flex align-items-center gap-2">
                                <MonitorPlay size={20} className="text-warning" />
                                Selección de Vista para el Proyector
                            </h4>
                            <p className="text-dim small mb-0 mt-1">
                                Seleccione qué información desea mostrar en la pantalla del salón.
                            </p>
                        </div>
                        
                        <Card.Body className="p-4">
                            <Row className="g-4">
                                <Col md={4}>
                                    <Card 
                                        className={`h-100 cursor-pointer transition-all border-glass ${vistaProyector === 'espera' ? 'bg-primary bg-opacity-10 border-primary' : 'bg-surface'}`}
                                        onClick={() => handleCambiarVista('espera')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Card.Body className="text-center p-4">
                                            <div className={`mx-auto mb-3 p-3 rounded-circle d-flex align-items-center justify-content-center ${vistaProyector === 'espera' ? 'bg-primary text-white' : 'bg-surface border border-glass text-dim'}`} style={{ width: '64px', height: '64px' }}>
                                                <PauseCircle size={32} />
                                            </div>
                                            <h5 className={vistaProyector === 'espera' ? 'text-primary fw-bold' : 'text-main'}>Modo Espera</h5>
                                            <p className="small text-dim mb-0">Logo de la asamblea y mensaje de pausa.</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                
                                <Col md={4}>
                                    <Card 
                                        className={`h-100 cursor-pointer transition-all border-glass ${vistaProyector === 'quorum' ? 'bg-info bg-opacity-10 border-info' : 'bg-surface'}`}
                                        onClick={() => handleCambiarVista('quorum')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Card.Body className="text-center p-4">
                                            <div className={`mx-auto mb-3 p-3 rounded-circle d-flex align-items-center justify-content-center ${vistaProyector === 'quorum' ? 'bg-info text-white' : 'bg-surface border border-glass text-dim'}`} style={{ width: '64px', height: '64px' }}>
                                                <Users size={32} />
                                            </div>
                                            <h5 className={vistaProyector === 'quorum' ? 'text-info fw-bold' : 'text-main'}>Quórum y QR</h5>
                                            <p className="small text-dim mb-0">Muestra el quórum actual y el QR de votación.</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                
                                <Col md={4}>
                                    <Card 
                                        className={`h-100 cursor-pointer transition-all border-glass ${vistaProyector === 'pregunta_activa' ? 'bg-success bg-opacity-10 border-success' : 'bg-surface'}`}
                                        onClick={() => handleCambiarVista('pregunta_activa')}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <Card.Body className="text-center p-4">
                                            <div className={`mx-auto mb-3 p-3 rounded-circle d-flex align-items-center justify-content-center ${vistaProyector === 'pregunta_activa' ? 'bg-success text-white' : 'bg-surface border border-glass text-dim'}`} style={{ width: '64px', height: '64px' }}>
                                                <BarChart3 size={32} />
                                            </div>
                                            <h5 className={vistaProyector === 'pregunta_activa' ? 'text-success fw-bold' : 'text-main'}>Resultados</h5>
                                            <p className="small text-dim mb-0">Muestra la pregunta activa y resultados en vivo.</p>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <div className="mt-5 pt-4 border-top border-glass text-center">
                                <Button 
                                    variant="outline-primary" 
                                    className="px-4 py-2 rounded-pill d-inline-flex align-items-center gap-2"
                                    onClick={abrirProyector}
                                >
                                    <ExternalLink size={18} />
                                    Abrir Ventana del Proyector
                                </Button>
                                <p className="text-dim mt-2 small">
                                    Use este botón para abrir la vista que se mostrará en el proyector (en una nueva pestaña o ventana).
                                </p>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};
