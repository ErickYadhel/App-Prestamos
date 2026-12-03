import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, PencilIcon, PhoneIcon, EnvelopeIcon, MapPinIcon,
  BuildingOfficeIcon, CalendarIcon, IdentificationIcon, CurrencyDollarIcon,
  BriefcaseIcon, CheckCircleIcon, XCircleIcon, SparklesIcon, ClockIcon,
  RocketLaunchIcon, UserCircleIcon, XMarkIcon, BanknotesIcon, GiftIcon,
  DocumentTextIcon, ChartBarIcon, UserGroupIcon, ShieldCheckIcon,
  CreditCardIcon, ScaleIcon, InformationCircleIcon, ExclamationTriangleIcon,
  ArrowPathIcon, CalculatorIcon, DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import PrestamoForm from '../Prestamos/PrestamoForm';
import RegistrarPagoModal from '../Pagos/RegistrarPagoModal';

// ============================================
// UTILIDADES GENERALES
// ============================================
const formatMonto = (valor) => {
  if (!valor && valor !== 0) return 'RD$ 0';
  return `RD$ ${Number(valor).toLocaleString('es-DO')}`;
};

const formatFechaGeneral = (fecha) => {
  if (!fecha) return 'N/A';
  try {
    const partes = fecha.includes('-') ? fecha.split('-') : null;
    if (partes && partes.length === 3) {
      if (partes[0].length === 4) return `${partes[2]}/${partes[1]}/${partes[0]}`;
      return `${partes[0]}/${partes[1]}/${partes[2]}`;
    }
    return new Date(fecha).toLocaleDateString('es-DO');
  } catch (e) {
    return fecha;
  }
};

const formatFechaLocal = (fechaStr) => {
  if (!fechaStr) return null;
  if (fechaStr.includes('-') && fechaStr.split('-')[0].length === 4) {
    const [year, month, day] = fechaStr.split('-');
    return `${day}-${month}-${year}`;
  }
  return fechaStr;
};

// ============================================
// COMPONENTES UI REUTILIZABLES
// ============================================
const InfoRow = ({
  label,
  value,
  icon: Icon,
  isMono = false,
  isLink = false,
  linkType = '',
  emailSubject = '',
  emailBody = ''
}) => {
  const { theme } = useTheme();
  if (!value && value !== 0) return null;

  let href = '#';
  let openInNewTab = false;

  if (isLink) {
    if (linkType === 'phone') {
      const cleanPhone = String(value).replace(/\D/g, '');
      href = `https://wa.me/1${cleanPhone}`;
      openInNewTab = true;
    } else if (linkType === 'email') {
      const params = new URLSearchParams({
        view: 'cm',
        fs: '1',
        to: String(value).trim(),
      });
      if (emailSubject) params.set('su', emailSubject);
      if (emailBody) params.set('body', emailBody);
      href = `https://mail.google.com/mail/?${params.toString()}`;
      openInNewTab = true;
    }
  }

  const ValueElement = isLink ? 'a' : 'p';
  const valueProps = isLink ? {
    href,
    target: openInNewTab ? '_blank' : '_self',
    rel: openInNewTab ? 'noopener noreferrer' : undefined,
    className: `text-sm sm:text-base font-bold mt-1 break-all leading-tight hover:underline transition-all ${
      linkType === 'phone' ? 'text-green-600 dark:text-green-400' :
      linkType === 'email' ? 'text-blue-600 dark:text-blue-400' :
      theme === 'dark' ? 'text-gray-100' : 'text-gray-900'
    }`
  } : {
    className: `text-sm sm:text-base font-bold mt-1 break-all leading-tight ${isMono ? 'font-mono' : ''} ${
      theme === 'dark' ? 'text-gray-100' : 'text-gray-900'
    }`
  };

  return (
    <div className="flex items-start space-x-4 py-3.5 border-b border-gray-100 dark:border-gray-700/50 last:border-0 group">
      <div className={`p-2.5 rounded-xl transition-all duration-300 flex-shrink-0 group-hover:scale-110 ${
        theme === 'dark' ? 'bg-gray-700/50 group-hover:bg-red-900/30' : 'bg-gray-50 group-hover:bg-red-50'
      }`}>
        <Icon className={`h-5 w-5 transition-colors ${theme === 'dark' ? 'text-gray-400 group-hover:text-red-400' : 'text-gray-500 group-hover:text-red-600'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-[11px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
          {label}
        </p>
        <ValueElement {...valueProps}>
          {value}
        </ValueElement>
      </div>
    </div>
  );
};

const CardSection = ({ title, icon: Icon, children, className = '', delay = 0 }) => {
  const { theme } = useTheme();
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -4, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
      className={`rounded-2xl border transition-all duration-300 flex flex-col ${
        theme === 'dark' ? 'bg-gray-800/80 border-gray-700 hover:border-red-500/30' : 'bg-white border-gray-200 hover:border-red-500/30'
      } shadow-sm ${className}`}
    >
      <div className={`px-5 py-4 border-b flex items-center space-x-3 rounded-t-2xl ${
        theme === 'dark' ? 'border-gray-700 bg-gray-800/50' : 'border-gray-100 bg-gray-50/50'
      }`}>
        <div className="p-1.5 bg-gradient-to-br from-red-500 to-red-700 rounded-lg shadow-sm">
          <Icon className="h-4 w-4 text-white" />
        </div>
        <h3 className={`text-xs font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
          {title}
        </h3>
      </div>
      <div className="p-4 sm:p-5 flex-1">
        {children}
      </div>
    </motion.div>
  );
};

// ============================================
// MODAL: HISTORIAL RÁPIDO DE PRÉSTAMOS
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border ${
          theme === 'dark' ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'
        }`} 
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`p-5 border-b flex justify-between items-center ${
          theme === 'dark' ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'
        }`}>
          <h3 className={`text-lg font-bold flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            <ClockIcon className="h-6 w-6 mr-2 text-red-500" /> Historial de Préstamos
          </h3>
          <button onClick={onClose} className={`p-2 rounded-xl transition-colors ${
            theme === 'dark' ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-200 text-gray-600'
          }`}>
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        
        <div className="p-5 overflow-y-auto flex-1 space-y-8">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
            </div>
          ) : (
            <>
              <div>
                <h4 className="text-sm font-bold mb-4 flex items-center text-green-600 dark:text-green-400">
                  <CheckCircleIcon className="h-5 w-5 mr-2" /> Activos ({activos.length})
                </h4>
                {activos.length === 0 ? (
                  <p className="text-sm text-gray-500 mb-4">No hay préstamos activos.</p>
                ) : (
                  <div className="space-y-3">
                    {activos.map(p => (
                      <div key={p.id} className={`p-4 rounded-2xl border transition-all hover:scale-[1.01] ${
                        theme === 'dark' ? 'border-gray-800 bg-gray-800/50 hover:border-green-500/50' : 'border-gray-200 bg-gray-50 hover:border-green-500/50'
                      }`}>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className={`text-lg font-black ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                              {formatMonto(p.capitalRestante)} <span className="text-sm font-normal text-gray-500">restante</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1 font-medium">{p.id} · {p.frecuencia} · {p.interesPercent}%</p>
                          </div>
                          <span className="text-xs font-bold px-3 py-1.5 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-xl shadow-sm">
                            Próximo: {formatFechaGeneral(p.fechaProximoPago)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-bold mb-4 flex items-center text-blue-600 dark:text-blue-400">
                  <CheckCircleIcon className="h-5 w-5 mr-2" /> Completados ({completados.length})
                </h4>
                {completados.length === 0 ? (
                  <p className="text-sm text-gray-500">No hay préstamos completados.</p>
                ) : (
                  <div className="space-y-3">
                    {completados.map(p => (
                      <div key={p.id} className={`p-4 rounded-2xl border transition-all hover:scale-[1.01] ${
                        theme === 'dark' ? 'border-gray-800 bg-gray-800/50 hover:border-blue-500/50' : 'border-gray-200 bg-gray-50 hover:border-blue-500/50'
                      }`}>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className={`text-lg font-black ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                              {formatMonto(p.montoPrestado)}
                            </p>
                            <p className="text-xs text-gray-500 mt-1 font-medium">{p.id} · {formatFechaGeneral(p.fechaPrestamo)}</p>
                          </div>
                          <span className="text-xs font-bold px-3 py-1.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-xl shadow-sm">
                            Pagado
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// ============================================
// MODAL: NUEVO PRÉSTAMO
// ============================================
const ModalNuevoPrestamo = ({ cliente, onClose, onCreado }) => {
  const { theme } = useTheme();
  const [showHistorialModal, setShowHistorialModal] = useState(false);
  const [resumen, setResumen] = useState({ activos: 0, completados: 0 });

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-[1600px] max-h-[95vh] overflow-hidden" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`rounded-3xl shadow-2xl border-2 border-red-600/30 ${
          theme === 'dark' ? 'bg-gray-900' : 'bg-white'
        } overflow-hidden flex flex-col max-h-[95vh]`}>
          <div className={`p-5 border-b flex justify-between items-center flex-shrink-0 ${
            theme === 'dark' ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-gray-50'
          }`}>
            <h3 className={`text-xl font-black ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Nuevo Préstamo para {cliente.nombre}
            </h3>
            <button onClick={onClose} className={`p-2 rounded-xl transition-colors ${
              theme === 'dark' ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-200 text-gray-600'
            }`}>
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-0">
              <div className="lg:col-span-3 p-4 sm:p-6 border-r border-gray-200 dark:border-gray-800">
                <PrestamoForm
                  prestamo={null}
                  clientes={[cliente]}
                  clienteFijo={cliente}
                  onSave={handleSave}
                  onCancel={onClose}
                  error={null}
                />
              </div>

              <div className={`p-4 sm:p-6 ${theme === 'dark' ? 'bg-gray-900/50' : 'bg-gray-50'}`}>
                <h4 className={`text-xs font-bold uppercase tracking-widest mb-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  Resumen del Cliente
                </h4>
                
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className={`p-4 rounded-2xl border shadow-sm ${
                    theme === 'dark' ? 'border-green-800 bg-green-900/20' : 'border-green-200 bg-green-50'
                  }`}>
                    <p className="text-xs text-green-600 dark:text-green-400 font-bold uppercase">Activos</p>
                    <p className="text-3xl font-black text-green-700 dark:text-green-300 mt-1">{resumen.activos}</p>
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-sm ${
                    theme === 'dark' ? 'border-blue-800 bg-blue-900/20' : 'border-blue-200 bg-blue-50'
                  }`}>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase">Completados</p>
                    <p className="text-3xl font-black text-blue-700 dark:text-blue-300 mt-1">{resumen.completados}</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowHistorialModal(true)}
                  className={`w-full py-3.5 rounded-xl font-bold shadow-sm transition-all hover:scale-[1.02] flex items-center justify-center space-x-2 ${
                    theme === 'dark'
                      ? 'bg-gray-800 text-gray-200 hover:bg-gray-700'
                      : 'bg-white text-gray-700 border-2 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <DocumentTextIcon className="h-5 w-5" />
                  <span>Ver Historial Completo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      {showHistorialModal && <ModalHistorialPrestamos cliente={cliente} onClose={() => setShowHistorialModal(false)} />}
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
        <div className={`p-6 rounded-2xl shadow-2xl flex flex-col items-center ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`}>
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600 mb-4"></div>
          <p className="font-bold">Cargando préstamos...</p>
        </div>
      </div>
    );
  }

  if (prestamosActivos.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
        <motion.div 
          initial={{ scale: 0.9 }} animate={{ scale: 1 }}
          className={`p-8 rounded-3xl max-w-md shadow-2xl text-center ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white'}`} 
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircleIcon className="h-10 w-10 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-xl font-bold mb-2">Sin Préstamos Activos</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Este cliente no tiene préstamos activos para registrar un pago en este momento.</p>
          <button onClick={onClose} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">
            Entendido
          </button>
        </motion.div>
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
// MODAL: VER HISTORIAL GLOBAL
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-[1400px] max-h-[90vh] overflow-hidden" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`rounded-3xl shadow-2xl border-2 border-red-600/30 ${
          theme === 'dark' ? 'bg-gray-900' : 'bg-white'
        } overflow-hidden flex flex-col max-h-[90vh]`}>
          
          <div className={`p-5 border-b flex justify-between items-center ${
            theme === 'dark' ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'
          }`}>
            <h3 className={`text-xl font-black ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Historial de {cliente.nombre}
            </h3>
            <button onClick={onClose} className={`p-2 rounded-xl transition-colors ${
              theme === 'dark' ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-200 text-gray-600'
            }`}>
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          <div className={`flex border-b ${theme === 'dark' ? 'border-gray-800 bg-gray-900/50' : 'border-gray-200 bg-gray-50/50'}`}>
            {['prestamos', 'pagos', 'resumen'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-6 py-4 text-sm font-bold uppercase tracking-widest transition-all duration-300 border-b-2 ${
                  tab === t 
                    ? 'border-red-600 text-red-600 bg-white dark:bg-gray-800' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}>
                {t === 'prestamos' ? 'Préstamos' : t === 'pagos' ? 'Pagos' : 'Resumen'}
              </button>
            ))}
          </div>

          <div className="p-5 overflow-y-auto flex-1 bg-gray-50/50 dark:bg-gray-900/50">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600"></div>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div 
                  key={tab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab === 'prestamos' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {prestamos.length === 0 ? <p className="text-gray-500 col-span-full text-center py-8">Sin préstamos registrados</p> : prestamos.map(p => (
                        <div key={p.id} className={`p-5 rounded-2xl border transition-all hover:scale-[1.02] shadow-sm ${
                          theme === 'dark' ? 'border-gray-800 bg-gray-800 hover:border-red-500/50' : 'border-gray-200 bg-white hover:border-red-500/50'
                        }`}>
                          <div className="flex justify-between items-start mb-3">
                            <div className="min-w-0 pr-2">
                              <p className={`text-base font-black truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{formatFechaGeneral(p.fechaPrestamo)} · {p.frecuencia}</p>
                            </div>
                            <span className={`inline-block text-xs px-3 py-1 rounded-xl font-bold flex-shrink-0 ${
                              p.estado === 'activo' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}>
                              {p.estado}
                            </span>
                          </div>
                          <div className="mb-4">
                             <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Monto Prestado</p>
                             <p className="text-xl font-bold">{formatMonto(p.montoPrestado)}</p>
                          </div>
                          <button onClick={() => setDetallePrestamo(p)} className="text-sm text-red-600 hover:text-red-700 font-bold w-full text-left flex items-center">
                            Ver detalle completo <ArrowLeftIcon className="h-4 w-4 ml-2 rotate-180" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === 'pagos' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {pagos.length === 0 ? <p className="text-gray-500 col-span-full text-center py-8">Sin pagos registrados</p> : pagos.map(p => (
                        <div key={p.id} className={`p-5 rounded-2xl border transition-all hover:scale-[1.02] shadow-sm ${
                          theme === 'dark' ? 'border-gray-800 bg-gray-800 hover:border-green-500/50' : 'border-gray-200 bg-white hover:border-green-500/50'
                        }`}>
                           <div className="flex justify-between items-start mb-3">
                            <div className="min-w-0 pr-2">
                              <p className={`text-base font-black truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{formatFechaGeneral(p.fechaPago)} · {p.tipoPago || 'normal'}</p>
                            </div>
                            <span className="text-xs font-bold px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-xl flex-shrink-0">Pagado</span>
                          </div>
                          <div className="mb-4">
                             <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Monto Pagado</p>
                             <p className="text-xl font-bold text-green-600 dark:text-green-400">{formatMonto(p.montoTotal)}</p>
                          </div>
                          <button onClick={() => setDetallePago(p)} className="text-sm text-red-600 hover:text-red-700 font-bold w-full text-left flex items-center">
                            Ver detalle completo <ArrowLeftIcon className="h-4 w-4 ml-2 rotate-180" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === 'resumen' && resumen && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-gray-800 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Total Préstamos</p>
                        <p className="text-3xl font-black mt-1">{resumen.totalPrestamos}</p>
                      </div>
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-green-800 bg-green-900/20' : 'border-green-200 bg-green-50'}`}>
                        <p className="text-xs text-green-600 font-bold uppercase mb-1">Activos</p>
                        <p className="text-3xl font-black text-green-700 dark:text-green-300 mt-1">{resumen.prestamosActivos}</p>
                      </div>
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-blue-800 bg-blue-900/20' : 'border-blue-200 bg-blue-50'}`}>
                        <p className="text-xs text-blue-600 font-bold uppercase mb-1">Completados</p>
                        <p className="text-3xl font-black text-blue-700 dark:text-blue-300 mt-1">{resumen.prestamosCompletados}</p>
                      </div>
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-gray-800 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Total Prestado</p>
                        <p className="text-2xl font-black mt-1">{formatMonto(resumen.totalPrestado)}</p>
                      </div>
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-orange-800 bg-orange-900/20' : 'border-orange-200 bg-orange-50'}`}>
                        <p className="text-xs text-orange-600 font-bold uppercase mb-1">Capital Pendiente</p>
                        <p className="text-2xl font-black text-orange-700 dark:text-orange-300 mt-1">{formatMonto(resumen.capitalPendiente)}</p>
                      </div>
                      <div className={`p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'border-gray-800 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Total Pagado</p>
                        <p className="text-2xl font-black text-green-600 mt-1">{formatMonto(resumen.totalPagado)}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Modales secundarios de detalle JSON */}
        <AnimatePresence>
          {detallePrestamo && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" 
              onClick={() => setDetallePrestamo(null)}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className={`p-6 rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-2xl ${
                  theme === 'dark' ? 'bg-gray-900 text-white border border-gray-700' : 'bg-white border border-gray-200'
                }`} 
                onClick={(e) => e.stopPropagation()}
              >
                <h4 className="text-xl font-black mb-4 flex items-center">
                  <DocumentTextIcon className="h-6 w-6 mr-2 text-red-500"/> Detalle del Préstamo
                </h4>
                <pre className="text-xs whitespace-pre-wrap break-all bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 font-mono text-gray-700 dark:text-gray-300">
                  {JSON.stringify(detallePrestamo, null, 2)}
                </pre>
                <button onClick={() => setDetallePrestamo(null)} className="mt-5 w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">
                  Cerrar Detalle
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {detallePago && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" 
              onClick={() => setDetallePago(null)}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                className={`p-6 rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-2xl ${
                  theme === 'dark' ? 'bg-gray-900 text-white border border-gray-700' : 'bg-white border border-gray-200'
                }`} 
                onClick={(e) => e.stopPropagation()}
              >
                <h4 className="text-xl font-black mb-4 flex items-center">
                  <DocumentTextIcon className="h-6 w-6 mr-2 text-green-500"/> Detalle del Pago
                </h4>
                <pre className="text-xs whitespace-pre-wrap break-all bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 font-mono text-gray-700 dark:text-gray-300">
                  {JSON.stringify(detallePago, null, 2)}
                </pre>
                <button onClick={() => setDetallePago(null)} className="mt-5 w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">
                  Cerrar Detalle
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

// ============================================
// COMPONENTE PRINCIPAL: CLIENTE DETAILS
// ============================================
const ClienteDetails = ({ cliente, onBack, onEdit }) => {
  const { theme } = useTheme();
  const [modal, setModal] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [loadingResumen, setLoadingResumen] = useState(true);

  const cargarResumen = useCallback(async () => {
    try {
      setLoadingResumen(true);
      const res = await api.get(`/clientes/${cliente.id}/resumen`);
      if (res.success) setResumen(res.data);
    } catch (e) { console.error(e); }
    finally { setLoadingResumen(false); }
  }, [cliente.id]);

  useEffect(() => { cargarResumen(); }, [cargarResumen]);

  const formatSueldo = (s) => {
    if (!s || s === 0) return 'No especificado';
    return `RD$ ${Number(s).toLocaleString('es-DO')}`;
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative">
      
      {/* ============================================ */}
      {/* HEADER PREMIUM (FULL RESPONSIVE) */}
      {/* ============================================ */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative overflow-hidden rounded-3xl border-2 border-red-600/20 p-5 sm:p-7 shadow-xl backdrop-blur-xl ${
          theme === 'dark' ? 'bg-gray-800/80' : 'bg-white/90'
        }`}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-red-500/10 to-transparent rounded-full blur-3xl -z-10"></div>

        {/* Botón Atrás */}
        <div className="flex justify-between items-center mb-6">
          <button 
            onClick={onBack} 
            className={`p-2.5 rounded-2xl transition-all shadow-sm hover:scale-105 flex items-center space-x-2 ${
              theme === 'dark' ? 'bg-gray-700/50 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <ArrowLeftIcon className="h-5 w-5" />
            <span className="text-sm font-bold hidden sm:inline">Volver</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
          
          {/* Perfil (Avatar + Datos) */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left space-y-4 sm:space-y-0 sm:space-x-5 w-full lg:w-1/2">
            <div className="relative group flex-shrink-0">
              {cliente.fotoUrl || cliente.foto ? (
                <img src={cliente.fotoUrl || cliente.foto} alt={cliente.nombre} className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl object-cover border-4 border-white dark:border-gray-700 shadow-lg transition-transform group-hover:scale-105"
                  onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${cliente.nombre}&background=ef4444&color=fff&size=128`; }} />
              ) : (
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center text-white font-black text-4xl shadow-lg transition-transform group-hover:scale-105">
                  {cliente.nombre?.charAt(0)}
                </div>
              )}
              <div className={`absolute -bottom-2 -right-2 border-4 border-white dark:border-gray-800 rounded-full p-1.5 shadow-md ${
                cliente.activo !== false ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
            </div>

            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-center sm:justify-start gap-2 sm:gap-3">
                <h1 className={`text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight break-words ${
                  theme === 'dark' ? 'text-white' : 'text-gray-900'
                }`}>
                  {cliente.nombre}
                </h1>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${
                  cliente.activo !== false 
                    ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800' 
                    : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800'
                }`}>
                  {cliente.activo !== false ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 mt-3">
                <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm ${
                  theme === 'dark' ? 'bg-gray-700/80 text-gray-200' : 'bg-gray-100 text-gray-700'
                }`}>
                  <IdentificationIcon className="h-4 w-4 mr-1.5 text-red-500"/> {cliente.cedula}
                </span>
                <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm ${
                  theme === 'dark' ? 'bg-gray-700/80 text-gray-200' : 'bg-gray-100 text-gray-700'
                }`}>
                  <PhoneIcon className="h-4 w-4 mr-1.5 text-green-500"/> {cliente.celular}
                </span>
              </div>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center lg:justify-end gap-3 w-full lg:w-auto mt-6 lg:mt-0">
            <button onClick={onEdit} className="px-4 py-3.5 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-1 bg-red-600 hover:bg-red-700 text-white flex items-center justify-center space-x-2">
              <PencilIcon className="h-5 w-5" /> <span>Editar</span>
            </button>
            <button onClick={() => setModal('prestamo')} className="px-4 py-3.5 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-1 bg-green-600 hover:bg-green-700 text-white flex items-center justify-center space-x-2">
              <CurrencyDollarIcon className="h-5 w-5" /> <span>Nuevo Préstamo</span>
            </button>
            <button onClick={() => setModal('pago')} className="px-4 py-3.5 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-1 bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center space-x-2">
              <CheckCircleIcon className="h-5 w-5" /> <span>Registrar Pago</span>
            </button>
            <button onClick={() => setModal('historial')} className="px-4 py-3.5 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-1 bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center space-x-2">
              <ClockIcon className="h-5 w-5" /> <span>Historial</span>
            </button>
          </div>

        </div>
      </motion.div>

      {/* ============================================ */}
      {/* TARJETAS DE RESUMEN RÁPIDO (4 Columnas) */}
      {/* ============================================ */}
      {loadingResumen ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
           {[1,2,3,4].map(i => <div key={i} className="h-28 bg-gray-200 dark:bg-gray-800 animate-pulse rounded-2xl"></div>)}
        </div>
      ) : resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div whileHover={{ y: -5 }} className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-center transition-all ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700 hover:shadow-blue-900/20' : 'bg-white border-gray-200 hover:shadow-blue-100'
          }`}>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-1">Préstamos</p>
            <p className="text-3xl font-black text-blue-600 dark:text-blue-400">{resumen.totalPrestamos}</p>
            <p className="text-xs text-gray-500 mt-1">Total histórico</p>
          </motion.div>
          
          <motion.div whileHover={{ y: -5 }} className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-center transition-all ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700 hover:shadow-green-900/20' : 'bg-white border-gray-200 hover:shadow-green-100'
          }`}>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-1">Interés Pagado</p>
            <p className="text-3xl font-black text-green-600 dark:text-green-400">{formatMonto(resumen.totalInteresPagado)}</p>
            <p className="text-xs text-gray-500 mt-1">Total histórico</p>
          </motion.div>
          
          <motion.div whileHover={{ y: -5 }} className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-center transition-all ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700 hover:shadow-teal-900/20' : 'bg-white border-gray-200 hover:shadow-teal-100'
          }`}>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-1">Capital Pagado</p>
            <p className="text-3xl font-black text-teal-600 dark:text-teal-400">{formatMonto(resumen.totalCapitalPagado)}</p>
            <p className="text-xs text-gray-500 mt-1">Total histórico</p>
          </motion.div>
          
          <motion.div whileHover={{ y: -5 }} className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-center transition-all ${
            theme === 'dark' ? 'bg-gray-800 border-gray-700 hover:shadow-orange-900/20' : 'bg-white border-gray-200 hover:shadow-orange-100'
          }`}>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-1">Capital Pendiente</p>
            <p className="text-3xl font-black text-orange-600 dark:text-orange-400">{formatMonto(resumen.capitalPendiente)}</p>
            <p className="text-xs text-gray-500 mt-1">Deuda actual</p>
          </motion.div>
        </div>
      )}

      {/* ============================================ */}
      {/* GRID DE INFORMACIÓN (Aprovecha toda la pantalla) */}
      {/* ============================================ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        
        {/* Columna 1 */}
        <div className="space-y-6">
          <CardSection title="Información Personal" icon={UserCircleIcon} delay={0.1}>
            <InfoRow label="Cédula" value={cliente.cedula} icon={IdentificationIcon} isMono />
            <InfoRow label="Edad" value={cliente.edad ? `${cliente.edad} años` : null} icon={CalendarIcon} />
            
            {/* 🔥 FECHA FORMATEADA A DD-MM-YYYY */}
            <InfoRow label="Fecha de Nacimiento" value={formatFechaLocal(cliente.fechaNacimiento)} icon={CalendarIcon} />
            
            {/* 🔥 CELULAR CON ENLACE A WHATSAPP */}
            <InfoRow label="Celular" value={cliente.celular} icon={PhoneIcon} isLink linkType="phone" />
            
            {/* 🔥 CORREO CON REDIRECCIÓN DIRECTA A GMAIL */}
            <InfoRow
              label="Email"
              value={cliente.email}
              icon={EnvelopeIcon}
              isLink
              linkType="email"
              emailSubject={`Información de cuenta - ${cliente.nombre}`}
              emailBody={`Hola ${cliente.nombre},`}
            />
            
            <InfoRow label="Estado Civil" value={cliente.estadoCivil} icon={UserCircleIcon} />
            <InfoRow label="Ocupación" value={cliente.ocupacion} icon={BriefcaseIcon} />
          </CardSection>

          <CardSection title="Dirección" icon={MapPinIcon} delay={0.2}>
            <InfoRow label="Dirección" value={cliente.direccion} icon={MapPinIcon} />
            <InfoRow label="Sector" value={cliente.sector} icon={MapPinIcon} />
            <InfoRow label="Provincia" value={cliente.provincia} icon={MapPinIcon} />
            <InfoRow label="País" value={cliente.pais} icon={MapPinIcon} />
          </CardSection>
        </div>

        {/* Columna 2 */}
        <div className="space-y-6">
          <CardSection title="Información Laboral" icon={BriefcaseIcon} delay={0.3}>
            <InfoRow label="Lugar de Trabajo" value={cliente.trabajo || cliente.lugarTrabajo} icon={BuildingOfficeIcon} />
            <InfoRow label="Puesto" value={cliente.puesto || cliente.puestoCliente} icon={BuildingOfficeIcon} />
            <InfoRow label="Sueldo" value={formatSueldo(cliente.sueldo)} icon={CurrencyDollarIcon} />
            <InfoRow label="Fecha de Ingreso" value={formatFechaLocal(cliente.fechaIngreso)} icon={CalendarIcon} />
            <InfoRow label="Ingresos Adicionales" value={cliente.ingresosAdicionales ? formatMonto(cliente.ingresosAdicionales) : null} icon={CurrencyDollarIcon} />
            <InfoRow label="Gastos Mensuales" value={cliente.gastosMensuales ? formatMonto(cliente.gastosMensuales) : null} icon={CurrencyDollarIcon} />
          </CardSection>

          <CardSection title="Información Bancaria" icon={BanknotesIcon} delay={0.4}>
            <InfoRow label="Banco" value={cliente.bancoCliente} icon={BanknotesIcon} />
            <InfoRow label="Número de Cuenta" value={cliente.cuentaCliente} icon={CreditCardIcon} />
            <InfoRow label="Tipo de Cuenta" value={cliente.tipoCuenta} icon={ScaleIcon} />
          </CardSection>
        </div>

        {/* Columna 3 */}
        <div className="space-y-6">
          {cliente.referenciasPersonales?.length > 0 && (
            <CardSection title="Referencias Personales" icon={UserGroupIcon} delay={0.5}>
              {cliente.referenciasPersonales.map((r, i) => (
                <InfoRow key={i} label={`${r.nombre} (${r.parentesco || 'N/A'})`} value={r.telefono} icon={PhoneIcon} isLink linkType="phone" />
              ))}
            </CardSection>
          )}

          {cliente.documentos?.length > 0 && (
            <CardSection title="Documentos Adjuntos" icon={DocumentTextIcon} delay={0.6}>
              {cliente.documentos.map((d, i) => (
                <div key={i} className={`flex justify-between items-center py-3 border-b last:border-0 ${
                  theme === 'dark' ? 'border-gray-700/50' : 'border-gray-100'
                }`}>
                  <span className={`text-sm font-bold break-all pr-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{d.tipo}</span>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors flex-shrink-0">
                    Ver archivo
                  </a>
                </div>
              ))}
            </CardSection>
          )}

          {cliente.notas && (
            <CardSection title="Notas Adicionales" icon={SparklesIcon} delay={0.7}>
              <p className={`text-sm leading-relaxed font-medium break-words ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{cliente.notas}</p>
            </CardSection>
          )}
          
          {cliente.scoreCrediticio && (
            <CardSection title="Score Crediticio" icon={ChartBarIcon} delay={0.8}>
              <div className="flex items-center justify-center py-4">
                <div className="relative flex items-center justify-center w-32 h-32 rounded-full border-8 border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-inner">
                  <svg className="absolute top-0 left-0 w-full h-full transform -rotate-90">
                    <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-200 dark:text-gray-700" />
                    <circle cx="64" cy="64" r="60" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray={`${(cliente.scoreCrediticio / 100) * 377} 377`} className="text-red-500 transition-all duration-1000 ease-out" />
                  </svg>
                  <span className="text-4xl font-black text-red-600 dark:text-red-400 z-10">{cliente.scoreCrediticio}</span>
                </div>
              </div>
            </CardSection>
          )}
        </div>
      </div>

      {/* RENDERIZADO DE MODALES */}
      <AnimatePresence>
        {modal === 'prestamo' && <ModalNuevoPrestamo cliente={cliente} onClose={() => setModal(null)} onCreado={cargarResumen} />}
        {modal === 'pago' && <ModalRegistrarPago cliente={cliente} onClose={() => setModal(null)} onPagoRegistrado={cargarResumen} />}
        {modal === 'historial' && <ModalVerHistorial cliente={cliente} onClose={() => setModal(null)} />}
      </AnimatePresence>

    </div>
  );
};

export default ClienteDetails;