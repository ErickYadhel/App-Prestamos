import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftIcon, PencilIcon, PhoneIcon, EnvelopeIcon, MapPinIcon,
  BuildingOfficeIcon, CalendarIcon, IdentificationIcon, CurrencyDollarIcon,
  BriefcaseIcon, CheckCircleIcon, XCircleIcon, SparklesIcon, ClockIcon,
  RocketLaunchIcon, UserCircleIcon, XMarkIcon, BanknotesIcon, GiftIcon,
  DocumentTextIcon, ChartBarIcon, UserGroupIcon, ShieldCheckIcon,
  CreditCardIcon, ScaleIcon, InformationCircleIcon, ExclamationTriangleIcon,
  ArrowPathIcon, CalculatorIcon, DocumentArrowDownIcon, FunnelIcon, TableCellsIcon, PhotoIcon
} from '@heroicons/react/24/outline';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import html2canvas from 'html2canvas';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import PrestamoForm from '../Prestamos/PrestamoForm';
import RegistrarPagoModal from '../Pagos/RegistrarPagoModal';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../services/firebase';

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
  const [comisiones, setComisiones] = useState([]); 
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Modales de detalle
  const [detallePrestamo, setDetallePrestamo] = useState(null);
  const [detallePago, setDetallePago] = useState(null);
  const [detalleComision, setDetalleComision] = useState(null); 
  const [showVerTodo, setShowVerTodo] = useState(false);
  
  // Menús
  const [showFilters, setShowFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  
  // Filtros
  const [filtroPrestamoEstado, setFiltroPrestamoEstado] = useState('todos');
  const [filtroPrestamoFechaDesde, setFiltroPrestamoFechaDesde] = useState('');
  const [filtroPrestamoFechaHasta, setFiltroPrestamoFechaHasta] = useState('');
  const [filtroPrestamoMontoMin, setFiltroPrestamoMontoMin] = useState('');
  const [filtroPrestamoMontoMax, setFiltroPrestamoMontoMax] = useState('');

  const [filtroPagoFechaDesde, setFiltroPagoFechaDesde] = useState('');
  const [filtroPagoFechaHasta, setFiltroPagoFechaHasta] = useState('');
  const [filtroPagoPrestamoID, setFiltroPagoPrestamoID] = useState('todos');
  const [filtroPagoMontoMin, setFiltroPagoMontoMin] = useState('');
  const [filtroPagoMontoMax, setFiltroPagoMontoMax] = useState('');
  const [filtroPagoInteresMin, setFiltroPagoInteresMin] = useState('');
  const [filtroPagoInteresMax, setFiltroPagoInteresMax] = useState('');
  const [filtroPagoCapitalMin, setFiltroPagoCapitalMin] = useState('');
  const [filtroPagoCapitalMax, setFiltroPagoCapitalMax] = useState('');
  const [filtroPagoMoraMin, setFiltroPagoMoraMin] = useState('');
  const [filtroPagoMoraMax, setFiltroPagoMoraMax] = useState('');

  const exportRef = useRef(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        setLoading(true);
        
        // 1. Traer préstamos, pagos y resumen (API Backend)
        const [pRes, pagRes, rRes] = await Promise.all([
          api.get(`/clientes/${cliente.id}/prestamos`),
          api.get(`/clientes/${cliente.id}/pagos`),
          api.get(`/clientes/${cliente.id}/resumen`)
        ]);
        
        if (pRes.success) setPrestamos(pRes.data || []);
        if (pagRes.success) setPagos(pagRes.data || []);
        if (rRes.success) setResumen(rRes.data);

        // 2. Traer comisiones DIRECTAMENTE DE FIREBASE (Filtro Estricto por Cliente)
        try {
          const qComisiones = query(
            collection(db, 'comisiones'), 
            where('clienteID', '==', cliente.id) // 🔥 ESTO GARANTIZA EL FILTRO
          );
          const querySnapshot = await getDocs(qComisiones);
          const comisionesData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          
          // Ordenar por fecha de pago de más reciente a más antigua
          comisionesData.sort((a, b) => {
            const fechaA = a.fechaGeneracion?._seconds || 0;
            const fechaB = b.fechaGeneracion?._seconds || 0;
            return fechaB - fechaA;
          });

          setComisiones(comisionesData);
        } catch (fbError) {
          console.error("Error cargando comisiones de Firebase:", fbError);
          setComisiones([]); // Si falla, vaciamos para no mostrar las de otros
        }

      } catch (e) { 
        console.error("Error cargando historial base:", e); 
      } finally { 
        setLoading(false); 
      }
    };
    cargar();
  }, [cliente.id]);

  // Auto-cerrar menús
  useEffect(() => {
    let timer;
    if (showFilters || showExportMenu) {
      timer = setTimeout(() => {
        setShowFilters(false);
        setShowExportMenu(false);
      }, 5000);
    }
    const handleClickOutside = () => {
      setShowFilters(false);
      setShowExportMenu(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      if (timer) clearTimeout(timer);
    };
  }, [showFilters, showExportMenu]);

  const parseFecha = (fechaStr) => {
    if (!fechaStr) return null;
    if (fechaStr.includes('-')) {
      const parts = fechaStr.split('-');
      if (parts[0].length === 4) return new Date(parts[0], parts[1] - 1, parts[2]);
      return new Date(parts[2], parts[1] - 1, parts[0]);
    }
    return new Date(fechaStr);
  };

  const prestamosFiltrados = prestamos.filter(p => {
    if (filtroPrestamoEstado !== 'todos' && p.estado !== filtroPrestamoEstado) return false;
    const fechaP = parseFecha(p.fechaPrestamo);
    if (filtroPrestamoFechaDesde && fechaP < new Date(filtroPrestamoFechaDesde)) return false;
    if (filtroPrestamoFechaHasta && fechaP > new Date(filtroPrestamoFechaHasta)) return false;
    if (filtroPrestamoMontoMin && Number(p.montoPrestado) < Number(filtroPrestamoMontoMin)) return false;
    if (filtroPrestamoMontoMax && Number(p.montoPrestado) > Number(filtroPrestamoMontoMax)) return false;
    return true;
  });

  const pagosFiltrados = pagos.filter(p => {
    const fechaP = parseFecha(p.fechaPago);
    if (filtroPagoFechaDesde && fechaP < new Date(filtroPagoFechaDesde)) return false;
    if (filtroPagoFechaHasta && fechaP > new Date(filtroPagoFechaHasta)) return false;
    if (filtroPagoPrestamoID !== 'todos' && p.prestamoID !== filtroPagoPrestamoID) return false;
    if (filtroPagoMontoMin && Number(p.montoTotal) < Number(filtroPagoMontoMin)) return false;
    if (filtroPagoMontoMax && Number(p.montoTotal) > Number(filtroPagoMontoMax)) return false;
    if (filtroPagoInteresMin && Number(p.montoInteres) < Number(filtroPagoInteresMin)) return false;
    if (filtroPagoInteresMax && Number(p.montoInteres) > Number(filtroPagoInteresMax)) return false;
    if (filtroPagoCapitalMin && Number(p.montoCapital) < Number(filtroPagoCapitalMin)) return false;
    if (filtroPagoCapitalMax && Number(p.montoCapital) > Number(filtroPagoCapitalMax)) return false;
    if (filtroPagoMoraMin && Number(p.montoMora) < Number(filtroPagoMoraMin)) return false;
    if (filtroPagoMoraMax && Number(p.montoMora) > Number(filtroPagoMoraMax)) return false;
    return true;
  });

  const exportarDatos = (formato) => {
    setShowExportMenu(false);
    let datosParaExportar = [];
    let nombreArchivo = `Historial_${cliente.nombre.replace(/\s+/g, '_')}_${tab}`;

    if (tab === 'prestamos') {
      datosParaExportar = prestamosFiltrados.map(p => ({
        'ID Préstamo': p.id,
        'Fecha': formatFechaGeneral(p.fechaPrestamo),
        'Monto Prestado': p.montoPrestado,
        'Capital Pendiente': p.capitalRestante,
        'Frecuencia': p.frecuencia,
        'Interés %': p.interesPercent,
        'Estado': p.estado
      }));
    } else if (tab === 'pagos') {
      datosParaExportar = pagosFiltrados.map(p => ({
        'ID Pago': p.id,
        'ID Préstamo': p.prestamoID,
        'Fecha': formatFechaGeneral(p.fechaPago),
        'Monto Total': p.montoTotal,
        'Monto Capital': p.montoCapital,
        'Monto Interés': p.montoInteres,
        'Monto Mora': p.montoMora,
        'Tipo': p.tipoPago || 'Normal'
      }));
    } else if (tab === 'comisiones') {
      datosParaExportar = comisiones.map(c => ({
        'ID Comisión': c.id,
        'Garante': c.garanteNombre,
        'Fecha Pago': formatFechaGeneral(c.fechaPago),
        'Base': c.montoBase,
        'Comisión': c.montoComision,
        'Porcentaje': `${c.porcentaje}%`,
        'Estado': c.estado
      }));
    } else if (tab === 'resumen' && resumen) {
      datosParaExportar = [
        { 'Métrica': 'Total Préstamos', 'Valor': resumen.totalPrestamos },
        { 'Métrica': 'Préstamos Activos', 'Valor': resumen.prestamosActivos },
        { 'Métrica': 'Préstamos Completados', 'Valor': resumen.prestamosCompletados },
        { 'Métrica': 'Total Prestado', 'Valor': formatMonto(resumen.totalPrestado) },
        { 'Métrica': 'Capital Pendiente', 'Valor': formatMonto(resumen.capitalPendiente) },
        { 'Métrica': 'Total Pagado', 'Valor': formatMonto(resumen.totalPagado) },
        { 'Métrica': 'Interés Pagado', 'Valor': formatMonto(resumen.totalInteresPagado) },
        { 'Métrica': 'Capital Pagado', 'Valor': formatMonto(resumen.totalCapitalPagado) },
      ];
    }

    if (datosParaExportar.length === 0) return alert('No hay datos para exportar con los filtros actuales.');

    if (formato === 'excel') {
      const ws = XLSX.utils.json_to_sheet(datosParaExportar);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Historial');
      XLSX.writeFile(wb, `${nombreArchivo}.xlsx`);
    } 
    else if (formato === 'csv') {
      const ws = XLSX.utils.json_to_sheet(datosParaExportar);
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${nombreArchivo}.csv`;
      link.click();
    }
    else if (formato === 'pdf') {
      const doc = new jsPDF();
      doc.text(`Historial de ${cliente.nombre} - ${tab.toUpperCase()}`, 14, 15);
      const headers = Object.keys(datosParaExportar[0]);
      const rows = datosParaExportar.map(obj => Object.values(obj).map(v => String(v)));
      doc.autoTable({ head: [headers], body: rows, startY: 20, styles: { fontSize: 8 }, headStyles: { fillColor: [220, 38, 38] } });
      doc.save(`${nombreArchivo}.pdf`);
    }
    else if (formato === 'png') {
      if (exportRef.current) {
        html2canvas(exportRef.current, { backgroundColor: '#ffffff', scale: 2 }).then(canvas => {
          const link = document.createElement('a');
          link.download = `${nombreArchivo}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        });
      }
    }
  };

  const DetailField = ({ label, value, isMono = false, highlight = false }) => (
    <div className={`flex flex-col p-3 rounded-xl border ${theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
      <span className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>{label}</span>
      <span className={`text-sm font-bold mt-1 break-all ${isMono ? 'font-mono' : ''} ${highlight ? 'text-red-600 dark:text-red-400' : theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>{value}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-0 sm:p-4" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
        className={`relative w-full h-full sm:h-[95vh] max-w-[1800px] flex flex-col shadow-2xl sm:rounded-3xl border-0 sm:border-2 border-red-600/30 overflow-hidden ${
          theme === 'dark' ? 'bg-gray-900' : 'bg-white'
        }`} 
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* HEADER PRINCIPAL ADAPTABLE */}
        <div className={`p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 flex-shrink-0 ${
          theme === 'dark' ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-gray-50'
        }`}>
          <h3 className={`text-lg sm:text-xl font-black flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            <ClockIcon className="h-6 w-6 text-red-500" /> 
            Historial de {cliente.nombre}
          </h3>
          
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Botón Filtros */}
            <div className="relative">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowFilters(!showFilters); setShowExportMenu(false); }}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                  showFilters ? 'bg-red-600 text-white shadow-md' : theme === 'dark' ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                <FunnelIcon className="h-4 w-4" /> Filtros
              </button>
              
              <AnimatePresence>
                {showFilters && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    className={`absolute right-0 mt-2 w-[90vw] sm:w-80 rounded-xl shadow-2xl z-30 border p-5 ${
                      theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="space-y-4">
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Filtros: {tab}</h4>
                      
                      {tab === 'prestamos' && (
                        <>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Estado del Préstamo</label>
                            <select value={filtroPrestamoEstado} onChange={(e) => setFiltroPrestamoEstado(e.target.value)}
                              className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}>
                              <option value="todos">Todos</option>
                              <option value="activo">Activos</option>
                              <option value="completado">Completados</option>
                            </select>
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Rango de Fecha</label>
                            <input type="date" value={filtroPrestamoFechaDesde} onChange={(e) => setFiltroPrestamoFechaDesde(e.target.value)} className={`w-full p-2 mb-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                            <input type="date" value={filtroPrestamoFechaHasta} onChange={(e) => setFiltroPrestamoFechaHasta(e.target.value)} className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Rango de Monto</label>
                            <input type="number" placeholder="Min" value={filtroPrestamoMontoMin} onChange={(e) => setFiltroPrestamoMontoMin(e.target.value)} className={`w-full p-2 mb-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                            <input type="number" placeholder="Max" value={filtroPrestamoMontoMax} onChange={(e) => setFiltroPrestamoMontoMax(e.target.value)} className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                          </div>
                        </>
                      )}

                      {tab === 'pagos' && (
                        <>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Rango de Fecha</label>
                            <input type="date" value={filtroPagoFechaDesde} onChange={(e) => setFiltroPagoFechaDesde(e.target.value)} className={`w-full p-2 mb-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                            <input type="date" value={filtroPagoFechaHasta} onChange={(e) => setFiltroPagoFechaHasta(e.target.value)} className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Préstamo Relacionado</label>
                            <select value={filtroPagoPrestamoID} onChange={(e) => setFiltroPagoPrestamoID(e.target.value)}
                              className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}>
                              <option value="todos">Todos los préstamos</option>
                              {prestamos.map(p => <option key={p.id} value={p.id}>{p.id}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={`block text-[11px] font-bold mb-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Rango Monto Total</label>
                            <div className="flex gap-2">
                              <input type="number" placeholder="Min" value={filtroPagoMontoMin} onChange={(e) => setFiltroPagoMontoMin(e.target.value)} className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                              <input type="number" placeholder="Max" value={filtroPagoMontoMax} onChange={(e) => setFiltroPagoMontoMax(e.target.value)} className={`w-full p-2 rounded-lg text-sm border ${theme === 'dark' ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`} />
                            </div>
                          </div>
                        </>
                      )}

                      {tab === 'resumen' && <p className="text-xs text-gray-500">No hay filtros para el resumen.</p>}
                      {tab === 'comisiones' && <p className="text-xs text-gray-500">No hay filtros para las comisiones.</p>}

                      <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
                        <button onClick={() => { setFiltroPrestamoEstado('todos'); setFiltroPrestamoFechaDesde(''); setFiltroPrestamoFechaHasta(''); setFiltroPrestamoMontoMin(''); setFiltroPrestamoMontoMax(''); setFiltroPagoFechaDesde(''); setFiltroPagoFechaHasta(''); setFiltroPagoPrestamoID('todos'); setFiltroPagoMontoMin(''); setFiltroPagoMontoMax(''); setFiltroPagoInteresMin(''); setFiltroPagoInteresMax(''); setFiltroPagoCapitalMin(''); setFiltroPagoCapitalMax(''); setFiltroPagoMoraMin(''); setFiltroPagoMoraMax(''); }} 
                          className={`w-full py-2 rounded-lg text-sm font-bold transition-colors ${theme === 'dark' ? 'bg-gray-900 hover:bg-gray-700 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>
                          Limpiar Filtros
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Botón Exportar */}
            <div className="relative">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowExportMenu(!showExportMenu); setShowFilters(false); }}
                className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                  showExportMenu ? 'bg-green-600 text-white shadow-md' : theme === 'dark' ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                <DocumentArrowDownIcon className="h-4 w-4" /> Exportar
              </button>
              <AnimatePresence>
                {showExportMenu && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    className={`absolute right-0 mt-2 w-44 rounded-xl shadow-2xl z-30 border overflow-hidden ${
                      theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {[
                      { id: 'pdf', label: 'Exportar a PDF', icon: DocumentTextIcon, color: 'text-red-500' },
                      { id: 'excel', label: 'Exportar a Excel', icon: TableCellsIcon, color: 'text-green-500' },
                      { id: 'csv', label: 'Exportar a CSV', icon: DocumentArrowDownIcon, color: 'text-blue-500' },
                      { id: 'png', label: 'Exportar a PNG (Premium)', icon: PhotoIcon, color: 'text-purple-500' },
                    ].map(fmt => (
                      <button key={fmt.id} onClick={() => exportarDatos(fmt.id)} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-b last:border-0 ${theme === 'dark' ? 'border-gray-700 hover:bg-gray-700 text-gray-200' : 'border-gray-100 hover:bg-gray-50 text-gray-700'}`}>
                        <fmt.icon className={`h-4 w-4 ${fmt.color}`} /> {fmt.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button onClick={onClose} className={`p-2 rounded-xl transition-colors ml-auto sm:ml-2 ${theme === 'dark' ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-200 text-gray-600'}`}>
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* CONTENIDO PRINCIPAL (TABS Y SCROLL) */}
        <div className="flex-1 overflow-hidden flex flex-col">
          
          <div className={`flex overflow-x-auto whitespace-nowrap border-b flex-shrink-0 scrollbar-hide ${theme === 'dark' ? 'border-gray-800 bg-gray-900/50' : 'border-gray-200 bg-gray-50/50'}`}>
            {[
              { id: 'prestamos', label: 'Préstamos', icon: CurrencyDollarIcon },
              { id: 'pagos', label: 'Pagos', icon: CheckCircleIcon },
              { id: 'comisiones', label: 'Comisiones', icon: GiftIcon }, // 🔥 PESTAÑA EXCLUSIVA
              { id: 'resumen', label: 'Resumen', icon: ChartBarIcon }
            ].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-6 py-4 text-xs sm:text-sm font-bold uppercase tracking-widest transition-all duration-300 border-b-2 ${
                  tab === t.id ? 'border-red-600 text-red-600 bg-white dark:bg-gray-800' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}>
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6 flex-1 overflow-y-auto bg-gray-50/50 dark:bg-gray-900/50">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mb-4"></div>
                <p className="text-gray-500 font-medium">Cargando historial...</p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="h-full">
                  
                  {/* TAB: PRÉSTAMOS */}
                  {tab === 'prestamos' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {prestamosFiltrados.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                          <CurrencyDollarIcon className="h-16 w-16 mx-auto text-gray-400 mb-4 opacity-50" />
                          <p className="text-gray-500 font-medium">No hay préstamos registrados con estos filtros.</p>
                        </div>
                      ) : prestamosFiltrados.map(p => (
                        <motion.div whileHover={{ y: -4 }} key={p.id} className={`group relative flex flex-col rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-red-500/20 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-red-500 to-red-700 w-0 group-hover:w-full transition-all duration-500 rounded-b-2xl"></div>
                          <div className={`p-4 border-b flex justify-between items-start ${theme === 'dark' ? 'border-gray-700' : 'border-gray-100'}`}>
                            <div className="min-w-0 pr-2">
                              <p className={`text-base font-black truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{formatFechaGeneral(p.fechaPrestamo)}</p>
                            </div>
                            <span className={`inline-block text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider ${p.estado === 'activo' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'}`}>
                              {p.estado}
                            </span>
                          </div>
                          <div className="p-4 flex-1">
                            <div className="flex justify-between items-end mb-4">
                              <div>
                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">Monto Prestado</p>
                                <p className={`text-xl font-black ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>{formatMonto(p.montoPrestado)}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">Pendiente</p>
                                <p className="text-sm font-bold text-orange-600 dark:text-orange-400">{formatMonto(p.capitalRestante)}</p>
                              </div>
                            </div>
                            <div className={`text-xs font-medium flex items-center gap-2 mb-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              <CalendarIcon className="h-4 w-4 text-red-500"/> {p.frecuencia} · {p.interesPercent}%
                            </div>
                          </div>
                          <button onClick={() => setDetallePrestamo(p)} className={`w-full py-3 text-sm font-bold flex items-center justify-center gap-2 rounded-b-2xl transition-colors relative z-10 ${theme === 'dark' ? 'bg-gray-700/30 hover:bg-gray-700/60 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-700'}`}>
                            Ver Detalle <ArrowLeftIcon className="h-4 w-4 rotate-180" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* TAB: PAGOS */}
                  {tab === 'pagos' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {pagosFiltrados.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                          <CheckCircleIcon className="h-16 w-16 mx-auto text-gray-400 mb-4 opacity-50" />
                          <p className="text-gray-500 font-medium">No hay pagos registrados con estos filtros.</p>
                        </div>
                      ) : pagosFiltrados.map(p => (
                        <motion.div whileHover={{ y: -4 }} key={p.id} className={`group relative flex flex-col rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-green-500/20 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-green-500 to-green-700 w-0 group-hover:w-full transition-all duration-500 rounded-b-2xl"></div>
                          <div className={`p-4 border-b flex justify-between items-start ${theme === 'dark' ? 'border-gray-700' : 'border-gray-100'}`}>
                            <div className="min-w-0 pr-2">
                              <p className={`text-base font-black truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{p.id}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{formatFechaGeneral(p.fechaPago)}</p>
                            </div>
                            <span className="inline-block text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                              {p.tipoPago || 'Normal'}
                            </span>
                          </div>
                          <div className="p-4 flex-1">
                            <div className="mb-4">
                              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">Monto Pagado</p>
                              <p className="text-2xl font-black text-green-600 dark:text-green-400">{formatMonto(p.montoTotal)}</p>
                            </div>
                            <div className={`grid grid-cols-2 gap-2 text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              <div>Capital: <span className={theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}>{formatMonto(p.montoCapital)}</span></div>
                              <div>Interés: <span className={theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}>{formatMonto(p.montoInteres)}</span></div>
                            </div>
                          </div>
                          <button onClick={() => setDetallePago(p)} className={`w-full py-3 text-sm font-bold flex items-center justify-center gap-2 rounded-b-2xl transition-colors relative z-10 ${theme === 'dark' ? 'bg-gray-700/30 hover:bg-gray-700/60 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-700'}`}>
                            Ver Detalle <ArrowLeftIcon className="h-4 w-4 rotate-180" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* TAB: COMISIONES (NUEVO) */}
                  {tab === 'comisiones' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {comisiones.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                          <GiftIcon className="h-16 w-16 mx-auto text-gray-400 mb-4 opacity-50" />
                          <p className="text-gray-500 font-medium">No hay comisiones registradas para este cliente.</p>
                        </div>
                      ) : comisiones.map(c => (
                        <motion.div whileHover={{ y: -4 }} key={c.id} className={`group relative flex flex-col rounded-2xl border transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-purple-500/20 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-purple-500 to-purple-700 w-0 group-hover:w-full transition-all duration-500 rounded-b-2xl"></div>
                          <div className={`p-4 border-b flex justify-between items-start ${theme === 'dark' ? 'border-gray-700' : 'border-gray-100'}`}>
                            <div className="min-w-0 pr-2">
                              <p className={`text-base font-black truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{c.garanteNombre}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">{formatFechaGeneral(c.fechaPago)}</p>
                            </div>
                            <span className="inline-block text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400">
                              {c.estado || 'Pagada'}
                            </span>
                          </div>
                          <div className="p-4 flex-1">
                            <div className="mb-4">
                              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">Monto Comisión</p>
                              <p className="text-2xl font-black text-purple-600 dark:text-purple-400">{formatMonto(c.montoComision)}</p>
                            </div>
                            <div className={`grid grid-cols-2 gap-2 text-xs font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                              <div>Base: <span className={theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}>{formatMonto(c.montoBase)}</span></div>
                              <div>Porcentaje: <span className={theme === 'dark' ? 'text-gray-200' : 'text-gray-900'}>{c.porcentaje}%</span></div>
                            </div>
                          </div>
                          <button onClick={() => setDetalleComision(c)} className={`w-full py-3 text-sm font-bold flex items-center justify-center gap-2 rounded-b-2xl transition-colors relative z-10 ${theme === 'dark' ? 'bg-gray-700/30 hover:bg-gray-700/60 text-gray-300' : 'bg-gray-50 hover:bg-gray-100 text-gray-700'}`}>
                            Ver Detalle <ArrowLeftIcon className="h-4 w-4 rotate-180" />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* TAB: RESUMEN */}
                  {tab === 'resumen' && resumen && (
                    <div className="space-y-6">
                      <div className="flex justify-end">
                        <button onClick={() => setShowVerTodo(true)} className={`px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md hover:shadow-lg hover:-translate-y-1 ${theme === 'dark' ? 'bg-gray-800 text-gray-200 hover:bg-gray-700' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'}`}>
                          <DocumentTextIcon className="h-5 w-5 text-red-500" /> Ver Todo el Historial Global
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-blue-500 to-blue-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <div className="flex items-center gap-3 mb-2"><div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400"><DocumentTextIcon className="h-5 w-5"/></div><p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Total Préstamos</p></div>
                          <p className={`text-4xl font-black ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{resumen.totalPrestamos}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-green-800 bg-green-900/10' : 'border-green-200 bg-green-50'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-green-500 to-green-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <div className="flex items-center gap-3 mb-2"><div className="p-2 bg-green-200 dark:bg-green-900/50 rounded-lg text-green-700 dark:text-green-400"><CheckCircleIcon className="h-5 w-5"/></div><p className="text-sm text-green-700 dark:text-green-500 font-bold uppercase tracking-wider">Préstamos Activos</p></div>
                          <p className="text-4xl font-black text-green-700 dark:text-green-400">{resumen.prestamosActivos}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-blue-800 bg-blue-900/10' : 'border-blue-200 bg-blue-50'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-blue-500 to-blue-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <div className="flex items-center gap-3 mb-2"><div className="p-2 bg-blue-200 dark:bg-blue-900/50 rounded-lg text-blue-700 dark:text-blue-400"><CheckCircleIcon className="h-5 w-5"/></div><p className="text-sm text-blue-700 dark:text-blue-500 font-bold uppercase tracking-wider">Completados</p></div>
                          <p className="text-4xl font-black text-blue-700 dark:text-blue-400">{resumen.prestamosCompletados}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-gray-500 to-gray-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-gray-500 font-bold uppercase tracking-wider mb-2">Total Prestado</p>
                          <p className={`text-3xl font-black ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>{formatMonto(resumen.totalPrestado)}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-orange-800 bg-orange-900/10' : 'border-orange-200 bg-orange-50'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-orange-500 to-orange-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-orange-600 dark:text-orange-500 font-bold uppercase tracking-wider mb-2">Capital Pendiente</p>
                          <p className="text-3xl font-black text-orange-700 dark:text-orange-400">{formatMonto(resumen.capitalPendiente)}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-teal-800 bg-teal-900/10' : 'border-teal-200 bg-teal-50'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-teal-500 to-teal-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-teal-600 dark:text-teal-500 font-bold uppercase tracking-wider mb-2">Total Pagado</p>
                          <p className="text-3xl font-black text-teal-700 dark:text-teal-400">{formatMonto(resumen.totalPagado)}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-green-700 bg-green-900/20' : 'border-green-300 bg-green-100'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-green-500 to-green-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-green-700 dark:text-green-400 font-bold uppercase tracking-wider mb-2">Interés Pagado</p>
                          <p className="text-3xl font-black text-green-800 dark:text-green-300">{formatMonto(resumen.totalInteresPagado)}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-blue-700 bg-blue-900/20' : 'border-blue-300 bg-blue-100'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-blue-500 to-blue-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-blue-700 dark:text-blue-400 font-bold uppercase tracking-wider mb-2">Capital Pagado</p>
                          <p className="text-3xl font-black text-blue-800 dark:text-blue-300">{formatMonto(resumen.totalCapitalPagado)}</p>
                        </motion.div>
                        <motion.div whileHover={{ y: -4 }} className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col justify-center overflow-hidden ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                          <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-gray-500 to-gray-700 w-0 group-hover:w-full transition-all duration-500"></div>
                          <p className="text-sm text-gray-500 font-bold uppercase tracking-wider mb-2">Comisiones Generadas</p>
                          <p className={`text-3xl font-black ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>{formatMonto(resumen.comisionesGeneradas)}</p>
                        </motion.div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* MODALES DE DETALLE */}
        <AnimatePresence>
          {detallePrestamo && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setDetallePrestamo(null)}>
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className={`rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl ${theme === 'dark' ? 'bg-gray-900 text-white border border-gray-700' : 'bg-white border border-gray-200'}`} onClick={(e) => e.stopPropagation()}>
                <div className={`p-5 border-b flex justify-between items-center ${theme === 'dark' ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
                  <h4 className="text-xl font-black flex items-center gap-2"><DocumentTextIcon className="h-6 w-6 text-red-500"/> Detalle del Préstamo</h4>
                  <button onClick={() => setDetallePrestamo(null)} className={`p-2 rounded-xl ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}><XMarkIcon className="h-5 w-5"/></button>
                </div>
                <div className="p-5 overflow-y-auto space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailField label="ID del Préstamo" value={detallePrestamo.id} isMono />
                    <DetailField label="Estado" value={detallePrestamo.estado?.toUpperCase()} />
                    <DetailField label="Monto Prestado" value={formatMonto(detallePrestamo.montoPrestado)} />
                    <DetailField label="Capital Restante" value={formatMonto(detallePrestamo.capitalRestante)} highlight />
                    <DetailField label="Tasa de Interés" value={`${detallePrestamo.interesPercent}%`} />
                    <DetailField label="Frecuencia" value={detallePrestamo.frecuencia} />
                    <DetailField label="Fecha de Préstamo" value={formatFechaGeneral(detallePrestamo.fechaPrestamo)} />
                    <DetailField label="Próximo Pago" value={formatFechaGeneral(detallePrestamo.fechaProximoPago)} />
                    <DetailField label="Cliente" value={detallePrestamo.clienteNombre} />
                    <DetailField label="Cédula" value={detallePrestamo.cedula} />
                  </div>
                  {detallePrestamo.generarComision && (
                    <div className={`p-4 rounded-xl border mt-4 ${theme === 'dark' ? 'bg-purple-900/20 border-purple-800' : 'bg-purple-50 border-purple-200'}`}>
                      <h5 className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-3 flex items-center gap-2"><GiftIcon className="h-5 w-5" /> Información de Comisión</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <DetailField label="Garante" value={detallePrestamo.garanteNombre || 'N/A'} />
                        <DetailField label="Porcentaje" value={`${detallePrestamo.porcentajeComision || 0}%`} />
                        <DetailField label="Genera Comisión" value="Sí" />
                      </div>
                    </div>
                  )}
                </div>
                <div className={`p-4 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'}`}>
                   <button onClick={() => setDetallePrestamo(null)} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">Cerrar Detalle</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {detallePago && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setDetallePago(null)}>
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className={`rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl ${theme === 'dark' ? 'bg-gray-900 text-white border border-gray-700' : 'bg-white border border-gray-200'}`} onClick={(e) => e.stopPropagation()}>
                <div className={`p-5 border-b flex justify-between items-center ${theme === 'dark' ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
                  <h4 className="text-xl font-black flex items-center gap-2"><CheckCircleIcon className="h-6 w-6 text-green-500"/> Detalle del Pago</h4>
                  <button onClick={() => setDetallePago(null)} className={`p-2 rounded-xl ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}><XMarkIcon className="h-5 w-5"/></button>
                </div>
                <div className="p-5 overflow-y-auto space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailField label="ID del Pago" value={detallePago.id} isMono />
                    <DetailField label="Préstamo Asociado" value={detallePago.prestamoID} isMono />
                    <DetailField label="Monto Total Pagado" value={formatMonto(detallePago.montoTotal)} highlight />
                    <DetailField label="Fecha del Pago" value={formatFechaGeneral(detallePago.fechaPago)} />
                    <DetailField label="Tipo de Pago" value={detallePago.tipoPago || 'Normal'} />
                    <DetailField label="Modo de Cálculo" value={detallePago.modoCalculo || 'Automático'} />
                  </div>
                  <div className={`p-4 rounded-xl border mt-4 ${theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                     <h5 className="text-sm font-bold mb-3 flex items-center gap-2"><CalculatorIcon className="h-5 w-5 text-blue-500" /> Distribución del Pago</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <DetailField label="Abono a Capital" value={formatMonto(detallePago.montoCapital)} />
                        <DetailField label="Pago de Interés" value={formatMonto(detallePago.montoInteres)} />
                        <DetailField label="Pago de Mora" value={formatMonto(detallePago.montoMora)} />
                      </div>
                  </div>
                  {detallePago.nota && (
                    <div className={`p-4 rounded-xl border mt-4 ${theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                       <h5 className="text-sm font-bold mb-2">Nota / Observación</h5>
                       <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{detallePago.nota}</p>
                    </div>
                  )}
                </div>
                <div className={`p-4 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'}`}>
                   <button onClick={() => setDetallePago(null)} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">Cerrar Detalle</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL DETALLE COMISION */}
        <AnimatePresence>
          {detalleComision && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setDetalleComision(null)}>
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className={`rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl ${theme === 'dark' ? 'bg-gray-900 text-white border border-gray-700' : 'bg-white border border-gray-200'}`} onClick={(e) => e.stopPropagation()}>
                <div className={`p-5 border-b flex justify-between items-center ${theme === 'dark' ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
                  <h4 className="text-xl font-black flex items-center gap-2"><GiftIcon className="h-6 w-6 text-purple-500"/> Detalle de la Comisión</h4>
                  <button onClick={() => setDetalleComision(null)} className={`p-2 rounded-xl ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}><XMarkIcon className="h-5 w-5"/></button>
                </div>
                <div className="p-5 overflow-y-auto space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailField label="ID Comisión" value={detalleComision.id} isMono />
                    <DetailField label="Garante" value={detalleComision.garanteNombre} />
                    <DetailField label="Monto Comisión" value={formatMonto(detalleComision.montoComision)} highlight />
                    <DetailField label="Monto Base" value={formatMonto(detalleComision.montoBase)} />
                    <DetailField label="Porcentaje" value={`${detalleComision.porcentaje}%`} />
                    <DetailField label="Estado" value={detalleComision.estado?.toUpperCase()} />
                    <DetailField label="Fecha Pago" value={formatFechaGeneral(detalleComision.fechaPago)} />
                    <DetailField label="ID Pago Asociado" value={detalleComision.pagoID} isMono />
                    <DetailField label="ID Préstamo" value={detalleComision.prestamoID} isMono />
                  </div>
                  {detalleComision.descripcion && (
                    <div className={`p-4 rounded-xl border mt-4 ${theme === 'dark' ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                       <h5 className="text-sm font-bold mb-2">Descripción</h5>
                       <p className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{detalleComision.descripcion}</p>
                    </div>
                  )}
                </div>
                <div className={`p-4 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'}`}>
                   <button onClick={() => setDetalleComision(null)} className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors">Cerrar Detalle</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL VER TODO (DASHBOARD GLOBAL) */}
        {showVerTodo && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowVerTodo(false)}>
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className={`rounded-none sm:rounded-3xl w-full h-full sm:h-[90vh] max-w-[1400px] overflow-hidden flex flex-col shadow-2xl ${theme === 'dark' ? 'bg-gray-900 text-white border-0 sm:border border-gray-700' : 'bg-white border-0 sm:border border-gray-200'}`} onClick={(e) => e.stopPropagation()}>
              <div className={`p-5 border-b flex justify-between items-center flex-shrink-0 ${theme === 'dark' ? 'border-gray-800 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
                <h4 className="text-xl font-black flex items-center gap-2"><DocumentTextIcon className="h-6 w-6 text-red-500"/> Historial Global de {cliente.nombre}</h4>
                <button onClick={() => setShowVerTodo(false)} className={`p-2 rounded-xl ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}><XMarkIcon className="h-5 w-5"/></button>
              </div>
              <div className="p-6 overflow-y-auto space-y-8 bg-gray-50/50 dark:bg-gray-900/50">
                {/* Préstamos */}
                <div>
                  <h5 className="text-lg font-bold text-red-500 mb-4 flex items-center gap-2"><CurrencyDollarIcon className="h-6 w-6"/> Préstamos ({prestamos.length})</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {prestamos.map(p => (
                      <div key={p.id} className={`p-4 rounded-xl border flex flex-col justify-between shadow-sm ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                         <div className="flex justify-between items-start mb-2">
                            <div><p className="font-bold text-sm">{p.id}</p><p className="text-xs text-gray-500">{formatFechaGeneral(p.fechaPrestamo)}</p></div>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${p.estado === 'activo' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{p.estado}</span>
                         </div>
                         <p className="text-lg font-black text-red-500">{formatMonto(p.montoPrestado)}</p>
                         <p className="text-xs text-gray-500 mt-1">Pendiente: {formatMonto(p.capitalRestante)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Pagos */}
                <div>
                  <h5 className="text-lg font-bold text-green-500 mb-4 flex items-center gap-2"><CheckCircleIcon className="h-6 w-6"/> Pagos ({pagos.length})</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pagos.map(p => (
                      <div key={p.id} className={`p-4 rounded-xl border flex flex-col justify-between shadow-sm ${theme === 'dark' ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
                         <div className="flex justify-between items-start mb-2">
                            <div><p className="font-bold text-sm">{p.id}</p><p className="text-xs text-gray-500">{formatFechaGeneral(p.fechaPago)}</p></div>
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-green-100 text-green-700">{p.tipoPago || 'Normal'}</span>
                         </div>
                         <p className="text-lg font-black text-green-500">{formatMonto(p.montoTotal)}</p>
                         <p className="text-xs text-gray-500 mt-1">A capital: {formatMonto(p.montoCapital)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Comisiones */}
                <div>
                  <h5 className="text-lg font-bold text-purple-500 mb-4 flex items-center gap-2"><GiftIcon className="h-6 w-6"/> Comisiones Generadas ({comisiones.length})</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {comisiones.length === 0 ? (
                      <p className="text-sm text-gray-500">No hay comisiones registradas.</p>
                    ) : comisiones.map(c => (
                      <div key={c.id} className={`p-4 rounded-xl border flex flex-col justify-between shadow-sm ${theme === 'dark' ? 'border-purple-800 bg-purple-900/10' : 'border-purple-200 bg-purple-50'}`}>
                         <div className="flex justify-between items-start mb-2">
                            <div><p className="font-bold text-sm">{c.garanteNombre}</p><p className="text-xs text-gray-500">Fecha: {formatFechaGeneral(c.fechaPago)}</p></div>
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-purple-100 text-purple-700">{c.porcentaje}%</span>
                         </div>
                         <p className="text-lg font-black text-purple-500">{formatMonto(c.montoComision)}</p>
                         <p className="text-xs text-gray-500 mt-1">Estado: {c.estado || 'N/A'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className={`p-4 border-t flex-shrink-0 ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'}`}>
                  <button onClick={() => setShowVerTodo(false)} className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors">Cerrar Historial Global</button>
              </div>
            </motion.div>
          </div>
        )}

        {/* CONTENEDOR OCULTO PARA EXPORTACIÓN PNG PREMIUM */}
        <div style={{ position: 'fixed', top: '-10000px', left: '-10000px', zIndex: -1 }}>
          <div ref={exportRef} className="bg-white text-gray-900 p-10 font-sans" style={{ width: '1200px', minHeight: '800px' }}>
            <div className="flex justify-between items-center border-b-4 border-red-600 pb-6 mb-8">
              <div>
                <h1 className="text-4xl font-black text-gray-900 tracking-tight">EYS INVERSIONES</h1>
                <p className="text-gray-500 font-medium mt-1">Sistema de Gestión de Préstamos</p>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-red-600">Reporte de Historial</h2>
                <p className="text-gray-600 font-medium">Fecha: {new Date().toLocaleDateString('es-DO')}</p>
                <p className="text-gray-600 font-medium">Hora: {new Date().toLocaleTimeString('es-DO')}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-2xl p-6 mb-8 flex justify-between items-center border border-gray-200">
              <div className="flex items-center gap-6">
                <div className="h-20 w-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-3xl font-black">
                  {cliente.nombre.charAt(0)}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">{cliente.nombre}</h3>
                  <p className="text-gray-600 font-medium">Cédula: {cliente.cedula}</p>
                  <p className="text-gray-600 font-medium">Teléfono: {cliente.celular}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500 font-bold uppercase tracking-wider mb-1">Módulo Exportado</p>
                <p className="text-xl font-black text-gray-800 uppercase">{tab}</p>
              </div>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-100 text-gray-600 text-sm uppercase tracking-wider">
                  {tab === 'prestamos' && (
                    <>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">ID Préstamo</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Fecha</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Monto</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Pendiente</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Estado</th>
                    </>
                  )}
                  {tab === 'pagos' && (
                    <>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">ID Pago</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Fecha</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Monto Total</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Capital</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Tipo</th>
                    </>
                  )}
                  {tab === 'comisiones' && (
                    <>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">ID Comisión</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Garante</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Fecha</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Monto</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Estado</th>
                    </>
                  )}
                  {tab === 'resumen' && (
                    <>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Métrica</th>
                      <th className="p-4 border-b-2 border-gray-300 font-bold">Valor</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="text-gray-700">
                {tab === 'prestamos' && prestamosFiltrados.map(p => (
                  <tr key={p.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="p-4 font-mono text-sm">{p.id}</td>
                    <td className="p-4 font-medium">{formatFechaGeneral(p.fechaPrestamo)}</td>
                    <td className="p-4 font-bold text-red-600">{formatMonto(p.montoPrestado)}</td>
                    <td className="p-4 font-medium">{formatMonto(p.capitalRestante)}</td>
                    <td className="p-4 font-bold uppercase text-xs">{p.estado}</td>
                  </tr>
                ))}
                {tab === 'pagos' && pagosFiltrados.map(p => (
                  <tr key={p.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="p-4 font-mono text-sm">{p.id}</td>
                    <td className="p-4 font-medium">{formatFechaGeneral(p.fechaPago)}</td>
                    <td className="p-4 font-bold text-green-600">{formatMonto(p.montoTotal)}</td>
                    <td className="p-4 font-medium">{formatMonto(p.montoCapital)}</td>
                    <td className="p-4 font-bold uppercase text-xs">{p.tipoPago || 'Normal'}</td>
                  </tr>
                ))}
                {tab === 'comisiones' && comisiones.map(c => (
                  <tr key={c.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="p-4 font-mono text-sm">{c.id}</td>
                    <td className="p-4 font-medium">{c.garanteNombre}</td>
                    <td className="p-4 font-medium">{formatFechaGeneral(c.fechaPago)}</td>
                    <td className="p-4 font-bold text-purple-600">{formatMonto(c.montoComision)}</td>
                    <td className="p-4 font-bold uppercase text-xs">{c.estado}</td>
                  </tr>
                ))}
                {tab === 'resumen' && resumen && (
                  <>
                    <tr className="border-b border-gray-200"><td className="p-4 font-bold">Total Préstamos</td><td className="p-4 font-bold text-lg">{resumen.totalPrestamos}</td></tr>
                    <tr className="border-b border-gray-200"><td className="p-4 font-bold">Préstamos Activos</td><td className="p-4 font-bold text-lg text-green-600">{resumen.prestamosActivos}</td></tr>
                    <tr className="border-b border-gray-200"><td className="p-4 font-bold">Total Prestado</td><td className="p-4 font-bold text-lg">{formatMonto(resumen.totalPrestado)}</td></tr>
                    <tr className="border-b border-gray-200"><td className="p-4 font-bold">Capital Pendiente</td><td className="p-4 font-bold text-lg text-orange-600">{formatMonto(resumen.capitalPendiente)}</td></tr>
                    <tr className="border-b border-gray-200"><td className="p-4 font-bold">Total Pagado</td><td className="p-4 font-bold text-lg text-teal-600">{formatMonto(resumen.totalPagado)}</td></tr>
                  </>
                )}
              </tbody>
            </table>

            <div className="mt-12 pt-6 border-t border-gray-300 flex justify-between items-center text-sm text-gray-500">
              <p>Documento generado automáticamente por el Sistema EYS Inversiones</p>
              <p className="font-bold">Confidencial</p>
            </div>
          </div>
        </div>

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