import React from 'react';
import { Modal, Form, Button } from 'react-bootstrap';
import { Edit2 } from 'lucide-react';

interface AsistenteEditModalProps {
    show: boolean;
    onHide: () => void;
    onSave: (oldId: string, newId: string, newNombre: string) => void;
    asistente: { oldId: string; newId: string; newNombre: string };
    setAsistente: (data: { oldId: string; newId: string; newNombre: string }) => void;
}

export const AsistenteEditModal: React.FC<AsistenteEditModalProps> = ({
    show, onHide, onSave, asistente, setAsistente
}) => {
    return (
        <Modal show={show} onHide={onHide} centered contentClassName="modal-glass-content">
            <Modal.Header closeButton closeVariant="white" className="border-bottom-glass">
                <Modal.Title className="text-main d-flex align-items-center gap-2">
                    <Edit2 className="text-primary" /> Editar Asistente Físico
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={(e) => { e.preventDefault(); onSave(asistente.oldId, asistente.newId, asistente.newNombre); }}>
                <Modal.Body className="p-4">
                    <Form.Group className="mb-3">
                        <Form.Label className="small text-dim text-uppercase fw-bold">Nueva Identificación</Form.Label>
                        <Form.Control
                            type="text"
                            className="input-glass-solid"
                            value={asistente.newId}
                            onChange={e => setAsistente({ ...asistente, newId: e.target.value })}
                            required
                        />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label className="small text-dim text-uppercase fw-bold">Nuevo Nombre</Form.Label>
                        <Form.Control
                            type="text"
                            className="input-glass-solid"
                            value={asistente.newNombre}
                            onChange={e => setAsistente({ ...asistente, newNombre: e.target.value })}
                            required
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer className="border-top-glass">
                    <Button variant="outline-light" onClick={onHide} className="border-glass text-main">Cancelar</Button>
                    <Button variant="primary" type="submit" style={{ backgroundColor: '#3b82f6' }}>Actualizar</Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};
