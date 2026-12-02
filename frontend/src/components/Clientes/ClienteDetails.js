import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, PencilIcon, PhoneIcon, EnvelopeIcon, MapPinIcon,
  BuildingOfficeIcon, CalendarIcon, IdentificationIcon, CurrencyDollarIcon,
  BriefcaseIcon, CheckCircleIcon, XCircleIcon, SparklesIcon, ClockIcon,
  RocketLaunchIcon, UserCircleIcon, XMarkIcon, BanknotesIcon, GiftIcon,
  DocumentTextIcon, ChartBarIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import PrestamoForm from '../Prestamos/PrestamoForm';
import RegistrarPagoModal from '../Pagos/RegistrarPagoModal';

const formatMonto = (valor) => {
  if (!valor && valor !== 0) return 'RD$ 0';
  return `RD$ ${Number(valor).toLocaleString('es-DO')}`;
};

const InfoRow = ({ label, value, icon: Icon }) => {
  const { theme } = useTheme();
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start space-x-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0">
      <div className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
        <Icon className="h-4 w-4 text-red-600" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
        <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'} mt-0.5 break-words`}>{value}</p>
      </div>
    </div>
  );
};

const StatusBadge = ({ activo }) => (
  <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${activo ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
    {activo ? <CheckCircleIcon className="h-4 w-4 mr-1.5" /> : <XCircleIcon className="h-4 w-4 mr-1.5" />}
    {activo ? 'Activo' : 'Inactivo'}
  </div>
);

const Section = ({ title, icon: Icon, children }) => {
  const { theme } = useTheme();
  return (
    <div className={`rounded-xl border-2 border-red-600/20 overflow-hidden ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
      <div className={`px-4 py-3 border-b ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-gradient-to-br from-red-600 to-red-800 rounded-lg">
            <Icon className="h-4 w-4 text-white" />
          </div>
          <h3 className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
        </div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
};

// ============================================
// MODAL: HISTORIAL DE PRÉSTAMOS (SECUNDARIO)
// ============================================
const ModalHistorialPrestamos = ({ cliente, onClose }) => {
  const { theme } = useTheme();
  const [prestamos, setPrestamos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await api.get(`/clientes/${cliente.id}/prestamos`);
        if (res.success) setPrestamos(res.data || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    cargar();
  }, [cliente.id]);

  const activos = prestamos.filter(p => p.estado === 'activo');
  const completados = prestamos.filter(p => p.estado === 'completado');

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className={`rounded-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
        <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'} flex justify-between items-center`}>
          <h3 className="text-lg font-bold flex items-center">
            <ClockIcon className="h-5 w-5 mr-2 text-red-600" />
            Historial de Préstamos
          </h3>
          <button onClick={onClose} className={`p-2 rounded-lg ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}>
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        
        <div className="p-4 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <p className="text-center text-gray-500 py-8">Cargando...</p>
          ) : (
            <>
              <div>
                <h4 className={`text-sm font-semibold mb-3 flex items-center text-green-600 dark:text-green-400`}>
                  <CheckCircleIcon className="h-4 w-4 mr-1" /> Activos ({activos.length})
                </h4>
                {activos.length === 0 ? (
                  <p className="text-xs text-gray-500 mb-4">No hay préstamos activos.</p>
                ) : (
                  <div className="space-y-2 mb-4">
                    {activos.map(p => (
                      <div key={p.id} className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm font-bold">{formatMonto(p.capitalRestante)} <span className="text-xs font-normal text-gray-500">restante</span></p>
                            <p className="text-xs text-gray-500">{p.id} · {p.frecuencia} · {p.interesPercent}%</p>
                          </div>
                          <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-md">Próximo: {p.fechaProximoPago || 'N/A'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className={`text-sm font-semibold mb-3 flex items-center text-blue-600 dark:text-blue-400`}>
                  <CheckCircleIcon className="h-4 w-4 mr-1" /> Completados ({completados.length})
                </h4>
                {completados.length === 0 ? (
                  <p className="text-xs text-gray-500">No hay préstamos completados.</p>
                ) : (
                  <div className="space-y-2">
                    {completados.map(p => (
                      <div key={p.id} className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm font-bold">{formatMonto(p.montoPrestado)}</p>
                            <p className="text-xs text-gray-500">{p.id} · {p.fechaPrestamo}</p>
                          </div>
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-md">Pagado</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================
// MODAL: NUEVO PRÉSTAMO (LAYOUT MEJORADO)
// ============================================
const ModalNuevoPrestamo = ({ cliente, onClose, onCreado }) => {
  const { theme } = useTheme();
  const [showHistorialModal, setShowHistorialModal] = useState(false);
  const [resumen, setResumen] = useState({ activos: 0, completados: 0 });

  // Cargar resumen rápido para el panel lateral
  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await api.get(`/clientes/${cliente.id}/prestamos`);
        if (res.success) {
          const p = res.data || [];
          setResumen({
            activos: p.filter(x => x.estado === 'activo').length,
            completados: p.filter(x => x.estado === 'completado').length
          });
        }
      } catch (e) { console.error(e); }
    };
    cargar();
  }, [cliente.id]);

  const handleSave = async (data) => {
    try {
      await api.post('/prestamos', { ...data, clienteID: cliente.id, clienteNombre: cliente.nombre });
      onCreado();
      onClose();
    } catch (e) { alert('Error: ' + e.message); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xl" onClick={onClose}>
      <div className="relative w-full max-w-7xl max-h-[95vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className={`rounded-2xl shadow-2xl border-2 border-red-600/30 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} overflow-hidden flex flex-col max-h-[95vh]`}>
          
          {/* Header */}
          <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'} flex justify-between items-center flex-shrink-0`}>
            <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Nuevo Préstamo para {cliente.nombre}
            </h3>
            <button onClick={onClose} className={`p-2 rounded-lg ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-0">
              {/* Formulario Principal (75% ancho en desktop) */}
              <div className="lg:col-span-3 p-4 sm:p-6 border-r border-gray-200 dark:border-gray-700">
                <PrestamoForm
                  prestamo={null}
                  clientes={[cliente]}
                  clienteFijo={cliente}
                  onSave={handleSave}
                  onCancel={onClose}
                  error={null}
                />
              </div>

              {/* Panel Lateral Compacto (25% ancho en desktop) */}
              <div className={`p-4 sm:p-6 ${theme === 'dark' ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
                <h4 className={`text-sm font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Resumen del Cliente
                </h4>
                
                {/* Tarjetas de conteo */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-green-800 bg-green-900/20' : 'border-green-200 bg-green-50'}`}>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium">Activos</p>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-300">{resumen.activos}</p>
                  </div>
                  <div className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-blue-800 bg-blue-900/20' : 'border-blue-200 bg-blue-50'}`}>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Completados</p>
                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{resumen.completados}</p>
                  </div>
                </div>

                {/* Botón para abrir historial */}
                <button
                  onClick={() => setShowHistorialModal(true)}
                  className={`w-full py-3 rounded-lg font-medium shadow-md transition-all flex items-center justify-center space-x-2 ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                      : 'bg-white text-gray-700 border-2 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <DocumentTextIcon className="h-5 w-5" />
                  <span>Ver Historial Completo</span>
                </button>

                <div className={`mt-6 p-4 rounded-lg border ${theme === 'dark' ? 'border-yellow-800 bg-yellow-900/20' : 'border-yellow-200 bg-yellow-50'}`}>
                  <p className="text-xs text-yellow-700 dark:text-yellow-300 leading-relaxed">
                    <strong>Nota:</strong> El cliente seleccionado está fijado para este préstamo. Para cambiar de cliente, cierre este modal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Historial (Se abre encima) */}
      {showHistorialModal && (
        <ModalHistorialPrestamos cliente={cliente} onClose={() => setShowHistorialModal(false)} />
      )}
    </div>
  );
};

// ============================================
// MODAL: REGISTRAR PAGO
// ============================================
const ModalRegistrarPago = ({ cliente, onClose, onPagoRegistrado }) => {
  const { theme } = useTheme();
  const [prestamosActivos, setPrestamosActivos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await api.get(`/clientes/${cliente.id}/prestamos`);
        if (res.success) {
          setPrestamosActivos((res.data || []).filter(p => p.estado === 'activo'));
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    cargar();
  }, [cliente.id]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" onClick={onClose}>
        <div className={`p-6 rounded-xl ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
          <p>Cargando préstamos...</p>
        </div>
      </div>
    );
  }

  if (prestamosActivos.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={onClose}>
        <div className={`p-6 rounded-xl max-w-md ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
          <p className="text-center mb-4">Este cliente no tiene préstamos activos.</p>
          <button onClick={onClose} className="w-full py-2 bg-red-600 text-white rounded-lg">Cerrar</button>
        </div>
      </div>
    );
  }

  return (
    <RegistrarPagoModal
      prestamos={prestamosActivos}
      prestamoPreseleccionado={prestamosActivos.length === 1 ? prestamosActivos[0].id : null}
      onClose={onClose}
      onPagoRegistrado={() => { onPagoRegistrado(); onClose(); }}
    />
  );
};

// ============================================
// MODAL: VER HISTORIAL (GLOBAL DEL CLIENTE)
// ============================================
const ModalVerHistorial = ({ cliente, onClose }) => {
  const { theme } = useTheme();
  const [tab, setTab] = useState('prestamos');
  const [prestamos, setPrestamos] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detallePrestamo, setDetallePrestamo] = useState(null);
  const [detallePago, setDetallePago] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const [pRes, pagRes, rRes] = await Promise.all([
          api.get(`/clientes/${cliente.id}/prestamos`),
          api.get(`/clientes/${cliente.id}/pagos`),
          api.get(`/clientes/${cliente.id}/resumen`)
        ]);
        if (pRes.success) setPrestamos(pRes.data || []);
        if (pagRes.success) setPagos(pagRes.data || []);
        if (rRes.success) setResumen(rRes.data);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    cargar();
  }, [cliente.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl" onClick={onClose}>
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className={`rounded-2xl shadow-2xl border-2 border-red-600/30 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} overflow-hidden flex flex-col max-h-[90vh]`}>
          <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'} flex justify-between items-center`}>
            <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Historial de {cliente.nombre}
            </h3>
            <button onClick={onClose} className={`p-2 rounded-lg ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className={`flex border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
            {['prestamos', 'pagos', 'resumen'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'border-b-2 border-red-600 text-red-600' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {t}
              </button>
            ))}
          </div>

          <div className="p-4 overflow-y-auto flex-1">
            {loading ? (
              <p className="text-center text-gray-500 py-8">Cargando...</p>
            ) : (
              <>
                {tab === 'prestamos' && (
                  <div className="space-y-2">
                    {prestamos.length === 0 ? <p className="text-gray-500 text-center py-4">Sin préstamos</p> : prestamos.map(p => (
                      <div key={p.id} className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                            <p className="text-xs text-gray-500">{p.fechaPrestamo} · {p.frecuencia} · {p.interesPercent}%</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">{formatMonto(p.montoPrestado)}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${p.estado === 'activo' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                              {p.estado}
                            </span>
                          </div>
                        </div>
                        <button onClick={() => setDetallePrestamo(p)} className="text-xs text-red-600 mt-2">Ver detalle</button>
                      </div>
                    ))}
                  </div>
                )}

                {tab === 'pagos' && (
                  <div className="space-y-2">
                    {pagos.length === 0 ? <p className="text-gray-500 text-center py-4">Sin pagos</p> : pagos.map(p => (
                      <div key={p.id} className={`p-3 rounded-lg border ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                            <p className="text-xs text-gray-500">{p.fechaPago} · {p.tipoPago || 'normal'}</p>
                          </div>
                          <p className="text-sm font-bold">{formatMonto(p.montoTotal)}</p>
                        </div>
                        <button onClick={() => setDetallePago(p)} className="text-xs text-red-600 mt-2">Ver detalle</button>
                      </div>
                    ))}
                  </div>
                )}

                {tab === 'resumen' && resumen && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Total Préstamos</p>
                      <p className="text-lg font-bold">{resumen.totalPrestamos}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Activos</p>
                      <p className="text-lg font-bold text-green-600">{resumen.prestamosActivos}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Completados</p>
                      <p className="text-lg font-bold text-blue-600">{resumen.prestamosCompletados}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Total Prestado</p>
                      <p className="text-lg font-bold">{formatMonto(resumen.totalPrestado)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Capital Pendiente</p>
                      <p className="text-lg font-bold text-orange-600">{formatMonto(resumen.capitalPendiente)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Total Pagado</p>
                      <p className="text-lg font-bold text-green-600">{formatMonto(resumen.totalPagado)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Interés Pagado</p>
                      <p className="text-lg font-bold">{formatMonto(resumen.totalInteresPagado)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Capital Pagado</p>
                      <p className="text-lg font-bold">{formatMonto(resumen.totalCapitalPagado)}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                      <p className="text-xs text-gray-500">Comisiones</p>
                      <p className="text-lg font-bold text-purple-600">{formatMonto(resumen.comisionesGeneradas)}</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Detalle préstamo */}
        {detallePrestamo && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80" onClick={() => setDetallePrestamo(null)}>
            <div className={`p-6 rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
              <h4 className="text-lg font-bold mb-3">Detalle del Préstamo</h4>
              <pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(detallePrestamo, null, 2)}</pre>
              <button onClick={() => setDetallePrestamo(null)} className="mt-4 w-full py-2 bg-red-600 text-white rounded-lg">Cerrar</button>
            </div>
          </div>
        )}

        {/* Detalle pago */}
        {detallePago && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80" onClick={() => setDetallePago(null)}>
            <div className={`p-6 rounded-xl max-w-lg w-full max-h-[80vh] overflow-y-auto ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`} onClick={(e) => e.stopPropagation()}>
              <h4 className="text-lg font-bold mb-3">Detalle del Pago</h4>
              <pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(detallePago, null, 2)}</pre>
              <button onClick={() => setDetallePago(null)} className="mt-4 w-full py-2 bg-red-600 text-white rounded-lg">Cerrar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const ClienteDetails = ({ cliente, onBack, onEdit }) => {
  const { theme } = useTheme();
  const [modal, setModal] = useState(null);
  const [resumen, setResumen] = useState(null);

  const cargarResumen = async () => {
    try {
      const res = await api.get(`/clientes/${cliente.id}/resumen`);
      if (res.success) setResumen(res.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { cargarResumen(); }, [cliente.id]);

  const formatSueldo = (s) => {
    if (!s || s === 0) return 'No especificado';
    return `RD$ ${Number(s).toLocaleString('es-DO')}`;
  };

  return (
    <div className="space-y-6 p-3 sm:p-4 lg:p-6">
      {/* Header */}
      <div className={`rounded-2xl border-2 border-red-600/20 p-4 sm:p-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-4">
            <button onClick={onBack} className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-gray-700 text-white hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
            <div className="flex items-center space-x-3">
              {cliente.fotoUrl || cliente.foto ? (
                <img src={cliente.fotoUrl || cliente.foto} alt={cliente.nombre} className="h-12 w-12 rounded-xl object-cover border-2 border-red-600/30"
                  onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${cliente.nombre}`; }} />
              ) : (
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-white font-bold text-lg">
                  {cliente.nombre?.charAt(0)}
                </div>
              )}
              <div>
                <h1 className={`text-xl sm:text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{cliente.nombre}</h1>
                <p className="text-xs text-gray-500">{cliente.cedula} · {cliente.celular}</p>
              </div>
            </div>
          </div>
          <button onClick={onEdit} className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-800 text-white rounded-lg text-sm font-medium flex items-center space-x-2">
            <PencilIcon className="h-4 w-4" />
            <span>Editar</span>
          </button>
        </div>

        {/* Botones de acción */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <button onClick={() => setModal('prestamo')} className="p-3 bg-gradient-to-r from-green-600 to-green-800 text-white rounded-lg font-medium flex items-center justify-center space-x-2">
            <CurrencyDollarIcon className="h-5 w-5" />
            <span>Nuevo Préstamo</span>
          </button>
          <button onClick={() => setModal('pago')} className="p-3 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg font-medium flex items-center justify-center space-x-2">
            <CheckCircleIcon className="h-5 w-5" />
            <span>Registrar Pago</span>
          </button>
          <button onClick={() => setModal('historial')} className="p-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-medium flex items-center justify-center space-x-2">
            <ClockIcon className="h-5 w-5" />
            <span>Ver Historial</span>
          </button>
        </div>
      </div>

      {/* Resumen rápido */}
      {resumen && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className={`p-3 rounded-xl border-2 border-red-600/20 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <p className="text-xs text-gray-500">Préstamos Activos</p>
            <p className="text-lg font-bold text-green-600">{resumen.prestamosActivos}</p>
          </div>
          <div className={`p-3 rounded-xl border-2 border-red-600/20 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <p className="text-xs text-gray-500">Capital Pendiente</p>
            <p className="text-lg font-bold text-orange-600">{formatMonto(resumen.capitalPendiente)}</p>
          </div>
          <div className={`p-3 rounded-xl border-2 border-red-600/20 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <p className="text-xs text-gray-500">Total Pagado</p>
            <p className="text-lg font-bold text-blue-600">{formatMonto(resumen.totalPagado)}</p>
          </div>
          <div className={`p-3 rounded-xl border-2 border-red-600/20 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <p className="text-xs text-gray-500">Comisiones</p>
            <p className="text-lg font-bold text-purple-600">{formatMonto(resumen.comisionesGeneradas)}</p>
          </div>
        </div>
      )}

      {/* Grid de secciones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Section title="Información Personal" icon={UserCircleIcon}>
            <InfoRow label="Cédula" value={cliente.cedula} icon={IdentificationIcon} />
            <InfoRow label="Edad" value={cliente.edad ? `${cliente.edad} años` : null} icon={CalendarIcon} />
            <InfoRow label="Fecha de Nacimiento" value={cliente.fechaNacimiento} icon={CalendarIcon} />
            <InfoRow label="Celular" value={cliente.celular} icon={PhoneIcon} />
            <InfoRow label="Email" value={cliente.email} icon={EnvelopeIcon} />
            <InfoRow label="Estado Civil" value={cliente.estadoCivil} icon={UserCircleIcon} />
            <InfoRow label="Ocupación" value={cliente.ocupacion} icon={BriefcaseIcon} />
          </Section>

          <Section title="Información Laboral" icon={BriefcaseIcon}>
            <InfoRow label="Lugar de Trabajo" value={cliente.trabajo || cliente.lugarTrabajo} icon={BuildingOfficeIcon} />
            <InfoRow label="Puesto" value={cliente.puesto || cliente.puestoCliente} icon={BuildingOfficeIcon} />
            <InfoRow label="Sueldo" value={formatSueldo(cliente.sueldo)} icon={CurrencyDollarIcon} />
            <InfoRow label="Fecha de Ingreso" value={cliente.fechaIngreso} icon={CalendarIcon} />
            <InfoRow label="Ingresos Adicionales" value={cliente.ingresosAdicionales ? formatMonto(cliente.ingresosAdicionales) : null} icon={CurrencyDollarIcon} />
            <InfoRow label="Gastos Mensuales" value={cliente.gastosMensuales ? formatMonto(cliente.gastosMensuales) : null} icon={CurrencyDollarIcon} />
          </Section>

          <Section title="Información Bancaria" icon={BanknotesIcon}>
            <InfoRow label="Banco" value={cliente.bancoCliente} icon={BanknotesIcon} />
            <InfoRow label="Número de Cuenta" value={cliente.cuentaCliente} icon={BanknotesIcon} />
            <InfoRow label="Tipo de Cuenta" value={cliente.tipoCuenta} icon={BanknotesIcon} />
          </Section>

          <Section title="Dirección" icon={MapPinIcon}>
            <InfoRow label="Dirección" value={cliente.direccion} icon={MapPinIcon} />
            <InfoRow label="Sector" value={cliente.sector} icon={MapPinIcon} />
            <InfoRow label="Provincia" value={cliente.provincia} icon={MapPinIcon} />
            <InfoRow label="País" value={cliente.pais} icon={MapPinIcon} />
          </Section>

          {cliente.referenciasPersonales?.length > 0 && (
            <Section title="Referencias Personales" icon={UserCircleIcon}>
              {cliente.referenciasPersonales.map((r, i) => (
                <InfoRow key={i} label={`${r.nombre} (${r.parentesco || 'N/A'})`} value={r.telefono} icon={PhoneIcon} />
              ))}
            </Section>
          )}

          {cliente.documentos?.length > 0 && (
            <Section title="Documentos" icon={CheckCircleIcon}>
              {cliente.documentos.map((d, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                  <span className="text-sm">{d.tipo}</span>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm">Ver</a>
                </div>
              ))}
            </Section>
          )}
        </div>

        <div className="space-y-6">
          <Section title="Estado" icon={CheckCircleIcon}>
            <div className="text-center">
              <StatusBadge activo={cliente.activo !== false} />
              <p className="text-xs text-gray-500 mt-3">
                {cliente.activo !== false ? 'El cliente puede recibir nuevos préstamos' : 'El cliente no puede recibir nuevos préstamos'}
              </p>
            </div>
          </Section>

          {cliente.notas && (
            <Section title="Notas" icon={SparklesIcon}>
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{cliente.notas}</p>
            </Section>
          )}

          {cliente.scoreCrediticio && (
            <Section title="Score Crediticio" icon={RocketLaunchIcon}>
              <p className="text-3xl font-bold text-red-600 text-center">{cliente.scoreCrediticio}</p>
            </Section>
          )}
        </div>
      </div>

      {/* Modales */}
      {modal === 'prestamo' && <ModalNuevoPrestamo cliente={cliente} onClose={() => setModal(null)} onCreado={cargarResumen} />}
      {modal === 'pago' && <ModalRegistrarPago cliente={cliente} onClose={() => setModal(null)} onPagoRegistrado={cargarResumen} />}
      {modal === 'historial' && <ModalVerHistorial cliente={cliente} onClose={() => setModal(null)} />}
    </div>
  );
};

export default ClienteDetails;