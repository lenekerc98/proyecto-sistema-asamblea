import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Form, Button, Spinner, Badge, Tabs, Tab, Modal, Row, Col } from 'react-bootstrap';
import { Users, Shield, Search, Heart, Trash2, UserPlus, Plus, Edit2 } from 'lucide-react';
import {
    listarTodosLosRelacionados,
    listarTodosLosRepresentantes,
    eliminarRelacionado,
    eliminarRepresentante,
    listarAccionistas,
    agregarRelacionado,
    agregarRepresentante,
    actualizarRelacionado,
    actualizarRepresentante
} from '../../services/accionistas.service';
import type { Representante, Accionista, PersonaRelacionada } from '../../services/accionistas.service';
import { listarTiposVinculo } from '../../services/roles.service';
import type { TipoVinculo } from '../../services/roles.service';
import Swal from 'sweetalert2';

export const Familiares_Page: React.FC = () => {
    // Datos
    const [relacionados, setRelacionados] = useState<PersonaRelacionada[]>([]);
    const [representantes, setRepresentantes] = useState<Representante[]>([]);
    const [accionistas, setAccionistas] = useState<Accionista[]>([]);
    const [tiposVinculo, setTiposVinculo] = useState<TipoVinculo[]>([]);

    // UI
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState('');
    const [filtroVinculo, setFiltroVinculo] = useState<number | ''>('');
    const [filtroSocioModal, setFiltroSocioModal] = useState(''); // Filtro para el selector del modal

    // Formulario Crear / Editar
    const [showModal, setShowModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editItemId, setEditItemId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    // Formulario Crear
    const [formType, setFormType] = useState<'familiar' | 'representante'>('familiar');
    const [selectedAccionistaId, setSelectedAccionistaId] = useState<number | ''>('');
    const [formData, setFormData] = useState({
        nombre: '',
        num_doc: '',
        tipo_doc: 'c',
        tipo_vinculo_id: 0,
        tipo_id: 0, // Para representantes
        identificacion: '', // Para representantes
        poder: false
    });

    useEffect(() => {
        cargarDatos();
        cargarCatalogos();
    }, []);

    const cargarCatalogos = async () => {
        try {
            const [vincs, accs] = await Promise.all([
                listarTiposVinculo(),
                listarAccionistas()
            ]);
            setTiposVinculo(vincs);
            setAccionistas(accs);
        } catch (error) {
            console.error('Error cargando catálogos:', error);
        }
    };

    const cargarDatos = async () => {
        setLoading(true);
        try {
            const [rel, rep] = await Promise.all([
                listarTodosLosRelacionados(),
                listarTodosLosRepresentantes()
            ]);
            setRelacionados(rel);
            setRepresentantes(rep);
        } catch (error) {
            console.error('Error cargando datos de vínculos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const [rel, rep] = await Promise.all([
                listarTodosLosRelacionados(busqueda),
                listarTodosLosRepresentantes(busqueda)
            ]);
            setRelacionados(rel);
            setRepresentantes(rep);
        } catch (error) {
            console.error('Error en búsqueda de vínculos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (type: 'familiar' | 'representante', item: any) => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: `Se eliminará el vínculo de ${item.nombre}.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3b82f6',
            cancelButtonColor: '#ef4444',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            background: 'var(--bg-card-solid)',
            color: 'var(--text-main)'
        });

        if (result.isConfirmed) {
            try {
                if (type === 'familiar') {
                    await eliminarRelacionado(item.accionista_id, item.id);
                } else {
                    await eliminarRepresentante(item.accionista_id || item.titular?.id, item.id);
                }
                Swal.fire({
                    title: 'Eliminado',
                    text: 'El registro ha sido eliminado correctamente.',
                    icon: 'success',
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)',
                    timer: 2000,
                    showConfirmButton: false
                });
                cargarDatos();
            } catch (error) {
                Swal.fire({
                    title: 'Error',
                    text: 'No se pudo eliminar el registro.',
                    icon: 'error',
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)'
                });
            }
        }
    };

    const handleEdit = (type: 'familiar' | 'representante', item: any) => {
        setFormType(type);
        setIsEditing(true);
        setEditItemId(item.id);
        setSelectedAccionistaId(item.accionista_id || item.titular?.id);
        setFormData({
            nombre: item.nombre,
            num_doc: item.num_doc || '',
            tipo_doc: item.tipo_doc || 'c',
            tipo_vinculo_id: item.tipo_vinculo_id || 0,
            tipo_id: item.tipo_id || 0,
            identificacion: item.identificacion || item.num_doc || '',
            poder: item.tiene_poder_firmado || false
        });
        setFiltroSocioModal('');
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAccionistaId) {
            Swal.fire({
                title: 'Campo Requerido',
                text: 'Debe seleccionar un accionista titular',
                icon: 'warning',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
            return;
        }

        setSaving(true);
        try {
            if (isEditing && editItemId) {
                if (formType === 'familiar') {
                    await actualizarRelacionado(Number(selectedAccionistaId), editItemId, {
                        nombre: formData.nombre,
                        tipo_doc: formData.tipo_doc,
                        num_doc: formData.num_doc,
                        tipo_vinculo_id: formData.tipo_vinculo_id
                    });
                } else {
                    await actualizarRepresentante(Number(selectedAccionistaId), editItemId, {
                        nombre: formData.nombre,
                        identificacion: formData.identificacion || formData.num_doc,
                        tipo_id: formData.tipo_id,
                        tiene_poder_firmado: !!formData.poder
                    });
                }
            } else {
                if (formType === 'familiar') {
                    await agregarRelacionado(Number(selectedAccionistaId), {
                        nombre: formData.nombre,
                        tipo_doc: formData.tipo_doc,
                        num_doc: formData.num_doc,
                        tipo_vinculo_id: formData.tipo_vinculo_id
                    });
                } else {
                    await agregarRepresentante(Number(selectedAccionistaId), {
                        nombre: formData.nombre,
                        identificacion: formData.identificacion || formData.num_doc,
                        tipo_id: formData.tipo_id,
                        tiene_poder_firmado: !!formData.poder
                    });
                }
            }

            Swal.fire({
                title: '¡Éxito!',
                text: isEditing ? 'Vínculo actualizado correctamente.' : 'Vínculo creado correctamente.',
                icon: 'success',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)',
                timer: 2000,
                showConfirmButton: false
            });
            setShowModal(false);
            cargarDatos();
            // Reset form
            setFormData({ nombre: '', num_doc: '', tipo_doc: 'c', tipo_vinculo_id: 0, tipo_id: 0, identificacion: '', poder: false });
            setSelectedAccionistaId('');
            setIsEditing(false);
            setEditItemId(null);
        } catch (error: any) {
            Swal.fire({
                title: 'Error',
                text: error.response?.data?.detail || 'No se pudo crear el vínculo.',
                icon: 'error',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Container fluid className="px-4 py-4 min-vh-100 position-relative">
            {/* Background Glows */}
            <div className="position-absolute top-0 end-0 w-25 h-25 bg-info rounded-circle blur-bg opacity-10" style={{ zIndex: -1, filter: 'blur(80px)' }}></div>

            <header className="mb-5 d-flex justify-content-between align-items-center flex-wrap gap-4">
                <div className="d-flex align-items-center gap-3">
                    <div className="bg-success bg-opacity-25 rounded-circle text-success shadow-sm d-flex align-items-center justify-content-center" style={{ width: '64px', height: '64px', minWidth: '64px' }}>
                        <Heart size={32} />
                    </div>
                    <div>
                        <h1 className="h3 fw-bold text-main mb-0">Familiares y Representantes</h1>
                        <p className="text-dim mb-0 opacity-75">Gestión global de personas vinculadas (Herederos, Apoderados, Familiares).</p>
                    </div>
                </div>

                <div className="d-flex gap-3 align-items-center flex-wrap">
                    <Card className="bg-glass border-glass p-1 rounded-3 shadow-sm">
                        <Form onSubmit={handleSearch} className="d-flex gap-2 p-1">
                            <div className="position-relative">
                                <Form.Control
                                    type="text"
                                    placeholder="Buscar por nombre o doc..."
                                    className="glass-search-input border-0 bg-transparent text-main ps-5 py-2"
                                    style={{ width: '220px' }}
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                />
                                <Search className="position-absolute top-50 start-0 translate-middle-y ms-3 text-dim" size={18} />
                            </div>
                            <div className="position-relative ms-2">
                                <Form.Select
                                    className="glass-search-input border-0 bg-transparent text-main py-2 shadow-none border-start border-main-opacity ps-3"
                                    style={{ width: '180px', cursor: 'pointer' }}
                                    value={filtroVinculo}
                                    onChange={(e) => setFiltroVinculo(e.target.value ? Number(e.target.value) : '')}
                                >
                                    <option value="">Todos los vínculos</option>
                                    {tiposVinculo.map(t => (
                                        <option key={t.id} value={t.id}>{t.nombre}</option>
                                    ))}
                                </Form.Select>
                            </div>
                            <Button variant="primary" type="submit" className="px-3 rounded-3 ms-1 shadow-sm">
                                <Search size={18} />
                            </Button>
                        </Form>
                    </Card>
                    <Button
                        variant="success"
                        className="px-4 py-2 rounded-3 fw-bold d-flex align-items-center gap-2 shadow-md hover-scale"
                        onClick={() => {
                            setIsEditing(false);
                            setEditItemId(null);
                            setFormData({ nombre: '', num_doc: '', tipo_doc: 'c', tipo_vinculo_id: 0, tipo_id: 0, identificacion: '', poder: false });
                            setSelectedAccionistaId('');
                            setFiltroSocioModal('');
                            setShowModal(true);
                        }}
                    >
                        <Plus size={20} /> AGREGAR VÍNCULO
                    </Button>
                </div>
            </header>

            <Tabs defaultActiveKey="relacionados" id="tabs-vinculos" className="mb-4 custom-tabs border-0">
                <Tab eventKey="relacionados" title={
                    <div className="d-flex align-items-center gap-2 px-3 py-2">
                        <Users size={18} /> Familiares y Herederos
                        <Badge bg="success" className="ms-2 bg-opacity-10 text-success border border-success border-opacity-10">
                            {relacionados.filter(r => filtroVinculo === '' || r.tipo_vinculo_id === filtroVinculo).length}
                        </Badge>
                    </div>
                }>
                    <Card className="bg-glass border-glass rounded-4 shadow-lg overflow-hidden mt-3">
                        <div className="table-responsive">
                            <Table hover className="glass-table mb-0 align-middle">
                                <thead>
                                    <tr>
                                        <th className="ps-4">CATEGORÍA</th>
                                        <th>NOMBRE COMPLETO / DOC</th>
                                        <th>ESTADO VÍNCULO</th>
                                        <th>ACCIONISTA TITULAR</th>
                                        <th className="text-end pe-4" style={{ width: '120px' }}>OPCIONES</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={5} className="text-center py-5"><Spinner animation="border" variant="primary" /></td></tr>
                                    ) : relacionados.filter(r => filtroVinculo === '' || r.tipo_vinculo_id === filtroVinculo).length === 0 ? (
                                        <tr><td colSpan={5} className="text-center py-5 text-dim fst-italic">No se encontraron vinculados registrados.</td></tr>
                                    ) : relacionados.filter(r => filtroVinculo === '' || r.tipo_vinculo_id === filtroVinculo).map((rel) => (
                                        <tr key={rel.id}>
                                            <td className="ps-4">
                                                <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2 rounded-pill text-uppercase" style={{ fontSize: '0.7rem' }}>
                                                    FAMILIAR
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column">
                                                    <span className="fw-bold text-main fs-6">{rel.nombre}</span>
                                                    <span className="text-dim small font-monospace opacity-75">{rel.num_doc || '---'}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <Badge bg="info" className="bg-opacity-10 text-info border border-info border-opacity-25 px-3 py-2 rounded-pill text-uppercase" style={{ fontSize: '0.7rem' }}>
                                                    {rel.tipo_vinculo_rel?.nombre || 'Vínculo'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column">
                                                    <span className="text-main small fw-bold">{rel.accionista?.nombre_titular}</span>
                                                    <span className="extra-small text-dim opacity-75">Socio #{rel.accionista?.numero_accionista}</span>
                                                </div>
                                            </td>
                                            <td className="text-end pe-4">
                                                <div className="d-flex justify-content-end gap-2">
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                        onClick={() => handleEdit('familiar', rel)}
                                                    >
                                                        <Edit2 size={16} className="text-primary" />
                                                    </Button>
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                        onClick={() => handleDelete('familiar', rel)}
                                                    >
                                                        <Trash2 size={16} className="text-danger" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </Card>
                </Tab>

                <Tab eventKey="representantes" title={
                    <div className="d-flex align-items-center gap-2 px-3 py-2">
                        <Shield size={18} /> Apoderados y Representantes
                        <Badge bg="info" className="ms-2 bg-opacity-10 text-info border border-info border-opacity-10">
                            {representantes.filter((r: any) => filtroVinculo === '' || r.tipo_id === filtroVinculo).length}
                        </Badge>
                    </div>
                }>
                    <Card className="bg-glass border-glass rounded-4 shadow-lg overflow-hidden mt-3">
                        <div className="table-responsive">
                            <Table hover className="glass-table mb-0 align-middle">
                                <thead>
                                    <tr>
                                        <th className="ps-4">TIPO PODER</th>
                                        <th>NOMBRE DEL APODERADO / DOC</th>
                                        <th>PODER FÍSICO</th>
                                        <th>TITULAR DE LA ACCIÓN</th>
                                        <th className="text-end pe-4" style={{ width: '120px' }}>OPCIONES</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={5} className="text-center py-5"><Spinner animation="border" variant="primary" /></td></tr>
                                    ) : representantes.filter((r: any) => filtroVinculo === '' || r.tipo_id === filtroVinculo).length === 0 ? (
                                        <tr><td colSpan={5} className="text-center py-5 text-dim fst-italic">No hay representantes registrados.</td></tr>
                                    ) : representantes.filter((r: any) => filtroVinculo === '' || r.tipo_id === filtroVinculo).map((rep: any) => (
                                        <tr key={rep.id}>
                                            <td className="ps-4">
                                                <Badge bg="warning" className="bg-opacity-10 text-warning border border-warning border-opacity-25 px-3 py-2 rounded-pill text-uppercase" style={{ fontSize: '0.7rem' }}>
                                                    {rep.tipo?.nombre || 'Apoderado'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column">
                                                    <span className="fw-bold text-main fs-6">{rep.nombre}</span>
                                                    <span className="text-dim small font-monospace opacity-75">{rep.identificacion}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <Badge bg={rep.tiene_poder_firmado ? "success" : "secondary"} className={`bg-opacity-10 text-${rep.tiene_poder_firmado ? 'success' : 'dim'} px-2 py-1 rounded small`}>
                                                    {rep.tiene_poder_firmado ? 'SÍ' : 'NO'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column">
                                                    <span className="text-main small fw-bold">{rep.titular?.nombre_titular || 'Socio Titular'}</span>
                                                    <span className="extra-small text-dim opacity-75">Socio #{rep.titular?.numero_accionista || '---'}</span>
                                                </div>
                                            </td>
                                            <td className="text-end pe-4">
                                                <div className="d-flex justify-content-end gap-2">
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                        onClick={() => handleEdit('representante', rep)}
                                                    >
                                                        <Edit2 size={16} className="text-primary" />
                                                    </Button>
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                        onClick={() => handleDelete('representante', rep)}
                                                    >
                                                        <Trash2 size={16} className="text-danger" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    </Card>
                </Tab>
            </Tabs>

            {/* MODAL AGREGAR VÍNCULO */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg" contentClassName="bg-glass-heavy border-glass rounded-4 shadow-2xl">
                <Modal.Header closeButton closeVariant="white" className="border-bottom border-main-opacity">
                    <Modal.Title className="text-main fw-bold">
                        {isEditing ? <Edit2 size={24} className="me-2 text-primary" /> : <UserPlus size={24} className="me-2 text-success" />}
                        {isEditing ? 'EDITAR VÍNCULO' : 'NUEVO VÍNCULO'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="p-4">
                        <Row className="mb-4">
                            <Col md={12}>
                                <div className="bg-glass p-3 rounded-4 mb-2 text-center border border-main-opacity shadow-sm">
                                    <Form.Label className="text-dim small fw-bold mb-3 d-block text-uppercase letter-spacing-1">TIPO DE REGISTRO</Form.Label>
                                    <div className="d-flex justify-content-center gap-3">
                                        <Button
                                            variant={formType === 'familiar' ? 'success' : 'outline-secondary'}
                                            className={`flex-fill py-3 rounded-3 d-flex align-items-center justify-content-center gap-2 transition-all ${formType === 'familiar' ? 'shadow-md scale-102 border-0' : 'opacity-50'}`}
                                            onClick={() => !isEditing && setFormType('familiar')}
                                            disabled={isEditing}
                                        >
                                            <Users size={20} /> FAMILIAR / HEREDERO
                                        </Button>
                                        <Button
                                            variant={formType === 'representante' ? 'info' : 'outline-secondary'}
                                            className={`flex-fill py-3 rounded-3 d-flex align-items-center justify-content-center gap-2 transition-all ${formType === 'representante' ? 'shadow-md scale-102 border-0' : 'opacity-50'}`}
                                            onClick={() => !isEditing && setFormType('representante')}
                                            disabled={isEditing}
                                        >
                                            <Shield size={20} /> APODERADO / REPRESENTANTE
                                        </Button>
                                    </div>
                                </div>
                            </Col>
                        </Row>
                        <Row className="g-4">
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Accionista Titular al que se Vincula</Form.Label>
                                    <div className="position-relative">
                                        <Form.Control
                                            type="text"
                                            placeholder="🔍 Buscar por nombre, RUC o número de socio..."
                                            className="input-glass-solid mb-2 py-2 shadow-none"
                                            style={{ fontSize: '0.9rem', borderStyle: 'dashed' }}
                                            value={filtroSocioModal}
                                            onChange={e => setFiltroSocioModal(e.target.value)}
                                        />
                                        <Form.Select
                                            required
                                            className="input-glass-solid py-3 text-main"
                                            value={selectedAccionistaId}
                                            onChange={e => setSelectedAccionistaId(e.target.value ? Number(e.target.value) : '')}
                                        >
                                            <option value="">{filtroSocioModal ? `Resultados que coinciden con "${filtroSocioModal}"` : 'Seleccione el accionista...'}</option>
                                            {accionistas
                                                .filter(acc => 
                                                    !filtroSocioModal || 
                                                    acc.nombre_titular.toLowerCase().includes(filtroSocioModal.toLowerCase()) ||
                                                    acc.num_doc?.includes(filtroSocioModal) ||
                                                    acc.numero_accionista.toString().includes(filtroSocioModal)
                                                )
                                                .slice(0, 100)
                                                .map(acc => (
                                                    <option key={acc.id} value={acc.id}>
                                                        Socio #{acc.numero_accionista} - {acc.nombre_titular} {acc.num_doc ? `(${acc.num_doc})` : ''}
                                                    </option>
                                                ))
                                            }
                                        </Form.Select>
                                    </div>
                                </Form.Group>
                            </Col>

                            <Col md={8}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Nombre Completo de la Persona</Form.Label>
                                    <Form.Control
                                        required
                                        className="input-glass-solid py-3 text-main"
                                        placeholder="Ej. Juan Pérez..."
                                        value={formData.nombre}
                                        onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Tipo de Poder / Vínculo</Form.Label>
                                    <Form.Select
                                        required
                                        className="input-glass-solid py-3 text-main"
                                        value={formType === 'familiar' ? formData.tipo_vinculo_id : formData.tipo_id}
                                        onChange={e => setFormData(formType === 'familiar' ? { ...formData, tipo_vinculo_id: Number(e.target.value) } : { ...formData, tipo_id: Number(e.target.value) })}
                                    >
                                        <option value="">{formType === 'familiar' ? 'Seleccione Familia...' : 'Seleccione Poder...'}</option>
                                        {tiposVinculo
                                            .filter(v => (v.grupo || '').includes(formType))
                                            .map(t => (
                                                <option key={t.id} value={t.id}>{t.nombre}</option>
                                            ))
                                        }
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Tipo Documento</Form.Label>
                                    <Form.Select
                                        className="input-glass-solid py-3 text-main"
                                        value={formData.tipo_doc}
                                        onChange={e => setFormData({ ...formData, tipo_doc: e.target.value })}
                                    >
                                        <option value="c">Cédula</option>
                                        <option value="r">RUC</option>
                                        <option value="p">Pasaporte</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            <Col md={8}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Número de Identificación</Form.Label>
                                    <Form.Control
                                        required
                                        className="input-glass-solid py-3 font-monospace text-main"
                                        placeholder="Ingrese número de identificación..."
                                        value={formType === 'familiar' ? formData.num_doc : formData.identificacion}
                                        onChange={e => setFormData(formType === 'familiar' ? { ...formData, num_doc: e.target.value } : { ...formData, identificacion: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>

                            {formType === 'representante' && (
                                <Col md={12}>
                                    <div className="p-3 bg-glass rounded-3 border border-main-opacity">
                                        <Form.Check
                                            type="switch"
                                            id="poder-firmado"
                                            label="Documento físico verificado (Poder Notariado / Firmado)"
                                            className="text-main fw-bold"
                                            checked={formData.poder}
                                            onChange={e => setFormData({ ...formData, poder: e.target.checked })}
                                        />
                                    </div>
                                </Col>
                            )}
                        </Row>
                    </Modal.Body>
                    <Modal.Footer className="border-top border-main-opacity p-3">
                        <Button variant="outline-secondary" onClick={() => setShowModal(false)} className="px-4 py-2 border-0 text-dim opacity-75">
                            CANCELAR
                        </Button>
                        <Button variant={isEditing ? "primary" : "success"} type="submit" className="px-5 py-2 fw-bold rounded-3 shadow-lg" disabled={saving}>
                            {saving ? <Spinner animation="border" size="sm" className="me-2" /> : isEditing ? 'ACTUALIZAR DATOS' : 'GUARDAR VÍNCULO'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default Familiares_Page;
