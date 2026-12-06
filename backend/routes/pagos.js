const express = require('express');
const admin = require('firebase-admin');
const Pago = require('../models/Pago');
const Prestamo = require('../models/Prestamo');
const Comision = require('../models/Comision');
const router = express.Router();
const { notificarPagoRegistrado, notificarPrestamoCompletado } = require('../services/notificationService');

const db = admin.firestore();

// ============================================
// 🔥 CACHÉ EN MEMORIA PARA PAGOS
// ============================================
let pagosCache = {
  data: null,
  timestamp: null,
  estadisticas: null
};
const CACHE_TTL = 60000; // 1 minuto

// ============================================
// FUNCIÓN PARA INVALIDAR CACHÉ
// ============================================
function invalidarCachePagos() {
  pagosCache.data = null;
  pagosCache.timestamp = null;
  pagosCache.estadisticas = null;
  console.log('🗑️ [CACHE] Cache de pagos invalidado');
}

// ============================================
// FUNCIÓN PARA CONVERTIR FECHA A STRING LOCAL DD-MM-YYYY
// ============================================
function fechaToLocalString(fecha) {
  if (!fecha) return null;
  
  let dateObj;
  if (fecha instanceof Date) {
    dateObj = fecha;
  } else if (typeof fecha === 'string') {
    if (/^\d{2}-\d{2}-\d{4}$/.test(fecha)) {
      return fecha;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      const [year, month, day] = fecha.split('-');
      return `${day}-${month}-${year}`;
    }
    dateObj = new Date(fecha);
  } else if (fecha && typeof fecha === 'object') {
    if (fecha._seconds !== undefined) {
      dateObj = new Date(fecha._seconds * 1000);
    } else if (fecha.seconds !== undefined) {
      dateObj = new Date(fecha.seconds * 1000);
    } else if (fecha.toDate) {
      dateObj = fecha.toDate();
    } else {
      dateObj = new Date(fecha);
    }
  } else {
    dateObj = new Date(fecha);
  }
  
  if (isNaN(dateObj.getTime())) {
    const hoy = new Date();
    const day = String(hoy.getDate()).padStart(2, '0');
    const month = String(hoy.getMonth() + 1).padStart(2, '0');
    const year = hoy.getFullYear();
    return `${day}-${month}-${year}`;
  }
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  
  return `${day}-${month}-${year}`;
}

// ============================================
// FUNCIÓN PARA PARSEAR DD-MM-YYYY CORRECTAMENTE
// ============================================
function parseFechaDDMMYYYY(fechaStr) {
  if (!fechaStr) return null;
  
  if (typeof fechaStr === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(fechaStr)) {
    const [day, month, year] = fechaStr.split('-');
    const fecha = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    console.log(`📅 Parseando DD-MM-YYYY: ${fechaStr} -> ${fecha.toLocaleDateString()}`);
    return fecha;
  }
  
  if (typeof fechaStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
    const [year, month, day] = fechaStr.split('-');
    const fecha = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    console.log(`📅 Parseando YYYY-MM-DD: ${fechaStr} -> ${fecha.toLocaleDateString()}`);
    return fecha;
  }
  
  if (fechaStr instanceof Date && !isNaN(fechaStr.getTime())) {
    return new Date(fechaStr.getFullYear(), fechaStr.getMonth(), fechaStr.getDate());
  }
  
  console.warn('⚠️ Formato no reconocido:', fechaStr);
  return null;
}

// ============================================
// FUNCIÓN PARA CONVERTIR STRING DD-MM-YYYY A DATE
// ============================================
function stringToDate(fechaStr) {
  if (!fechaStr) return new Date();
  if (fechaStr instanceof Date) return fechaStr;
  
  if (typeof fechaStr === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(fechaStr)) {
    const [day, month, year] = fechaStr.split('-');
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }
  
  if (typeof fechaStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
    const [year, month, day] = fechaStr.split('-');
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }
  
  return new Date(fechaStr);
}

// ============================================
// FUNCIÓN PARA NORMALIZAR FECHA LOCAL
// ============================================
function normalizarFechaLocal(fecha) {
  if (!fecha) return new Date();
  if (fecha instanceof Date) {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  }
  if (typeof fecha === 'string') {
    const parts = fecha.split('T')[0].split('-');
    if (parts.length === 3) {
      return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    }
  }
  if (fecha && typeof fecha === 'object') {
    if (fecha._seconds !== undefined) {
      const d = new Date(fecha._seconds * 1000);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    if (fecha.seconds !== undefined) {
      const d = new Date(fecha.seconds * 1000);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
    if (fecha.toDate) {
      const d = fecha.toDate();
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  }
  const d = new Date(fecha);
  if (!isNaN(d.getTime())) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return new Date();
}

// ============================================
// FUNCIÓN PARA GENERAR ID PERSONALIZADO DEL PAGO
// ============================================
const generarIdPago = (clienteNombre, fechaPagoStr) => {
  if (!clienteNombre || !fechaPagoStr) return null;
  
  const nombreLimpio = clienteNombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  
  const nombrePascalCase = nombreLimpio
    .split(' ')
    .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
    .join('');
  
  const [day, month, year] = fechaPagoStr.split('-');
  const fechaFormateada = `${parseInt(day)}-${parseInt(month)}-${year.slice(-2)}`;
  
  return `${nombrePascalCase}-${fechaFormateada}`;
};

// ============================================
// FUNCIÓN PARA GENERAR ID ÚNICO DE PAGO
// ============================================
const generarIdPagoUnico = async (clienteNombre, fechaPagoStr, contador = 0) => {
  let idBase = generarIdPago(clienteNombre, fechaPagoStr);
  
  if (!idBase) {
    return `pago-${Date.now()}`;
  }
  
  if (contador > 0) {
    idBase = `${idBase}-${contador}`;
  }
  
  const pagoRef = db.collection('pagos').doc(idBase);
  const pagoSnap = await pagoRef.get();
  
  if (pagoSnap.exists) {
    return generarIdPagoUnico(clienteNombre, fechaPagoStr, contador + 1);
  }
  
  return idBase;
};

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function validarPago(datos) {
  const { prestamoID, montoTotal, modoCalculo, montoInteres, montoCapital, montoMora } = datos;
  
  if (!prestamoID) {
    throw new Error('ID de préstamo es requerido');
  }

  if (modoCalculo === 'manual') {
    const tieneInteres = montoInteres && parseFloat(montoInteres) > 0;
    const tieneCapital = montoCapital && parseFloat(montoCapital) > 0;
    const tieneMora = montoMora && parseFloat(montoMora) > 0;
    
    if (!tieneInteres && !tieneCapital && !tieneMora) {
      throw new Error('Debe especificar al menos interés, capital o mora mayor a 0 en modo manual');
    }
  } else {
    if (!montoTotal || parseFloat(montoTotal) <= 0) {
      throw new Error('Monto total debe ser mayor a 0 en modo automático');
    }
  }
}

function getMensajeExito(modoCalculo, prestamoCompletado, tieneMora = false) {
  if (prestamoCompletado) {
    return '¡Pago registrado y préstamo completado exitosamente!';
  }
  if (tieneMora) {
    return 'Pago registrado con mora incluida. El préstamo ha sido regularizado.';
  }
  return modoCalculo === 'manual' 
    ? 'Pago manual registrado exitosamente' 
    : 'Pago registrado exitosamente';
}

async function crearNotificacionResto(prestamo, resto) {
  try {
    const notificacion = {
      tipo: 'pago_sobrante',
      destinatario: prestamo.clienteNombre,
      prestamoID: prestamo.id,
      mensaje: `Se detectó un sobrante de RD$ ${resto.toFixed(2)} en su último pago. Este monto será aplicado a su próximo pago.`,
      fechaCreacion: new Date(),
      enviada: false
    };
    
    await db.collection('notificaciones').add(notificacion);
  } catch (error) {
    console.error('Error creando notificación de resto:', error);
  }
}

async function crearNotificacionCompletado(prestamo) {
  try {
    const notificacion = {
      tipo: 'prestamo_completado',
      destinatario: prestamo.clienteNombre,
      prestamoID: prestamo.id,
      mensaje: `¡Felicitaciones! Has completado el pago total de tu préstamo. Gracias por confiar en EYS Inversiones.`,
      fechaCreacion: new Date(),
      enviada: false
    };
    
    await db.collection('notificaciones').add(notificacion);
  } catch (error) {
    console.error('Error creando notificación de completado:', error);
  }
}

async function obtenerGaranteById(garanteID) {
  try {
    const garanteDoc = await db.collection('garantes').doc(garanteID).get();
    if (garanteDoc.exists) {
      return garanteDoc.data();
    }
    return null;
  } catch (error) {
    console.error('Error obteniendo garante:', error);
    return null;
  }
}

// ============================================
// FUNCIÓN PARA CREAR COMISIÓN AUTOMÁTICA (CORREGIDA)
// ============================================
async function crearComisionAutomatica(prestamo, pagoId, interesPagado, fechaPagoStr) {
  try {
    if (!prestamo.generarComision || !prestamo.garanteID || interesPagado <= 0) {
      console.log('⚠️ No se genera comisión:', {
        generarComision: prestamo.generarComision,
        garanteID: prestamo.garanteID,
        interesPagado
      });
      return null;
    }
    
    const garanteInfo = await obtenerGaranteById(prestamo.garanteID);
    const garanteNombre = garanteInfo?.nombre || prestamo.garanteNombre || prestamo.garanteID;
    
    const porcentajeComision = prestamo.porcentajeComision || 50;
    const montoComision = (interesPagado * porcentajeComision) / 100;
    
    // 🔥 EXTRAER EL SUFIJO ÚNICO DEL PAGO (si el pago tiene -1, -2, etc.)
    // Ejemplo: "AbrahamJuniorAvilaDiaz-23-10-26-2" -> sufijo = "2"
    // Ejemplo: "AbrahamJuniorAvilaDiaz-23-10-26" -> sufijo = ""
    let sufijoUnico = '';
    const partesPagoId = pagoId.split('-');
    const ultimaParte = partesPagoId[partesPagoId.length - 1];
    
    // Si la última parte es un número, significa que es un pago duplicado
    if (!isNaN(parseInt(ultimaParte)) && ultimaParte.length <= 3 && partesPagoId.length > 3) {
      sufijoUnico = ultimaParte;
    }
    
    console.log('💰 Generando comisión automática:');
    console.log('  - Préstamo:', prestamo.id);
    console.log('  - Cliente:', prestamo.clienteNombre);
    console.log('  - Garante:', garanteNombre);
    console.log('  - Interés pagado:', interesPagado);
    console.log('  - Porcentaje comisión:', porcentajeComision);
    console.log('  - Monto comisión:', montoComision);
    console.log('  - Pago ID:', pagoId);
    console.log('  - Sufijo único:', sufijoUnico || 'N/A');
    
    // 🔥 PASAR EL SUFIJO AL GENERADOR DE ID
    const idPersonalizado = Comision.generarIdPersonalizado
      ? Comision.generarIdPersonalizado(
          prestamo.clienteNombre, 
          garanteNombre, 
          stringToDate(fechaPagoStr),
          sufijoUnico // <--- NUEVO PARÁMETRO
        )
      : `comision-${Date.now()}`;
    
    const comisionData = {
      id: idPersonalizado,
      tipo: 'prestamo',
      garanteID: prestamo.garanteID,
      garanteNombre: garanteNombre,
      prestamoID: prestamo.id,
      clienteID: prestamo.clienteID,
      clienteNombre: prestamo.clienteNombre,
      pagoID: pagoId,
      montoBase: interesPagado,
      porcentaje: porcentajeComision,
      montoComision: montoComision,
      fechaPago: fechaPagoStr,
      fechaGeneracion: new Date(),
      estado: 'pagada',
      fechaPagoGarante: new Date(),
      pagadoPor: 'sistema',
      descripcion: `Comisión automática por pago de interés del préstamo ${prestamo.id} - Cliente: ${prestamo.clienteNombre}`,
      periodo: Comision.prototype?._calcularPeriodo ? Comision.prototype._calcularPeriodo(stringToDate(fechaPagoStr)) : new Date().toISOString().slice(0, 7),
      creadoPor: 'sistema',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const comisionRef = db.collection('comisiones').doc(idPersonalizado);
    await comisionRef.set(comisionData);
    
    console.log(`✅ Comisión automática creada y marcada como PAGADA: ${idPersonalizado}`);
    
    return { id: idPersonalizado, ...comisionData };
  } catch (error) {
    console.error('Error creando comisión automática:', error);
    return null;
  }
}

// ============================================
// POST /api/pagos - Registrar un pago
// ============================================
router.post('/', async (req, res) => {
  try {
    const { 
      prestamoID, 
      montoTotal, 
      nota, 
      tipoPago, 
      fechaPago, 
      modoCalculo, 
      montoInteres, 
      montoCapital,
      montoMora
    } = req.body;

    console.log('📝 Registrando pago:', { prestamoID, montoTotal, fechaPago, modoCalculo });

    validarPago({ prestamoID, montoTotal, modoCalculo, montoInteres, montoCapital, montoMora });

    const prestamoDoc = await db.collection('prestamos').doc(prestamoID).get();
    if (!prestamoDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Préstamo no encontrado'
      });
    }

    const prestamoData = prestamoDoc.data();
    
    if (prestamoData.estado !== 'activo') {
      return res.status(400).json({
        success: false,
        error: `No se pueden registrar pagos en préstamos ${prestamoData.estado}`
      });
    }

    const prestamo = new Prestamo({ id: prestamoDoc.id, ...prestamoData });
    
    let fechaPagoDate;
    let fechaPagoString;
    
    console.log('📥 [PAGOS] fechaPago recibido:', fechaPago);
    console.log('📥 [PAGOS] Tipo:', typeof fechaPago);
    
    fechaPagoDate = parseFechaDDMMYYYY(fechaPago);
    
    if (!fechaPagoDate) {
      const hoy = new Date();
      fechaPagoDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
      console.log('⚠️ Usando fecha actual como fallback:', fechaPagoDate);
    }
    
    console.log('✅ [PAGOS] fechaPagoDate final:', fechaPagoDate);
    console.log('✅ [PAGOS] Día:', fechaPagoDate.getDate());
    console.log('✅ [PAGOS] Mes:', fechaPagoDate.getMonth() + 1);
    console.log('✅ [PAGOS] Año:', fechaPagoDate.getFullYear());
    
    fechaPagoString = fechaToLocalString(fechaPagoDate);
    console.log('📅 [PAGOS] fechaPagoString a guardar:', fechaPagoString);
    
    let distribucion;
    let pagoData;

    if (modoCalculo === 'manual') {
      const interes = parseFloat(montoInteres) || 0;
      const capital = parseFloat(montoCapital) || 0;
      const mora = parseFloat(montoMora) || 0;
      const montoTotalManual = interes + capital + mora;

      if (capital > prestamo.capitalRestante) {
        return res.status(400).json({
          success: false,
          error: `El capital (RD$ ${capital.toLocaleString()}) no puede ser mayor al capital restante (RD$ ${prestamo.capitalRestante.toLocaleString()})`
        });
      }

      distribucion = {
        interes: interes,
        capital: capital,
        mora: mora,
        restoInteres: 0,
        nuevoCapital: prestamo.capitalRestante - capital,
        prestamoCompletado: (prestamo.capitalRestante - capital) <= 0,
        periodosPagados: 0,
        diasCubiertos: 0
      };

      pagoData = {
        prestamoID,
        clienteID: prestamo.clienteID,
        clienteNombre: prestamo.clienteNombre,
        fechaPago: fechaPagoString,
        montoCapital: distribucion.capital,
        montoInteres: distribucion.interes,
        montoMora: distribucion.mora,
        tipoPago: tipoPago || 'normal',
        nota: nota || '',
        capitalAnterior: prestamo.capitalRestante,
        capitalNuevo: distribucion.nuevoCapital,
        modoManual: true,
        montoTotal: montoTotalManual,
        modoCalculo: 'manual',
        periodosPagados: 0,
        diasCubiertos: 0
      };

    } else {
      distribucion = prestamo.calcularDistribucionPago(parseFloat(montoTotal), fechaPagoDate);
      
      pagoData = {
        prestamoID,
        clienteID: prestamo.clienteID,
        clienteNombre: prestamo.clienteNombre,
        fechaPago: fechaPagoString,
        montoCapital: distribucion.capital,
        montoInteres: distribucion.interes,
        montoMora: distribucion.mora || 0,
        tipoPago: tipoPago || 'normal',
        nota: nota || '',
        capitalAnterior: prestamo.capitalRestante,
        capitalNuevo: distribucion.nuevoCapital,
        modoManual: false,
        montoTotal: parseFloat(montoTotal),
        modoCalculo: 'automatico',
        periodosPagados: distribucion.periodosPagados || 1,
        diasCubiertos: distribucion.diasCubiertos || 0
      };
    }

    const pago = new Pago(pagoData);
    
    try {
      pago.validar();
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        error: validationError.message
      });
    }

    prestamo.aplicarPago(pagoData.montoTotal, fechaPagoDate, distribucion);
    
    console.log('✅ Pago aplicado correctamente:');
    console.log('  - Capital restante:', prestamo.capitalRestante);
    console.log('  - Nueva fecha próximo pago:', prestamo.fechaProximoPago);
    console.log('  - Estado:', prestamo.estado);
    console.log('  - Interés pagado:', distribucion.interes);

    const batch = db.batch();
    
    const idPersonalizado = await generarIdPagoUnico(prestamo.clienteNombre, fechaPagoString);
    console.log(`📝 ID de pago generado: ${idPersonalizado}`);
    
    const pagoParaFirestore = {
      prestamoID: pago.prestamoID,
      clienteID: pago.clienteID,
      clienteNombre: pago.clienteNombre,
      fechaPago: fechaPagoString,
      montoCapital: pago.montoCapital,
      montoInteres: pago.montoInteres,
      montoMora: pago.montoMora,
      tipoPago: pago.tipoPago,
      nota: pago.nota,
      capitalAnterior: pago.capitalAnterior,
      capitalNuevo: pago.capitalNuevo,
      modoManual: pago.modoManual,
      modoCalculo: pago.modoCalculo,
      periodosPagados: pago.periodosPagados,
      diasCubiertos: pago.diasCubiertos,
      fechaRegistro: new Date(),
      montoTotal: pago.montoTotal
    };
    
    const pagoRef = db.collection('pagos').doc(idPersonalizado);
    batch.set(pagoRef, pagoParaFirestore);

    const prestamoRef = db.collection('prestamos').doc(prestamoID);
    batch.update(prestamoRef, {
      capitalRestante: prestamo.capitalRestante,
      estado: prestamo.estado,
      fechaUltimoPago: prestamo.fechaUltimoPago,
      fechaProximoPago: prestamo.fechaProximoPago,
      historialPagos: prestamo.historialPagos,
      fechaActualizacion: new Date()
    });

    await batch.commit();

    let comisionCreada = null;
    if (distribucion.interes > 0 && prestamo.generarComision && prestamo.garanteID) {
      comisionCreada = await crearComisionAutomatica(
        prestamo, 
        idPersonalizado, 
        distribucion.interes, 
        fechaPagoString
      );
    }

    if (distribucion.restoInteres > 0 && distribucion.restoInteres !== undefined) {
      await crearNotificacionResto(prestamo, distribucion.restoInteres);
    }

    const clienteData = { id: prestamo.clienteID, nombre: prestamo.clienteNombre };
    await notificarPagoRegistrado(pagoData, prestamo, clienteData);

    if (prestamo.capitalRestante <= 0) {
      await notificarPrestamoCompletado(prestamo, clienteData);
      await crearNotificacionCompletado(prestamo);
    }

    // 🔥 INVALIDAR CACHÉ DESPUÉS DE REGISTRAR PAGO
    invalidarCachePagos();

    const tieneMora = (distribucion.mora || 0) > 0;
    const prestamoCompletado = prestamo.capitalRestante <= 0;

    res.status(201).json({
      success: true,
      data: {
        pago: { id: idPersonalizado, ...pagoParaFirestore },
        prestamoActualizado: {
          id: prestamo.id,
          capitalRestante: prestamo.capitalRestante,
          estado: prestamo.estado,
          fechaProximoPago: prestamo.fechaProximoPago,
          fechaUltimoPago: prestamo.fechaUltimoPago,
          resumenDeuda: prestamo.obtenerResumenDeuda()
        },
        distribucion: distribucion,
        modo: modoCalculo === 'manual' ? 'manual' : 'automatico',
        mensaje: getMensajeExito(modoCalculo, prestamoCompletado, tieneMora),
        comisionGenerada: comisionCreada ? true : false
      },
      message: getMensajeExito(modoCalculo, prestamoCompletado, tieneMora)
    });

  } catch (error) {
    console.error('Error en registro de pago:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// 🔥 GET /api/pagos - Listar TODOS los pagos (CON CACHÉ)
// ============================================
router.get('/', async (req, res) => {
  try {
    const { forceRefresh } = req.query;
    
    // 🔥 SI SE SOLICITA ACTUALIZACIÓN FORZADA, INVALIDAR CACHÉ
    if (forceRefresh === 'true') {
      console.log('🔄 [CACHE] Actualización forzada solicitada');
      invalidarCachePagos();
    }
    
    // 🔥 VERIFICAR CACHÉ
    const ahora = Date.now();
    if (pagosCache.data && pagosCache.timestamp && (ahora - pagosCache.timestamp) < CACHE_TTL) {
      console.log(`📦 [CACHE] Sirviendo datos desde caché (${Math.round((ahora - pagosCache.timestamp) / 1000)}s)`);
      return res.json({
        success: true,
        data: pagosCache.data,
        estadisticas: pagosCache.estadisticas,
        count: pagosCache.data.length,
        fromCache: true,
        cacheAge: Math.round((ahora - pagosCache.timestamp) / 1000)
      });
    }
    
    console.log('🔄 [CACHE] Cargando datos frescos de Firebase...');
    
    const { 
      prestamoID, 
      clienteID, 
      fechaInicio, 
      fechaFin, 
      limit = 9999,
      offset = 0,
      tipoPago,
      modoCalculo
    } = req.query;
    
    let query = db.collection('pagos');

    if (prestamoID) {
      query = query.where('prestamoID', '==', prestamoID);
    }
    if (clienteID) {
      query = query.where('clienteID', '==', clienteID);
    }
    if (tipoPago) {
      query = query.where('tipoPago', '==', tipoPago);
    }
    if (modoCalculo) {
      query = query.where('modoCalculo', '==', modoCalculo);
    }
    
    // 🔥 MANEJO CORREGIDO DE FECHAS EN DD-MM-YYYY
    if (fechaInicio && fechaFin) {
      const fechaInicioObj = parseFechaDDMMYYYY(fechaInicio);
      const fechaFinObj = parseFechaDDMMYYYY(fechaFin);
      
      if (fechaInicioObj && fechaFinObj) {
        console.log('📅 Filtro por fecha:', { fechaInicio, fechaFin });
      }
    }

    query = query.orderBy('fechaPago', 'desc')
                 .limit(parseInt(limit));

    const pagosSnapshot = await query.get();
    
    console.log(`✅ Encontrados ${pagosSnapshot.size} pagos en total`);
    
    const pagos = [];
    let estadisticas = {
      totalMonto: 0,
      totalInteres: 0,
      totalCapital: 0,
      totalMora: 0,
      totalPagosManuales: 0,
      totalPagosAutomaticos: 0,
      totalPagosNormal: 0,
      totalPagosAdelantado: 0,
      totalPagosMora: 0,
      totalPagosAbono: 0
    };

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    let fechaInicioObj = null;
    let fechaFinObj = null;
    
    if (fechaInicio) {
      fechaInicioObj = parseFechaDDMMYYYY(fechaInicio);
      if (fechaInicioObj) fechaInicioObj.setHours(0, 0, 0, 0);
    }
    if (fechaFin) {
      fechaFinObj = parseFechaDDMMYYYY(fechaFin);
      if (fechaFinObj) fechaFinObj.setHours(23, 59, 59, 999);
    }

    pagosSnapshot.forEach(doc => {
      const pagoData = doc.data();
      
      // 🔥 FILTRAR POR FECHA EN MEMORIA
      if (fechaInicioObj || fechaFinObj) {
        let fechaPagoDate = null;
        if (typeof pagoData.fechaPago === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(pagoData.fechaPago)) {
          const [d, m, y] = pagoData.fechaPago.split('-');
          fechaPagoDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        } else if (pagoData.fechaPago?.toDate) {
          fechaPagoDate = pagoData.fechaPago.toDate();
        } else if (pagoData.fechaPago instanceof Date) {
          fechaPagoDate = pagoData.fechaPago;
        }
        
        if (fechaPagoDate) {
          if (fechaInicioObj && fechaPagoDate < fechaInicioObj) return;
          if (fechaFinObj && fechaPagoDate > fechaFinObj) return;
        } else {
          console.warn('⚠️ No se pudo parsear fecha para filtro:', pagoData.fechaPago);
        }
      }
      
      let fechaPagoFormatted = 'N/A';
      if (pagoData.fechaPago) {
        if (typeof pagoData.fechaPago === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(pagoData.fechaPago)) {
          const [d, m, y] = pagoData.fechaPago.split('-');
          const fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
          fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
        } else if (typeof pagoData.fechaPago === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(pagoData.fechaPago)) {
          const [y, m, d] = pagoData.fechaPago.split('-');
          const fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
          fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
        } else if (pagoData.fechaPago?.toDate) {
          fechaPagoFormatted = pagoData.fechaPago.toDate().toLocaleDateString('es-DO');
        } else if (pagoData.fechaPago instanceof Date) {
          fechaPagoFormatted = pagoData.fechaPago.toLocaleDateString('es-DO');
        }
      }
      
      const montoTotal = (pagoData.montoCapital || 0) + (pagoData.montoInteres || 0) + (pagoData.montoMora || 0);
      
      const pagoConFormato = { 
        id: doc.id, 
        ...pagoData,
        fechaPagoFormatted,
        fechaPagoISO: typeof pagoData.fechaPago === 'string' ? `${pagoData.fechaPago}T00:00:00.000Z` : pagoData.fechaPago?.toDate?.().toISOString() || null
      };
      
      pagos.push(pagoConFormato);
      
      estadisticas.totalMonto += montoTotal;
      estadisticas.totalInteres += pagoData.montoInteres || 0;
      estadisticas.totalCapital += pagoData.montoCapital || 0;
      estadisticas.totalMora += pagoData.montoMora || 0;
      
      if (pagoData.modoManual) {
        estadisticas.totalPagosManuales++;
      } else {
        estadisticas.totalPagosAutomaticos++;
      }
      
      const tipo = pagoData.tipoPago || 'normal';
      if (tipo === 'normal') estadisticas.totalPagosNormal++;
      else if (tipo === 'adelantado') estadisticas.totalPagosAdelantado++;
      else if (tipo === 'mora') estadisticas.totalPagosMora++;
      else if (tipo === 'abono') estadisticas.totalPagosAbono++;
    });

    console.log(`📊 Total pagos devueltos: ${pagos.length}`);

    // 🔥 GUARDAR EN CACHÉ
    pagosCache.data = pagos;
    pagosCache.timestamp = ahora;
    pagosCache.estadisticas = estadisticas;
    console.log(`💾 [CACHE] Datos guardados en caché (${pagos.length} pagos)`);

    res.json({
      success: true,
      data: pagos,
      estadisticas: estadisticas,
      count: pagos.length,
      fromCache: false,
      paginacion: {
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// GET /api/pagos/prestamo/:prestamoID - Obtener pagos de un préstamo
// ============================================
router.get('/prestamo/:prestamoID', async (req, res) => {
  try {
    const { limit = 9999 } = req.query;
    const prestamoID = req.params.prestamoID;
    
    console.log('📋 Buscando pagos para préstamo:', prestamoID);
    
    const prestamoDoc = await db.collection('prestamos').doc(prestamoID).get();
    if (!prestamoDoc.exists) {
      console.log('❌ Préstamo no encontrado:', prestamoID);
      return res.status(404).json({
        success: false,
        error: 'Préstamo no encontrado'
      });
    }
    
    let query = db.collection('pagos')
      .where('prestamoID', '==', prestamoID)
      .orderBy('fechaPago', 'desc')
      .limit(parseInt(limit));

    const pagosSnapshot = await query.get();
    
    console.log(`✅ Encontrados ${pagosSnapshot.size} pagos para préstamo ${prestamoID}`);
    
    const pagos = [];
    let totalMonto = 0, totalInteres = 0, totalCapital = 0, totalMora = 0;

    for (const doc of pagosSnapshot.docs) {
      try {
        const pagoData = doc.data();
        
        let fechaPagoFormatted = 'N/A';
        let fechaPagoISO = null;
        
        if (pagoData.fechaPago) {
          try {
            let fechaDate;
            if (typeof pagoData.fechaPago === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(pagoData.fechaPago)) {
              const [d, m, y] = pagoData.fechaPago.split('-');
              fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
              fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
              fechaPagoISO = `${y}-${m}-${d}T00:00:00.000Z`;
            } 
            else if (typeof pagoData.fechaPago === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(pagoData.fechaPago)) {
              const [y, m, d] = pagoData.fechaPago.split('-');
              fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
              fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
              fechaPagoISO = `${y}-${m}-${d}T00:00:00.000Z`;
            } else if (typeof pagoData.fechaPago === 'object') {
              if (pagoData.fechaPago.toDate && typeof pagoData.fechaPago.toDate === 'function') {
                fechaDate = pagoData.fechaPago.toDate();
              } else if (pagoData.fechaPago._seconds !== undefined) {
                fechaDate = new Date(pagoData.fechaPago._seconds * 1000);
              } else if (pagoData.fechaPago.seconds !== undefined) {
                fechaDate = new Date(pagoData.fechaPago.seconds * 1000);
              } else {
                fechaDate = new Date(pagoData.fechaPago);
              }
              if (!isNaN(fechaDate.getTime())) {
                fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
                fechaPagoISO = fechaDate.toISOString();
              }
            } else if (typeof pagoData.fechaPago === 'string') {
              fechaDate = new Date(pagoData.fechaPago);
              if (!isNaN(fechaDate.getTime())) {
                fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
                fechaPagoISO = fechaDate.toISOString();
              }
            }
          } catch (e) {
            console.error(`Error formateando fecha para pago ${doc.id}:`, e);
          }
        }
        
        const pago = {
          id: doc.id,
          ...pagoData,
          fechaPagoFormatted,
          fechaPagoISO
        };
        
        pagos.push(pago);
        
        totalMonto += (pagoData.montoCapital || 0) + (pagoData.montoInteres || 0) + (pagoData.montoMora || 0);
        totalInteres += pagoData.montoInteres || 0;
        totalCapital += pagoData.montoCapital || 0;
        totalMora += pagoData.montoMora || 0;
        
      } catch (docError) {
        console.error(`Error procesando documento ${doc.id}:`, docError);
      }
    }

    res.json({
      success: true,
      data: {
        pagos: pagos,
        resumen: {
          totalPagos: pagos.length,
          totalMonto: totalMonto,
          totalInteres: totalInteres,
          totalCapital: totalCapital,
          totalMora: totalMora
        }
      },
      count: pagos.length
    });
    
  } catch (error) {
    console.error('❌ Error fetching payments:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// ============================================
// GET /api/pagos/:id - Obtener un pago específico
// ============================================
router.get('/:id', async (req, res) => {
  try {
    const pagoDoc = await db.collection('pagos').doc(req.params.id).get();
    
    if (!pagoDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Pago no encontrado'
      });
    }

    const pagoData = pagoDoc.data();
    
    const prestamoDoc = await db.collection('prestamos').doc(pagoData.prestamoID).get();
    let prestamo = null;
    
    if (prestamoDoc.exists) {
      const prestamoData = prestamoDoc.data();
      const prestamoObj = new Prestamo({ id: prestamoDoc.id, ...prestamoData });
      prestamo = {
        id: prestamoDoc.id,
        montoPrestado: prestamoData.montoPrestado,
        interesPercent: prestamoData.interesPercent,
        frecuencia: prestamoData.frecuencia,
        capitalRestante: prestamoData.capitalRestante,
        resumenDeuda: prestamoObj.obtenerResumenDeuda()
      };
    }
    
    let fechaPagoFormatted = 'N/A';
    if (pagoData.fechaPago) {
      if (typeof pagoData.fechaPago === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(pagoData.fechaPago)) {
        const [d, m, y] = pagoData.fechaPago.split('-');
        const fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
      } else if (typeof pagoData.fechaPago === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(pagoData.fechaPago)) {
        const [y, m, d] = pagoData.fechaPago.split('-');
        const fechaDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        fechaPagoFormatted = fechaDate.toLocaleDateString('es-DO');
      } else if (pagoData.fechaPago?.toDate) {
        fechaPagoFormatted = pagoData.fechaPago.toDate().toLocaleDateString('es-DO');
      }
    }

    res.json({
      success: true,
      data: {
        ...pagoData,
        prestamo: prestamo,
        fechaPagoFormatted,
        fechaPagoISO: typeof pagoData.fechaPago === 'string' ? `${pagoData.fechaPago}T00:00:00.000Z` : pagoData.fechaPago?.toDate?.().toISOString() || null
      }
    });
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// DELETE /api/pagos/:id - Eliminar pago (con reversión)
// ============================================
router.delete('/:id', async (req, res) => {
  try {
    const pagoDoc = await db.collection('pagos').doc(req.params.id).get();
    
    if (!pagoDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Pago no encontrado'
      });
    }

    const pago = pagoDoc.data();
    
    const prestamoDoc = await db.collection('prestamos').doc(pago.prestamoID).get();
    if (prestamoDoc.exists) {
      const prestamo = new Prestamo({ id: prestamoDoc.id, ...prestamoDoc.data() });
      
      const nuevoCapital = prestamo.capitalRestante + (pago.montoCapital || 0);
      const nuevaFechaUltimoPago = prestamo.historialPagos?.length > 1 
        ? prestamo.historialPagos[prestamo.historialPagos.length - 2]?.fecha 
        : null;
      
      const actualizaciones = {
        capitalRestante: nuevoCapital,
        estado: nuevoCapital <= 0 ? 'completado' : 'activo',
        fechaActualizacion: new Date()
      };
      
      if (nuevaFechaUltimoPago) {
        actualizaciones.fechaUltimoPago = nuevaFechaUltimoPago;
      }
      
      await db.collection('prestamos').doc(pago.prestamoID).update(actualizaciones);
      
      const comisionesSnapshot = await db.collection('comisiones')
        .where('pagoID', '==', pagoDoc.id)
        .get();
      
      const batch = db.batch();
      comisionesSnapshot.forEach(comDoc => {
        batch.delete(comDoc.ref);
      });
      await batch.commit();
    }

    await pagoDoc.ref.delete();

    // 🔥 INVALIDAR CACHÉ DESPUÉS DE ELIMINAR PAGO
    invalidarCachePagos();

    res.json({
      success: true,
      message: 'Pago eliminado exitosamente y préstamo revertido'
    });
  } catch (error) {
    console.error('Error deleting payment:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// POST /api/pagos/recordatorios - Enviar recordatorios manualmente
// ============================================
router.post('/recordatorios', async (req, res) => {
  try {
    await enviarRecordatoriosAutomaticos();
    res.json({
      success: true,
      message: 'Recordatorios enviados exitosamente'
    });
  } catch (error) {
    console.error('Error enviando recordatorios:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// GET /api/pagos/resumen/:clienteID - Resumen de pagos por cliente
// ============================================
router.get('/resumen/:clienteID', async (req, res) => {
  try {
    const { clienteID } = req.params;
    
    const pagosSnapshot = await db.collection('pagos')
      .where('clienteID', '==', clienteID)
      .orderBy('fechaPago', 'desc')
      .get();
    
    let resumen = {
      totalPagos: 0,
      totalCapital: 0,
      totalInteres: 0,
      totalMora: 0,
      ultimoPago: null,
      pagosPorTipo: {
        normal: 0,
        adelantado: 0,
        mora: 0
      }
    };
    
    pagosSnapshot.forEach(doc => {
      const pago = doc.data();
      resumen.totalPagos++;
      resumen.totalCapital += pago.montoCapital || 0;
      resumen.totalInteres += pago.montoInteres || 0;
      resumen.totalMora += pago.montoMora || 0;
      
      if (pago.tipoPago && resumen.pagosPorTipo[pago.tipoPago] !== undefined) {
        resumen.pagosPorTipo[pago.tipoPago]++;
      }
      
      if (!resumen.ultimoPago || (typeof pago.fechaPago === 'string' ? pago.fechaPago > resumen.ultimoPago : new Date(pago.fechaPago) > new Date(resumen.ultimoPago))) {
        resumen.ultimoPago = pago.fechaPago;
      }
    });
    
    res.json({
      success: true,
      data: resumen
    });
  } catch (error) {
    console.error('Error fetching payment summary:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// Función para enviar recordatorios automáticos
// ============================================
async function enviarRecordatoriosAutomaticos() {
  try {
    const hoy = new Date();
    const enTresDias = new Date();
    enTresDias.setDate(hoy.getDate() + 3);

    const prestamosSnapshot = await db.collection('prestamos')
      .where('estado', '==', 'activo')
      .where('fechaProximoPago', '>=', hoy)
      .where('fechaProximoPago', '<=', enTresDias)
      .get();

    console.log(`📱 Enviando recordatorios para ${prestamosSnapshot.size} préstamos`);

    for (const doc of prestamosSnapshot.docs) {
      const prestamo = doc.data();
      const prestamoObj = new Prestamo({ id: doc.id, ...prestamo });
      const resumen = prestamoObj.obtenerResumenDeuda();
      
      const clienteDoc = await db.collection('clientes').doc(prestamo.clienteID).get();
      
      if (clienteDoc.exists) {
        const cliente = clienteDoc.data();
        
        const mensaje = `Hola ${cliente.nombre}, le recordamos que tiene un pago pendiente de RD$ ${resumen.interesAdeudado.toLocaleString()} correspondiente a los intereses de su préstamo. 
Capital restante: RD$ ${prestamo.capitalRestante.toLocaleString()}
Próximo pago: ${new Date(prestamo.fechaProximoPago).toLocaleDateString()}
¡Gracias por su puntualidad! - EYS Inversiones`;
        
        console.log(`📱 Recordatorio para: ${cliente.nombre} - ${cliente.celular}`);
        
        const notificacion = {
          tipo: 'recordatorio_pago',
          destinatario: cliente.nombre,
          telefono: cliente.celular,
          mensaje: mensaje,
          prestamoID: prestamo.id,
          fechaEnvio: new Date(),
          enviada: true,
          fechaProgramada: hoy,
          resumenDeuda: resumen
        };

        await db.collection('notificaciones').add(notificacion);
      }
    }
  } catch (error) {
    console.error('Error enviando recordatorios:', error);
  }
}

module.exports = router;