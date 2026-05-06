import React, { useState, useEffect, useMemo } from 'react';
import { AxiosError } from 'axios';
import {
    Container, Card, Button, Table,
    Form, Spinner, Badge, Tabs, Tab
} from 'react-bootstrap';
import {
    UserCheck, Search, Users, History,
    Trash2, Edit2, AlertCircle
} from 'lucide-react';
import {
    listarAccionistas, registrarAsistencia, eliminarAsistencia, actualizarAsistenteFisico
} from '../../services/accionistas.service';
import type { Accionista, AsistenciaCreate, AsistenteConsolidado } from '../../services/accionistas.service';
import { configService, type AsambleaConfig } from '../../services/config.service';
import Swal from 'sweetalert2';

// COMPONENTES MODULARIZADOS
import { AsistenciaRegistroModal } from '../../components/Admin/AsistenciaRegistroModal';
import { AsistenteEditModal } from '../../components/Admin/AsistenteEditModal';

export const AsistenciaPage: React.FC = () => {
    const [accionistas, setAccionistas] = useState<Accionista[]>([]);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [config, setConfig] = useState<AsambleaConfig | null>(null);
    const [showAsisModal, setShowAsisModal] = useState(false);
    const [selectedAccionista, setSelectedAccionista] = useState<Accionista | null>(null);
    const [vistaActiva, setVistaActiva] = useState('accionistas');
    
    // Modal edición
    const [showEditModal, setShowEditModal] = useState(false);
    const [asistenteAEditar, setAsistenteAEditar] = useState({ oldId: '', newId: '', newNombre: '' });
    
    // Paginación
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 50;

    const cargarDatos = async () => {
        setLoading(true);
        try {
            const [data, conf] = await Promise.all([
                listarAccionistas(busqueda),
                configService.getAsambleaConfig()
            ]);
            setAccionistas(data);
            setConfig(conf);
            setCurrentPage(1);
        } catch (error) {
            console.error('Error cargando datos para asistencia:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        cargarDatos();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [busqueda]);

    // Lógica de Paginación
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = accionistas.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(accionistas.length / itemsPerPage);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

    // Agrupación de asistentes en sala optimizada con useMemo
    const asistentesConsolidados = useMemo(() => {
        return Object.values(
            accionistas
                .filter(acc => acc.asistencias && acc.asistencias.length > 0)
                .reduce((groups: Record<string, AsistenteConsolidado>, acc) => {
                    const asis = acc.asistencias[0];
                    const id = asis.asistente_identificacion || 'SIN_ID';
                    if (!groups[id]) {
                        groups[id] = {
                            nombre: asis.asistente_nombre || acc.nombre_titular,
                            identificacion: id,
                            representados: [],
                            totalAcciones: 0,
                            totalPorcentaje: 0
                        };
                    }
                    groups[id].representados.push(acc);
                    groups[id].totalAcciones += acc.total_acciones;
                    groups[id].totalPorcentaje += acc.porcentaje_base;
                    return groups;
                }, {})
        ).sort((a, b) => b.totalAcciones - a.totalAcciones);
    }, [accionistas]);

    const handleAsisSubmit = async (asisForm: AsistenciaCreate) => {
        if (!selectedAccionista) return;
        try {
            await registrarAsistencia({
                ...asisForm,
                numero_accionista: selectedAccionista.numero_accionista
            });
            setShowAsisModal(false);
            cargarDatos();
            Swal.fire({
                icon: 'success',
                title: 'Asistencia Registrada',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000
            });
        } catch (error) {
            const axiosError = error as AxiosError<{ detail?: string }>;
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: axiosError.response?.data?.detail || 'No se pudo registrar la asistencia'
            });
        }
    };

    const handleEditAsistenteSubmit = async (oldId: string, newId: string, newNombre: string) => {
        try {
            await actualizarAsistenteFisico(oldId, newId, newNombre);
            Swal.fire({ icon: 'success', title: 'Asistente Actualizado', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
            setShowEditModal(false);
            cargarDatos();
        } catch (error) {
            console.error('Error actualizando asistente:', error);
            Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo actualizar el asistente' });
        }
    };

    const handleRestablecerAsistencias = async () => {
        const result = await Swal.fire({
            title: '¿Restablecer TODAS las asistencias?',
            text: 'Esto borrará todos los registros de entrada actuales y votos registrados.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            confirmButtonText: 'Sí, borrar todo'
        });

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const axiosInstance = (await import('axios')).default;
                const { authService } = await import('../../services/auth.service');
                const user = authService.getCurrentUser();
                
                await Promise.all([
                    axiosInstance.delete(`${import.meta.env.VITE_API_URL}/asistencia/restablecer-todas`, {
                        headers: { Authorization: `Bearer ${user.access_token}` }
                    }),
                    axiosInstance.delete(`${import.meta.env.VITE_API_URL}/votaciones/restablecer-todos`, {
                        headers: { Authorization: `Bearer ${user.access_token}` }
                    })
                ]);

                Swal.fire({ icon: 'success', title: 'Sistema Restablecido' });
                cargarDatos();
            } catch (error) {
                const axiosError = error as AxiosError<{ detail?: string }>;
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: axiosError.response?.data?.detail || 'No se pudo restablecer el sistema'
                });
            } finally {
                setLoading(false);
            }
        }
    };

    const handleEliminarAsistencia = async (numeroAccionista: number) => {
        try {
            await eliminarAsistencia(numeroAccionista);
            cargarDatos();
        } catch (error) {
            console.error('Error eliminando asistencia:', error);
        }
    };

    return (
        <Container fluid className="px-4 py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="text-main mb-0 d-flex align-items-center gap-3">
                    <UserCheck size={32} className="text-primary" />
                    Registro de Asistencia
                    {config?.asamblea_iniciada && (
                        <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 fs-6 fw-normal px-3 py-2 rounded-pill">
                            Asamblea en Curso
                        </Badge>
                    )}
                </h2>
                <div className="d-flex gap-2">
                    <Button
                        variant="outline-danger"
                        className="d-flex align-items-center gap-2 border-danger border-opacity-25"
                        onClick={handleRestablecerAsistencias}
                    >
                        <Trash2 size={18} />
                        Restablecer Sistema
                    </Button>
                </div>
            </div>

            <Card className="bg-glass border-glass mb-4 overflow-hidden">
                <Card.Body className="p-0">
                    <Form onSubmit={(e) => { e.preventDefault(); cargarDatos(); }} className="p-3 bg-surface">
                        <div className="position-relative">
                            <Search className="position-absolute top-50 start-0 translate-middle-y ms-3 text-dim" size={20} />
                            <Form.Control
                                type="text"
                                placeholder="Buscar por Nombre, Cédula o Número de Accionista..."
                                className="glass-search-input ps-5"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                            />
                        </div>
                    </Form>
                </Card.Body>
            </Card>

            <Tabs
                activeKey={vistaActiva}
                onSelect={(k) => setVistaActiva(k || 'accionistas')}
                className="custom-tabs mb-4 px-3"
            >
                <Tab eventKey="accionistas" title={<div className="d-flex align-items-center gap-2"><Users size={18} /> Todos los Accionistas</div>}>
                    <div className="glass-table-container">
                        <Table responsive hover className="glass-table align-middle">
                            <thead>
                                <tr>
                                    <th className="ps-4 text-dim">Accionista</th>
                                    <th className="text-dim">Identificación</th>
                                    <th className="text-center text-dim">Acciones</th>
                                    <th className="text-dim">Estado</th>
                                    <th className="text-end pe-4 text-dim">Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && !accionistas.length ? (
                                    <tr><td colSpan={5} className="text-center py-5"><Spinner animation="border" size="sm" /></td></tr>
                                ) : currentItems.length === 0 ? (
                                    <tr><td colSpan={5} className="text-center py-5 text-dim fst-italic">No se encontraron accionistas.</td></tr>
                                ) : currentItems.map(acc => (
                                    <tr key={acc.id}>
                                        <td className="ps-4">
                                            <div className="fw-bold text-main">{acc.nombre_titular}</div>
                                            <div className="text-dim extra-small">Socio #{acc.numero_accionista}</div>
                                        </td>
                                        <td className="text-dim">{acc.num_doc}</td>
                                        <td className="text-center text-info fw-bold">{acc.total_acciones.toLocaleString()}</td>
                                        <td>
                                            {acc.asistencias && acc.asistencias.length > 0 ? (
                                                <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 px-2 py-1 fw-normal">
                                                    PRESENTE {acc.asistencias[0].fuera_de_quorum && '(Fuera Q.)'}
                                                </Badge>
                                            ) : (
                                                <Badge bg="secondary" className="bg-opacity-10 text-dim border border-secondary border-opacity-25 px-2 py-1 fw-normal">
                                                    AUSENTE
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="text-end pe-4">
                                            {acc.asistencias && acc.asistencias.length > 0 ? (
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    className="rounded-pill px-3 border-danger border-opacity-25"
                                                    onClick={() => handleEliminarAsistencia(acc.numero_accionista)}
                                                >
                                                    Eliminar
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    className="rounded-pill px-3"
                                                    onClick={() => {
                                                        setSelectedAccionista(acc);
                                                        setShowAsisModal(true);
                                                    }}
                                                >
                                                    Registrar
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </Tab>
                <Tab eventKey="en_sala" title={<div className="d-flex align-items-center gap-2"><History size={18} /> Asistentes en Sala</div>}>
                    <div className="glass-table-container">
                        <Table responsive hover className="glass-table align-middle">
                            <thead>
                                <tr>
                                    <th className="ps-4 text-dim">Asistente Físico</th>
                                    <th className="text-dim">Identificación</th>
                                    <th className="text-dim">Representados</th>
                                    <th className="text-center text-dim">Acciones Totales</th>
                                    <th className="text-center text-dim">% Quórum</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={5} className="text-center py-5"><Spinner animation="border" size="sm" /></td></tr>
                                ) : asistentesConsolidados.length === 0 ? (
                                    <tr><td colSpan={5} className="text-center py-5 text-dim fst-italic">No hay asistentes registrados.</td></tr>
                                ) : asistentesConsolidados.map((asi, idx) => (
                                    <tr key={idx}>
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="fw-bold text-main">{asi.nombre}</span>
                                                <Button 
                                                    variant="link" 
                                                    className="p-0 text-dim hover-scale" 
                                                    onClick={() => {
                                                        setAsistenteAEditar({ oldId: asi.identificacion, newId: asi.identificacion, newNombre: asi.nombre });
                                                        setShowEditModal(true);
                                                    }}
                                                >
                                                    <Edit2 size={14} />
                                                </Button>
                                            </div>
                                        </td>
                                        <td className="text-dim small font-monospace">{asi.identificacion}</td>
                                        <td>
                                            <div className="d-flex flex-column gap-1">
                                                {asi.representados.map(r => (
                                                    <div key={r.id} className="extra-small text-dim">
                                                        • {r.nombre_titular} (#{r.numero_accionista})
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="text-center text-info fw-bold">{asi.totalAcciones.toLocaleString()}</td>
                                        <td className="text-center">
                                            <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25">
                                                {asi.totalPorcentaje.toFixed(4)}%
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </Tab>
            </Tabs>

            {totalPages > 1 && vistaActiva === 'accionistas' && (
                <div className="d-flex justify-content-center mt-3 gap-2">
                    <Button 
                        variant="outline-primary" 
                        size="sm" 
                        disabled={currentPage === 1}
                        onClick={() => paginate(currentPage - 1)}
                    > Anterior </Button>
                    <div className="text-dim align-self-center mx-2 small">Página {currentPage} de {totalPages}</div>
                    <Button 
                        variant="outline-primary" 
                        size="sm" 
                        disabled={currentPage === totalPages}
                        onClick={() => paginate(currentPage + 1)}
                    > Siguiente </Button>
                </div>
            )}

            <AsistenciaRegistroModal 
                show={showAsisModal}
                onHide={() => setShowAsisModal(false)}
                onConfirm={handleAsisSubmit}
                selectedAccionista={selectedAccionista}
                accionistas={accionistas}
            />

            <AsistenteEditModal 
                show={showEditModal}
                onHide={() => setShowEditModal(false)}
                onSave={handleEditAsistenteSubmit}
                asistente={asistenteAEditar}
                setAsistente={setAsistenteAEditar}
            />
        </Container>
    );
};

export default AsistenciaPage;
