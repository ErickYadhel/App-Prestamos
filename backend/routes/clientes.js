const express = require('express');
const admin = require('firebase-admin');
const Cliente = require('../models/Cliente');
const router = express.Router();
const { notificarClienteNuevo } = require('../services/notificationService');

const db = admin.firestore();

// ============================================
// FUNCIÓN PARA GENERAR ID LIMPIO
// ============================================
const generarIdCliente = (nombre) => {
  const limpio = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  const pascalCase = limpio
    .split(' ')
    .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
    .join('');

  return pascalCase;
};

const generarIdUnico = async (nombreBase, contador = 0) => {
  let idBase = generarIdCliente(nombreBase);
  if (contador > 0) idBase = `${idBase}${contador}`;

  const docRef = db.collection('clientes').doc(idBase);
  const docSnap = await docRef.get();

  if (docSnap.exists) return generarIdUnico(nombreBase, contador + 1);
  return idBase;
};

// ============================================
// POST /api/clientes - Crear cliente
// ============================================
router.post('/', async (req, res) => {
  try {
    const clienteData = req.body;
    console.log('Creando nuevo cliente:', clienteData);

    if (!clienteData.nombre || clienteData.nombre.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'El nombre es obligatorio y debe tener al menos 2 caracteres'
      });
    }

    const cliente = new Cliente(clienteData);
    cliente.validar();

    // Verificar cédula duplicada
    const cedulaExistente = await db.collection('clientes')
      .where('cedula', '==', cliente.cedula)
      .get();

    if (!cedulaExistente.empty) {
      return res.status(400).json({
        success: false,
        error: 'Ya existe un cliente con esta cédula'
      });
    }

    const idPersonalizado = await generarIdUnico(clienteData.nombre);
    console.log(`📝 ID generado: ${idPersonalizado}`);

    const docRef = db.collection('clientes').doc(idPersonalizado);
    cliente.id = idPersonalizado;
    cliente.fechaCreacion = new Date();
    cliente.activo = true;
    cliente.nombreOriginal = clienteData.nombre;

    await docRef.set({ ...cliente });
    console.log('✅ Cliente creado:', idPersonalizado);

    await notificarClienteNuevo({ id: idPersonalizado, ...cliente });

    res.status(201).json({
      success: true,
      data: { id: idPersonalizado, ...cliente },
      message: 'Cliente creado exitosamente'
    });
  } catch (error) {
    console.error('❌ Error creando cliente:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============================================
// PUT /api/clientes/:id - Actualizar cliente
// 🔥 OPCIÓN A: ID FIJO (no migra al cambiar nombre)
// ============================================
router.put('/:id', async (req, res) => {
  try {
    const clienteData = req.body;
    const clienteId = req.params.id;
    console.log('Actualizando cliente:', clienteId, clienteData);

    const clienteRef = db.collection('clientes').doc(clienteId);
    const clienteDoc = await clienteRef.get();

    if (!clienteDoc.exists) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }

    const datosActuales = clienteDoc.data();

    // Verificar cédula duplicada en otro cliente
    if (clienteData.cedula && clienteData.cedula !== datosActuales.cedula) {
      const cedulaExistente = await db.collection('clientes')
        .where('cedula', '==', clienteData.cedula)
        .get();

      if (!cedulaExistente.empty) {
        return res.status(400).json({
          success: false,
          error: 'Ya existe otro cliente con esta cédula'
        });
      }
    }

    // 🔥 OPCIÓN A: Si el nombre cambió, solo actualizamos nombre y nombreOriginal
    // El ID del documento NO cambia (mantiene compatibilidad con préstamos/pagos)
    const clienteActualizado = new Cliente({
      ...datosActuales,
      ...clienteData,
      id: clienteId,
      fechaCreacion: datosActuales.fechaCreacion,
      fechaActualizacion: new Date()
    });

    await clienteRef.update({ ...clienteActualizado });

    console.log('✅ Cliente actualizado:', clienteId);

    res.json({
      success: true,
      data: { id: clienteId, ...clienteActualizado },
      message: 'Cliente actualizado exitosamente'
    });
  } catch (error) {
    console.error('❌ Error actualizando cliente:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============================================
// GET /api/clientes/:id - Obtener cliente
// ============================================
router.get('/:id', async (req, res) => {
  try {
    const clienteDoc = await db.collection('clientes').doc(req.params.id).get();

    if (!clienteDoc.exists) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }

    res.json({
      success: true,
      data: { id: clienteDoc.id, ...clienteDoc.data() }
    });
  } catch (error) {
    console.error('Error obteniendo cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GET /api/clientes/:id/prestamos - Préstamos del cliente
// ⚠️ Requiere índice: prestamos (clienteID ASC, fechaPrestamo DESC)
// ============================================
router.get('/:id/prestamos', async (req, res) => {
  try {
    const clienteId = req.params.id;

    const snapshot = await db.collection('prestamos')
      .where('clienteID', '==', clienteId)
      .orderBy('fechaPrestamo', 'desc')
      .get();

    const prestamos = [];
    snapshot.forEach(doc => {
      prestamos.push({ id: doc.id, ...doc.data() });
    });

    res.json({ success: true, data: prestamos, count: prestamos.length });
  } catch (error) {
    console.error('Error obteniendo préstamos del cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GET /api/clientes/:id/pagos - Pagos del cliente
// ⚠️ Requiere índice: pagos (clienteID ASC, fechaPago DESC)
// ============================================
router.get('/:id/pagos', async (req, res) => {
  try {
    const clienteId = req.params.id;

    const snapshot = await db.collection('pagos')
      .where('clienteID', '==', clienteId)
      .orderBy('fechaPago', 'desc')
      .get();

    const pagos = [];
    snapshot.forEach(doc => {
      pagos.push({ id: doc.id, ...doc.data() });
    });

    res.json({ success: true, data: pagos, count: pagos.length });
  } catch (error) {
    console.error('Error obteniendo pagos del cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GET /api/clientes/:id/resumen - Resumen financiero del cliente
// ============================================
router.get('/:id/resumen', async (req, res) => {
  try {
    const clienteId = req.params.id;

    const [prestamosSnap, pagosSnap] = await Promise.all([
      db.collection('prestamos').where('clienteID', '==', clienteId).get(),
      db.collection('pagos').where('clienteID', '==', clienteId).get()
    ]);

    let totalPrestado = 0;
    let capitalPendiente = 0;
    let prestamosActivos = 0;
    let prestamosCompletados = 0;
    let comisionesGeneradas = 0;

    prestamosSnap.forEach(doc => {
      const p = doc.data();
      totalPrestado += Number(p.montoPrestado || 0);
      capitalPendiente += Number(p.capitalRestante || 0);
      if (p.estado === 'activo') prestamosActivos++;
      if (p.estado === 'completado') prestamosCompletados++;
    });

    let totalPagado = 0;
    let totalInteresPagado = 0;
    let totalCapitalPagado = 0;
    let totalMoraPagada = 0;

    pagosSnap.forEach(doc => {
      const p = doc.data();
      totalPagado += Number(p.montoTotal || 0);
      totalInteresPagado += Number(p.montoInteres || 0);
      totalCapitalPagado += Number(p.montoCapital || 0);
      totalMoraPagada += Number(p.montoMora || 0);
    });

    // Comisiones: solo si el préstamo tiene generarComision
    prestamosSnap.forEach(doc => {
      const p = doc.data();
      if (p.generarComision && p.garanteID) {
        // Aproximado: interés total * % comisión
        const interesGenerado = Number(p.montoPrestado || 0) - Number(p.capitalRestante || 0);
        comisionesGeneradas += interesGenerado * (Number(p.porcentajeComision || 50) / 100);
      }
    });

    res.json({
      success: true,
      data: {
        totalPrestamos: prestamosSnap.size,
        prestamosActivos,
        prestamosCompletados,
        totalPrestado,
        capitalPendiente,
        totalPagado,
        totalInteresPagado,
        totalCapitalPagado,
        totalMoraPagada,
        comisionesGeneradas,
        totalPagos: pagosSnap.size
      }
    });
  } catch (error) {
    console.error('Error obteniendo resumen del cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// DELETE /api/clientes/:id - Soft delete
// ============================================
router.delete('/:id', async (req, res) => {
  try {
    const clienteRef = db.collection('clientes').doc(req.params.id);
    const clienteDoc = await clienteRef.get();

    if (!clienteDoc.exists) {
      return res.status(404).json({ success: false, error: 'Cliente no encontrado' });
    }

    await clienteRef.update({
      activo: false,
      fechaEliminacion: new Date()
    });

    res.json({ success: true, message: 'Cliente eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando cliente:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// ============================================
// GET /api/clientes - Listar clientes activos
// ============================================
router.get('/', async (req, res) => {
  try {
    const clientesSnapshot = await db.collection('clientes')
      .where('activo', '==', true)
      .get();

    const clientes = [];
    clientesSnapshot.forEach(doc => {
      clientes.push({ id: doc.id, ...doc.data() });
    });

    clientes.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));

    res.json({ success: true, data: clientes, count: clientes.length });
  } catch (error) {
    console.error('Error obteniendo clientes:', error);

    try {
      const clientesSnapshot = await db.collection('clientes').get();
      const clientes = [];
      clientesSnapshot.forEach(doc => {
        const data = doc.data();
        if (data.activo !== false) clientes.push({ id: doc.id, ...data });
      });
      clientes.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
      res.json({ success: true, data: clientes, count: clientes.length });
    } catch (fallbackError) {
      res.status(500).json({ success: false, error: fallbackError.message });
    }
  }
});

module.exports = router;