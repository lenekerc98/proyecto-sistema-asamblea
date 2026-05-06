import React, { useState } from 'react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';
import { Search, History } from 'lucide-react';
import type { Accionista, AsistenciaCreate } from '../../services/accionistas.service';

interface AsistenciaRegistroModalProps {
    show: boolean;
    onHide: () => void;
    onConfirm: (form: AsistenciaCreate) => void;
    selectedAccionista: Accionista | null;
    accionistas: Accionista[];
}

export const AsistenciaRegistroModal: React.FC<AsistenciaRegistroModalProps> = ({
    show, onHide, onConfirm, selectedAccionista, accionistas
}) => {
    const [busquedaRepresentados, setBusquedaRepresentados] = useState('');
    const [formAsis, setFormAsis] = useState<AsistenciaCreate>({
        asistio: true,
        fuera_de_quorum: false,
        asistente_identificacion: '',
        asistente_nombre: '',
        es_titular: true,
        observaciones: '',
        numeros_accionista: []
    });

    const capitalizeWords = (str: string) => {
        return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    const handleTitularToggle = (isTitular: boolean) => {
        if (isTitular && selectedAccionista) {
            setFormAsis({
                ...formAsis,
                es_titular: true,
                asistente_nombre: selectedAccionista.nombre_titular,
                asistente_identificacion: selectedAccionista.num_doc || ''
            });
        } else {
            setFormAsis({
                ...formAsis,
                es_titular: false,
                asistente_nombre: '',
                asistente_identificacion: ''
            });
        }
    };

    // Al abrir el modal por primera vez con un seleccionado
    React.useEffect(() => {
        if (show && selectedAccionista) {
            handleTitularToggle(true);
        }
    }, [show, selectedAccionista]);

    return (
        <Modal show={show} onHide={onHide} centered size="lg" contentClassName="modal-glass-content">
            <Modal.Header closeButton closeVariant="white" className="border-bottom-glass">
                <Modal.Title className="text-main d-flex align-items-center gap-2">
                    <History className="text-success" /> Registro de Entrada
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={(e) => { e.preventDefault(); onConfirm(formAsis); }}>
                <Modal.Body className="p-4">
                    <div className="bg-primary bg-opacity-10 p-3 rounded-3 border border-primary border-opacity-20 mb-4">
                        <div className="text-dim small text-uppercase fw-bold mb-1">Accionista Principal</div>
                        <div className="h5 text-main mb-0">{selectedAccionista?.nombre_titular}</div>
                        <div className="small text-primary fw-bold mt-1">
                            {selectedAccionista?.total_acciones?.toLocaleString()} Acciones ({selectedAccionista?.porcentaje_base}%)
                        </div>
                    </div>

                    <div className="d-flex gap-3 mb-4">
                        <Button 
                            variant={formAsis.es_titular ? "primary" : "outline-primary"} 
                            className="flex-grow-1 py-3 border-glass"
                            onClick={() => handleTitularToggle(true)}
                        >
                            Asiste el Titular
                        </Button>
                        <Button 
                            variant={!formAsis.es_titular ? "warning" : "outline-warning"} 
                            className="flex-grow-1 py-3 border-glass"
                            onClick={() => handleTitularToggle(false)}
                        >
                            Asiste un Apoderado
                        </Button>
                    </div>

                    <Row className="g-3">
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="small text-dim text-uppercase fw-bold">Nombre de la Persona en Sala</Form.Label>
                                <Form.Control
                                    type="text"
                                    className="input-glass-solid"
                                    value={formAsis.asistente_nombre}
                                    onChange={e => setFormAsis({ ...formAsis, asistente_nombre: capitalizeWords(e.target.value) })}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="small text-dim text-uppercase fw-bold">Identificación</Form.Label>
                                <Form.Control
                                    type="text"
                                    className="input-glass-solid"
                                    value={formAsis.asistente_identificacion}
                                    onChange={e => setFormAsis({ ...formAsis, asistente_identificacion: e.target.value })}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="small text-dim text-uppercase fw-bold">
                                    Representar además a (Opcional)
                                </Form.Label>

                                <div className="position-relative mb-2">
                                    <Search className="position-absolute top-50 start-0 translate-middle-y ms-2 text-dim" size={14} />
                                    <Form.Control
                                        type="text"
                                        placeholder="Buscar accionista..."
                                        className="input-glass-solid ps-4"
                                        style={{ fontSize: '0.8rem' }}
                                        value={busquedaRepresentados}
                                        onChange={e => setBusquedaRepresentados(e.target.value)}
                                    />
                                </div>

                                <div className="input-glass-solid p-2" style={{ maxHeight: '120px', overflowY: 'auto' }}>
                                    {accionistas
                                        .filter(a =>
                                            a.id !== selectedAccionista?.id &&
                                            (!a.asistencias || a.asistencias.length === 0) &&
                                            (a.nombre_titular.toLowerCase().includes(busquedaRepresentados.toLowerCase()) ||
                                                a.num_doc?.includes(busquedaRepresentados))
                                        )
                                        .map(a => (
                                            <Form.Check
                                                key={a.id}
                                                type="checkbox"
                                                id={`check-${a.id}`}
                                                label={`${a.nombre_titular} (${a.total_acciones} accs.)`}
                                                checked={formAsis.numeros_accionista?.includes(a.numero_accionista) || false}
                                                onChange={e => {
                                                    const checked = e.target.checked;
                                                    const current = formAsis.numeros_accionista || [];
                                                    if (checked) {
                                                        setFormAsis({ ...formAsis, numeros_accionista: [...current, a.numero_accionista] });
                                                    } else {
                                                        setFormAsis({ ...formAsis, numeros_accionista: current.filter(n => n !== a.numero_accionista) });
                                                    }
                                                }}
                                                className="mb-1 text-main small"
                                            />
                                        ))}
                                </div>
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="small text-dim text-uppercase fw-bold">Observaciones</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={2}
                                    className="input-glass-solid"
                                    value={formAsis.observaciones}
                                    onChange={e => setFormAsis({ ...formAsis, observaciones: e.target.value })}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={12}>
                            <Form.Check
                                type="switch"
                                label={<span className="text-dim">Fuera de Quórum</span>}
                                checked={formAsis.fuera_de_quorum}
                                onChange={e => setFormAsis({ ...formAsis, fuera_de_quorum: e.target.checked })}
                            />
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer className="border-top-glass">
                    <Button variant="outline-light" onClick={onHide} className="border-glass text-main">Cancelar</Button>
                    <Button variant="primary" type="submit" style={{ backgroundColor: '#10b981' }}>Confirmar Entrada</Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};
