import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Button, Spinner, Badge, Modal, Form, Row, Col } from 'react-bootstrap';
import { Plus, Edit2, Trash2, Info, Tag } from 'lucide-react';
import { listarTiposVinculo, crearTipoVinculo, actualizarTipoVinculo, eliminarTipoVinculo } from '../../services/roles.service';
import type { TipoVinculo } from '../../services/roles.service';
import Swal from 'sweetalert2';

export const TiposVinculo_Page: React.FC = () => {
    const [tipos, setTipos] = useState<TipoVinculo[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        nombre: '',
        abreviatura: '',
        descripcion: '',
        grupo: 'familiar'
    });

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        setLoading(true);
        try {
            const data = await listarTiposVinculo();
            setTipos(data);
        } catch (error) {
            console.error('Error cargando tipos de vínculo:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (tipo: TipoVinculo) => {
        setIsEditing(true);
        setEditId(tipo.id);
        setFormData({
            nombre: tipo.nombre,
            abreviatura: tipo.abreviatura || '',
            descripcion: tipo.descripcion || '',
            grupo: tipo.grupo || 'familiar'
        });
        setShowModal(true);
    };

    const handleDelete = async (tipo: TipoVinculo) => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: `Se eliminará el tipo "${tipo.nombre}". Asegúrate de que no haya accionistas usándolo.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            background: 'var(--bg-card-solid)',
            color: 'var(--text-main)'
        });

        if (result.isConfirmed) {
            try {
                await eliminarTipoVinculo(tipo.id);
                Swal.fire({
                    title: 'Eliminado',
                    icon: 'success',
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)',
                    timer: 2000,
                    showConfirmButton: false
                });
                cargarDatos();
            } catch (error: any) {
                Swal.fire({
                    title: 'Error',
                    text: error.response?.data?.detail || 'No se pudo eliminar el tipo de vínculo.',
                    icon: 'error',
                    background: 'var(--bg-card-solid)',
                    color: 'var(--text-main)'
                });
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (isEditing && editId) {
                await actualizarTipoVinculo(editId, formData);
            } else {
                await crearTipoVinculo(formData as any);
            }
            
            Swal.fire({
                title: '¡Éxito!',
                text: 'Configuración guardada correctamente.',
                icon: 'success',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)',
                timer: 2000,
                showConfirmButton: false
            });
            setShowModal(false);
            cargarDatos();
        } catch (error: any) {
            Swal.fire({
                title: 'Error',
                text: error.response?.data?.detail || 'Error al guardar los datos.',
                icon: 'error',
                background: 'var(--bg-card-solid)',
                color: 'var(--text-main)'
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Container fluid className="px-4 py-4 min-vh-100">
            <header className="mb-4 d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center gap-3">
                    <div className="bg-primary bg-opacity-10 p-3 rounded-circle text-primary shadow-sm" style={{ width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Tag size={32} />
                    </div>
                    <div>
                        <h1 className="h3 fw-bold text-main mb-0">Tipos de Vínculos</h1>
                        <p className="text-dim mb-0 opacity-75">Configuración de categorías (Herederos, Apoderados, Familiares).</p>
                    </div>
                </div>
                <Button 
                    variant="success" 
                    className="px-4 py-2 rounded-3 fw-bold d-flex align-items-center gap-2 shadow-sm hover-scale"
                    onClick={() => {
                        setIsEditing(false);
                        setEditId(null);
                        setFormData({ nombre: '', abreviatura: '', descripcion: '', grupo: 'familiar' });
                        setShowModal(true);
                    }}
                >
                    <Plus size={20} /> AÑADIR VÍNCULO
                </Button>
            </header>

            <Card className="bg-glass border-glass rounded-4 shadow-lg overflow-hidden">
                <div className="table-responsive">
                    <Table hover className="glass-table mb-0 align-middle">
                        <thead>
                            <tr>
                                <th className="ps-4" style={{ width: '80px' }}>ID</th>
                                <th>NOMBRE DEL VÍNCULO</th>
                                <th style={{ width: '120px' }}>ABREV.</th>
                                <th>CATEGORÍA</th>
                                <th>DESCRIPCIÓN</th>
                                <th className="text-end pe-4" style={{ width: '150px' }}>ACCIONES</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-5">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-2 text-dim">Cargando catálogo...</p>
                                    </td>
                                </tr>
                            ) : tipos.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-5 text-dim fst-italic">No hay tipos de vínculos configurados.</td>
                                </tr>
                            ) : tipos.map((tipo) => (
                                <tr key={tipo.id}>
                                    <td className="ps-4 fw-bold text-dim">#{tipo.id}</td>
                                    <td>
                                        <span className="fw-bold text-main fs-5" style={{ color: 'var(--primary-accent)' }}>{tipo.nombre}</span>
                                    </td>
                                    <td>
                                        <Badge bg="secondary" className="bg-opacity-25 text-dim px-3 py-2 rounded-pill font-monospace">
                                            {tipo.abreviatura || 'N/A'}
                                        </Badge>
                                    </td>
                                    <td>
                                        {(tipo.grupo || '').split(',').map(g => (
                                            <Badge 
                                                key={g}
                                                bg={g.trim() === 'familiar' ? 'success' : 'info'} 
                                                className={`me-2 bg-opacity-10 text-${g.trim() === 'familiar' ? 'success' : 'info'} border border-${g.trim() === 'familiar' ? 'success' : 'info'} border-opacity-25 px-3 py-2 rounded-pill text-uppercase`}
                                                style={{ fontSize: '0.7rem', letterSpacing: '1px' }}
                                            >
                                                {g.trim() === 'familiar' ? 'Familiares' : 'Representantes'}
                                            </Badge>
                                        ))}
                                    </td>
                                    <td className="text-dim small italic">
                                        {tipo.descripcion || 'Sin descripción'}
                                    </td>
                                    <td className="text-end pe-4">
                                        <div className="d-flex justify-content-end gap-2">
                                            <Button 
                                                variant="light" 
                                                size="sm" 
                                                className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                onClick={() => handleEdit(tipo)}
                                            >
                                                <Edit2 size={16} className="text-primary" />
                                            </Button>
                                            <Button 
                                                variant="light" 
                                                size="sm" 
                                                className="rounded-circle p-2 shadow-sm border border-main-opacity"
                                                onClick={() => handleDelete(tipo)}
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

            {/* MODAL CONFIGURACIÓN */}
            <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg" contentClassName="bg-glass-heavy border-glass rounded-4 shadow-2xl">
                <Modal.Header closeButton closeVariant="white" className="border-bottom border-main-opacity">
                    <Modal.Title className="text-main fw-bold">
                        {isEditing ? 'EDITAR VÍNCULO' : 'NUEVO VÍNCULO'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="p-4">
                        <Row className="g-4">
                            <Col md={8}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Nombre Completo</Form.Label>
                                    <Form.Control
                                        required
                                        type="text"
                                        placeholder="Ej: Heredero Universal, Primo, etc."
                                        className="input-glass-solid py-3 text-main"
                                        value={formData.nombre}
                                        onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Abreviatura</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Ej: HE, P"
                                        className="input-glass-solid py-3 font-monospace text-main"
                                        maxLength={10}
                                        value={formData.abreviatura}
                                        onChange={e => setFormData({ ...formData, abreviatura: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Categoría Principal</Form.Label>
                                    <Form.Select
                                        className="input-glass-solid py-3 text-main"
                                        value={formData.grupo}
                                        onChange={e => setFormData({ ...formData, grupo: e.target.value })}
                                    >
                                        <option value="familiar">Herederos / Familiares</option>
                                        <option value="representante">Apoderados / Representantes</option>
                                        <option value="familiar,representante">Ambos (Doble Uso)</option>
                                    </Form.Select>
                                </Form.Group>
                                <Form.Text className="text-dim opacity-50 small mt-2 d-block">
                                    Determina en qué lista aparecerá este tipo de vínculo al registrarlo.
                                </Form.Text>
                            </Col>
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label className="text-dim small fw-bold text-uppercase letter-spacing-1">Breve Descripción</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        placeholder="Opcional. Explique brevemente este tipo de relación..."
                                        className="input-glass-solid py-3 text-main"
                                        value={formData.descripcion}
                                        onChange={e => setFormData({ ...formData, descripcion: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        
                        <div className="mt-4 p-3 bg-info bg-opacity-10 border border-info border-opacity-25 rounded-3 d-flex gap-3 align-items-center">
                            <Info size={24} className="text-info" />
                            <p className="text-dim small mb-0">Al añadir un tipo de vínculo, este aparecerá inmediatamente en los selectores de "Familiares" y "Representantes" según la categoría elegida.</p>
                        </div>
                    </Modal.Body>
                    <Modal.Footer className="border-top border-main-opacity p-3">
                        <Button variant="outline-secondary" onClick={() => setShowModal(false)} className="px-4 py-2 opacity-75 text-main bg-transparent border-0">
                            CANCELAR
                        </Button>
                        <Button variant="primary" type="submit" className="px-5 py-2 fw-bold rounded-3 shadow-lg" disabled={saving}>
                            {saving ? <Spinner animation="border" size="sm" /> : isEditing ? 'GUARDAR CAMBIOS' : 'CREAR VÍNCULO'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default TiposVinculo_Page;
