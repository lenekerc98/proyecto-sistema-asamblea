import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Row, Col, Spinner, Badge, Alert, ButtonGroup, Table, Pagination } from 'react-bootstrap';
import { Search, User, ArrowRight, Users, UserCheck, Shield, LayoutGrid, List, Filter } from 'lucide-react';
import { buscarPorDocumentoJerarquico, listarAccionistas } from '../../services/accionistas.service';
import type { Accionista } from '../../services/accionistas.service';

export const Consultas_Page: React.FC = () => {
    const [busqueda, setBusqueda] = useState('');
    const [loading, setLoading] = useState(false);
    const [resultados, setResultados] = useState<Accionista[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [filtroTipo, setFiltroTipo] = useState<'todos' | 'con_vinculos' | 'sin_vinculos' | 'match'>('todos');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 12;

    useEffect(() => {
        setCurrentPage(1);
    }, [filtroTipo, resultados]);

    useEffect(() => {
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const data = await listarAccionistas();
                setResultados(data);
            } catch (err: any) {
                setError(err.response?.data?.detail || "Error al cargar los accionistas iniciales.");
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setLoading(true);
        setError(null);
        setResultados([]);

        try {
            let data: Accionista[] = [];
            if (!busqueda.trim()) {
                // If search is empty, reload all
                data = await listarAccionistas();
            } else {
                data = await buscarPorDocumentoJerarquico(busqueda);
            }
            
            if (data.length === 0) {
                setError("No se encontraron vínculos para esta búsqueda.");
            } else {
                setResultados(data);
            }
        } catch (err: any) {
            setError(err.response?.data?.detail || "Error al realizar la consulta.");
        } finally {
            setLoading(false);
        }
    };

    // Función para obtener todos los vínculos del accionista
    const obtenerTodosVinculos = (acc: Accionista, documentoABuscar: string) => {
        const matches: { type: string, name: string, doc: string, icon: any, isMatch: boolean }[] = [];

        // 1. Representantes
        acc.representantes?.forEach(rep => {
            matches.push({
                type: rep.tipo?.nombre?.toUpperCase() || rep.tipo_representacion?.toUpperCase() || 'REPRESENTANTE / APODERADO',
                name: rep.nombre,
                doc: rep.identificacion,
                icon: <Shield size={18} className="text-info" />,
                isMatch: rep.identificacion === documentoABuscar
            });
        });

        // 3. Familiares / Relacionados
        acc.relacionados?.forEach(rel => {
            matches.push({
                type: rel.tipo_vinculo_rel?.nombre || 'Persona Relacionada',
                name: rel.nombre,
                doc: rel.num_doc || '',
                icon: <Users size={18} className="text-success" />,
                isMatch: rel.num_doc === documentoABuscar
            });
        });

        return matches;
    };

    return (
        <Container fluid className="px-4 py-4 min-vh-100">
            <header className="mb-4 d-flex align-items-center gap-3">
                <div
                    className="bg-primary bg-opacity-25 d-flex align-items-center justify-content-center rounded-circle text-primary shadow-sm"
                    style={{ width: '48px', height: '48px', minWidth: '48px', border: '1px solid rgba(59, 130, 246, 0.2)' }}
                >
                    <Search size={24} />
                </div>
                <div>
                    <h1 className="h3 fw-bold text-main mb-0">Consultas de Vínculos</h1>
                    <p className="text-dim small mb-0 ms-1 opacity-75">Búsqueda jerárquica de accionistas, representantes y familiares.</p>
                </div>
            </header>

            <Card className="bg-glass border-glass shadow-lg mb-4 rounded-4 overflow-hidden">
                <Card.Body className="p-3">
                    <Form onSubmit={handleSearch}>
                        <Row className="align-items-center g-2">
                            <Col md={9}>
                                <div className="position-relative">
                                    <Form.Control
                                        type="text"
                                        placeholder="Ingrese Cédula, RUC o Pasaporte..."
                                        className="glass-search-input py-2 ps-5 border-main-opacity text-main"
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        style={{ background: 'var(--input-bg)', fontSize: '1rem' }}
                                    />
                                    <div className="position-absolute top-50 start-0 translate-middle-y ps-3">
                                        <User className="text-dim opacity-50" size={18} />
                                    </div>
                                </div>
                            </Col>
                            <Col md={3}>
                                <Button
                                    variant="primary"
                                    type="submit"
                                    className="w-100 py-2 rounded-3 fw-bold d-flex align-items-center justify-content-center gap-2 hover-scale shadow-sm"
                                    disabled={loading}
                                >
                                    {loading ? <Spinner animation="border" size="sm" /> : <Search size={18} />}
                                    BUSCAR
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                </Card.Body>
            </Card>

            {error && (
                <Alert variant="danger" className="bg-danger bg-opacity-10 border-danger border-opacity-25 text-danger rounded-4 p-4 animate__animated animate__fadeIn mb-4">
                    <div className="d-flex align-items-center gap-3">
                        <Shield size={24} />
                        <div>
                            <div className="fw-bold">Consulta sin resultados</div>
                            <div>{error}</div>
                        </div>
                    </div>
                </Alert>
            )}

            {resultados.length > 0 && (
                <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 animate__animated animate__fadeIn">
                    <div className="d-flex align-items-center gap-2">
                        <Filter size={18} className="text-dim" />
                        <Form.Select 
                            value={filtroTipo}
                            onChange={(e) => setFiltroTipo(e.target.value as any)}
                            className="bg-glass text-main border-glass shadow-sm"
                            style={{ width: 'auto', minWidth: '220px' }}
                        >
                            <option value="todos">Todos los Resultados</option>
                            <option value="con_vinculos">Solo con Vínculos Adicionales</option>
                            <option value="sin_vinculos">Solo Titulares Únicos</option>
                            <option value="match">Con Coincidencia Directa</option>
                        </Form.Select>
                    </div>

                    <ButtonGroup className="shadow-sm">
                        <Button 
                            variant={viewMode === 'grid' ? 'primary' : 'outline-primary'} 
                            onClick={() => setViewMode('grid')}
                            className="d-flex align-items-center gap-2"
                        >
                            <LayoutGrid size={16} /> Cuadrícula
                        </Button>
                        <Button 
                            variant={viewMode === 'list' ? 'primary' : 'outline-primary'} 
                            onClick={() => setViewMode('list')}
                            className="d-flex align-items-center gap-2"
                        >
                            <List size={16} /> Lista
                        </Button>
                    </ButtonGroup>
                </div>
            )}

            {(() => {
                // Cálculo de filtros y paginación
                const filteredResultados = resultados.filter(acc => {
                    const numVinculos = (acc.representantes?.length || 0) + (acc.relacionados?.length || 0);
                    if (filtroTipo === 'con_vinculos') return numVinculos > 0;
                    if (filtroTipo === 'sin_vinculos') return numVinculos === 0;
                    if (filtroTipo === 'match') {
                        const todosVinculos = obtenerTodosVinculos(acc, busqueda);
                        return todosVinculos.some(v => v.isMatch);
                    }
                    return true;
                });

                const totalPages = Math.ceil(filteredResultados.length / ITEMS_PER_PAGE);
                const paginatedResultados = filteredResultados.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

                if (resultados.length > 0 && filteredResultados.length === 0) {
                    return (
                        <Alert variant="info" className="bg-info bg-opacity-10 border-info border-opacity-25 text-info rounded-4 p-4 text-center">
                            No hay resultados que coincidan con este filtro.
                        </Alert>
                    );
                }

                return (
                    <>
                        {viewMode === 'grid' ? (
                            <div className="row g-4 mb-4">
                                {paginatedResultados.map((acc) => {
                    const todosVinculos = obtenerTodosVinculos(acc, busqueda);

                    return (
                        <div key={acc.id} className="col-lg-4 animate__animated animate__fadeInUp">
                            <Card className="bg-glass border-glass rounded-4 overflow-hidden h-100 shadow-lg">
                                <div className="bg-primary bg-opacity-10 p-4 border-bottom border-main-opacity">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <Badge bg="primary" className="mb-2 px-3 py-2 rounded-pill shadow-sm">
                                            {todosVinculos.some(v => v.isMatch) ? 'VÍNCULO DETECTADO' : 'ACCIONISTA REGISTRADO'}
                                        </Badge>
                                        <div className="text-dim small opacity-75">Accionista #{acc.numero_accionista}</div>
                                    </div>
                                    <h3 className="h4 text-main fw-bold mb-0">{acc.nombre_titular}</h3>
                                    <div className="text-dim">{acc.num_doc}</div>
                                </div>
                                <Card.Body className="p-4">
                                    <Row className="mb-4">
                                        <Col xs={6}>
                                            <div className="text-dim small text-uppercase fw-bold letter-spacing-1 mb-1">Acciones</div>
                                            <div className="h4 text-info fw-bold mb-0">{acc.total_acciones.toLocaleString()}</div>
                                        </Col>
                                        <Col xs={6}>
                                            <div className="text-dim small text-uppercase fw-bold letter-spacing-1 mb-1">Participación</div>
                                            <div className="h4 text-success fw-bold mb-0">{acc.porcentaje_base}%</div>
                                        </Col>
                                    </Row>

                                    <div className="mb-3">
                                        <div className="text-dim small text-uppercase fw-bold letter-spacing-1 mb-3">Árbol de Vínculos y Relaciones:</div>

                                        <div className="d-flex flex-column gap-3">
                                            {todosVinculos.length > 0 ? (
                                                todosVinculos.map((v, idx) => (
                                                    <div
                                                        key={idx}
                                                        className={`p-3 rounded-4 border d-flex align-items-center gap-3 transition-all ${v.isMatch
                                                            ? 'bg-primary bg-opacity-20 border-primary shadow-lg scale-102'
                                                            : 'bg-glass border-glass opacity-100'
                                                            }`}
                                                        style={{
                                                            borderLeft: v.isMatch ? '4px solid var(--primary-accent)' : '2px solid var(--glass-border)',
                                                            transform: v.isMatch ? 'scale(1.02)' : 'scale(1)'
                                                        }}
                                                    >
                                                        <div className={`p-2 rounded-3 shadow-sm border ${v.isMatch ? 'bg-primary text-white border-primary' : 'bg-secondary bg-opacity-25 text-light border-secondary border-opacity-50'}`}>
                                                            {v.icon}
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <div className={`fw-bold small text-uppercase letter-spacing-2 mb-0 ${v.isMatch ? 'text-info' : 'text-light opacity-75'}`}>
                                                                {v.type} {v.isMatch && <Badge bg="info" className="ms-2 py-1 px-2 text-dark" style={{ fontSize: '0.6rem' }}>COINCIDENCIA</Badge>}
                                                            </div>
                                                            <div className={`mb-0 fw-bold ${v.isMatch ? 'text-main fs-5' : 'text-light fs-6'}`}>{v.name}</div>
                                                            <div className="small text-light opacity-50">{v.doc}</div>
                                                        </div>
                                                        {v.isMatch && (
                                                            <div className="ms-auto">
                                                                <ArrowRight className="text-primary" size={20} />
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-3 rounded-4 border d-flex align-items-center gap-3 transition-all bg-transparent opacity-25" style={{ border: '1px dashed var(--glass-border)' }}>
                                                    <div className="p-2 rounded-3 border bg-transparent text-dim border-glass">
                                                        <User size={18} />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <div className="fw-bold small text-uppercase letter-spacing-2 mb-0 text-dim">TITULAR ÚNICO</div>
                                                        <div className="mb-0 fw-bold text-dim">SIN VÍNCULOS ADICIONALES</div>
                                                        <div className="small text-dim opacity-50">Sin apoderados ni familiares registrados.</div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Card.Body>
                                <div className="card-footer bg-transparent border-top border-main-opacity p-3 d-flex justify-content-start">
                                    {acc.asistencias && acc.asistencias.length > 0 ? (
                                        <Badge bg="success" className="d-flex align-items-center gap-1 border border-success border-opacity-25 px-3 py-2">
                                            <UserCheck size={14} /> ASISTENCIA REGISTRADA
                                        </Badge>
                                    ) : (
                                        <Badge bg="secondary" className="bg-opacity-25 d-flex align-items-center gap-1 px-3 py-2">
                                            <Users size={14} /> SIN ASISTENCIA
                                        </Badge>
                                    )}
                                </div>
                            </Card>
                        </div>
                    );
                })}
                </div>
            ) : filteredResultados.length > 0 && (
                <Card className="bg-glass border-glass shadow-lg mb-4 rounded-4 overflow-hidden animate__animated animate__fadeInUp">
                    <div className="table-responsive">
                        <Table hover variant="dark" className="mb-0 bg-transparent align-middle" style={{ '--bs-table-bg': 'transparent' } as any}>
                            <thead>
                                <tr>
                                    <th className="text-dim border-glass py-3 ps-4">Accionista</th>
                                    <th className="text-dim border-glass py-3">Cédula/RUC</th>
                                    <th className="text-dim border-glass py-3 text-end">Acciones</th>
                                    <th className="text-dim border-glass py-3 text-end">% Part.</th>
                                    <th className="text-dim border-glass py-3">Vínculos Adicionales</th>
                                    <th className="text-dim border-glass py-3 text-center">Asistencia</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedResultados.map((acc) => {
                                    const todosVinculos = obtenerTodosVinculos(acc, busqueda);

                                    return (
                                        <tr key={acc.id} className="transition-all hover-bg-light">
                                            <td className="border-glass py-3 ps-4">
                                                <div className="fw-bold text-main">#{acc.numero_accionista} {acc.nombre_titular}</div>
                                            </td>
                                            <td className="border-glass text-dim">{acc.num_doc}</td>
                                            <td className="border-glass text-info fw-bold text-end">{acc.total_acciones.toLocaleString()}</td>
                                            <td className="border-glass text-success fw-bold text-end">{acc.porcentaje_base}%</td>
                                            <td className="border-glass">
                                                {todosVinculos.length > 0 ? (
                                                    <div className="d-flex flex-column gap-2">
                                                        {todosVinculos.map((v, idx) => (
                                                            <div key={idx} className={`d-flex align-items-center gap-2 ${v.isMatch ? 'bg-primary bg-opacity-10 p-1 rounded border border-primary border-opacity-25' : ''}`}>
                                                                <div className={`p-1 rounded ${v.isMatch ? 'bg-primary text-white' : 'bg-secondary bg-opacity-25 text-light'}`}>
                                                                    {v.icon}
                                                                </div>
                                                                <div>
                                                                    <div className={`small fw-bold ${v.isMatch ? 'text-info' : 'text-light'}`}>{v.name}</div>
                                                                    <div className="small text-dim opacity-75" style={{fontSize: '0.7rem'}}>{v.type} {v.isMatch && <Badge bg="info" className="text-dark ms-1" style={{fontSize: '0.5rem', padding: '0.15em 0.3em'}}>MATCH</Badge>}</div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="small text-dim opacity-50 fst-italic">Titular Único (Sin Vínculos)</span>
                                                )}
                                            </td>
                                            <td className="border-glass text-center">
                                                {acc.asistencias && acc.asistencias.length > 0 ? (
                                                    <Badge bg="success" className="bg-opacity-25 text-success border border-success border-opacity-50 py-2 px-3 rounded-pill shadow-sm">
                                                        <UserCheck size={12} className="me-1" />Registrada
                                                    </Badge>
                                                ) : (
                                                    <Badge bg="secondary" className="bg-opacity-25 text-secondary border border-secondary border-opacity-25 py-2 px-3 rounded-pill">
                                                        Sin asistencia
                                                    </Badge>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </div>
                </Card>
            )}

            {/* Render de Paginación */}
            {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-4 mb-5">
                    <Pagination className="custom-pagination shadow-lg">
                        <Pagination.First onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />
                        <Pagination.Prev onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} />
                        
                        {[...Array(totalPages)].map((_, i) => {
                            // Mostrar solo ventanas de 5 páginas para no saturar
                            const pageNumber = i + 1;
                            if (pageNumber === 1 || pageNumber === totalPages || (pageNumber >= currentPage - 2 && pageNumber <= currentPage + 2)) {
                                return (
                                    <Pagination.Item 
                                        key={pageNumber} 
                                        active={pageNumber === currentPage}
                                        onClick={() => setCurrentPage(pageNumber)}
                                    >
                                        {pageNumber}
                                    </Pagination.Item>
                                );
                            }
                            if (pageNumber === currentPage - 3 || pageNumber === currentPage + 3) {
                                return <Pagination.Ellipsis key={pageNumber} disabled />;
                            }
                            return null;
                        })}

                        <Pagination.Next onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} />
                        <Pagination.Last onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />
                    </Pagination>
                </div>
            )}
        </>
    );
})()}
        </Container>
    );
};

export default Consultas_Page;
