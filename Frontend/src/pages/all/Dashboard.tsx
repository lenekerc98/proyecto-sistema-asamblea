import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MENU_STRUCTURE } from '../../config/menu.config';

interface DashboardProps {
    user: any;
    onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
    const navigate = useNavigate();

    // Reutilizamos la lógica de filtrado del Sidebar
    const navItems = useMemo(() => {
        const getRoleName = (u: any) => {
            if (!u) return 'user';
            const data = u.user || u;
            if (typeof data.rol === 'string') return data.rol.toLowerCase();

            const roleId = data.rol_id;
            const roleMap: Record<string, string> = {
                "0": 'admin',
                "1": 'registro',
                "2": 'user',
                "3": 'accionistas'
            };
            return roleMap[String(roleId)] || 'user';
        };

        const roleName = getRoleName(user);
        const rolInfo = user?.rol;

        // Si es admin (no debería llegar aquí, pero por si acaso) renderiza todo
        if (roleName === 'admin') return MENU_STRUCTURE;

        if (!rolInfo) return [];

        return MENU_STRUCTURE
            .filter(item => {
                // Si el item padre no requiere ser el "key" directo, basta con que tenga acceso a un hijo
                const hasPermission = !!(rolInfo.permisos?.[item.key] ||
                    (item.key === 'permiso_proyector' && rolInfo.permiso_proyector) ||
                    (item.key === 'permiso_votar' && rolInfo.permiso_votar));
                return hasPermission;
            })
            .map(item => {
                let defaultPath = item.path;
                // Si no tiene ruta base, tomar la ruta del primer hijo autorizado
                if (!defaultPath && item.subItems) {
                    const firstAllowedChild = item.subItems.find(sub => 
                        !!(rolInfo.permisos?.[sub.key] || 
                          (sub.key === 'permiso_proyector' && rolInfo.permiso_proyector) ||
                          (sub.key === 'permiso_votar' && rolInfo.permiso_votar))
                    );
                    if (firstAllowedChild) {
                        defaultPath = firstAllowedChild.path;
                    } else {
                        // Si el padre fue marcado pero ningún hijo específico, tomar el primer path por defecto
                        defaultPath = item.subItems[0].path; 
                    }
                }

                return {
                    ...item,
                    path: defaultPath
                };
            })
            // Excluir Mi Perfil y Dashboard del grid de tarjetas para no ser redundante
            .filter(item => item.key !== 'perfil' && item.key !== 'dashboard');
    }, [user]);

    // Paleta de colores iterativa para tarjetas
    const systemColors = ['primary', 'success', 'warning', 'info', 'danger'];

    return (
        <div className="dashboard-simple animate-fade-in min-vh-100 bg-surface">
            <nav className="navbar navbar-expand-lg border-bottom border-main-opacity bg-glass px-4 py-3">
                <div className="container-fluid d-flex justify-content-between align-items-center">
                    <h2 className="navbar-brand h4 fw-bold m-0 text-main">Panel Asamblea 2026</h2>
                    <div className="d-flex align-items-center gap-3">
                        <div className="text-end d-none d-sm-block">
                            <p className="m-0 text-main small fw-bold">{user.nombres} {user.apellidos}</p>
                            <p className="m-0 text-dim extra-small">{user.email}</p>
                        </div>
                        <button
                            onClick={() => {
                                onLogout();
                            }}
                            className="btn btn-outline-danger btn-sm fw-bold px-3 py-2 rounded-pill shadow-sm hover-scale"
                        >
                            Cerrar Sesión
                        </button>
                    </div>
                </div>
            </nav>

            <main className="container-fluid p-4 p-md-5">
                <div className="card bg-glass border-glass p-0 rounded-4 shadow-lg overflow-hidden mb-4">
                    <div className="bg-primary bg-opacity-10 p-4 border-bottom border-primary border-opacity-10 d-flex justify-content-between align-items-center">
                        <div className="col-lg-8">
                            <span className="badge bg-primary text-uppercase mb-2">MODO USUARIO</span>
                            <h1 className="h3 fw-bold mb-2 text-main">¡Hola de nuevo, {user.nombres}!</h1>
                            <p className="text-dim mb-0">Selecciona el módulo en el que deseas trabajar.</p>
                        </div>
                    </div>
                </div>

                {navItems.length === 0 ? (
                    <div className="text-center py-5">
                        <p className="text-dim lead mb-0">No tienes módulos asignados. Contacta al administrador.</p>
                    </div>
                ) : (
                    <div className="row g-4 mt-2">
                        {navItems.map((item, index) => {
                            const color = systemColors[index % systemColors.length];
                            return (
                                <div key={item.key} className="col-sm-6 col-md-4 col-lg-3">
                                    <div 
                                        className="card h-100 bg-glass border-glass p-4 rounded-4 shadow-sm text-center hover-scale transition-all pointer position-relative overflow-hidden"
                                        onClick={() => {
                                            if (item.path) {
                                                navigate(item.path);
                                            }
                                        }}
                                    >
                                        <div className={`position-absolute top-0 start-0 w-100 bg-${color}`} style={{ height: '4px', opacity: 0.8 }}></div>
                                        <div className={`p-3 bg-${color} bg-opacity-10 rounded-circle d-inline-block mx-auto mb-3 border border-${color} border-opacity-25 text-${color}`}>
                                            {item.icon}
                                        </div>
                                        <h3 className="h6 fw-bold mb-1 text-main">{item.title}</h3>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
};
