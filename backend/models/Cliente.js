class Cliente {
  constructor({
    id = null,
    nombre,
    nombreOriginal = null,
    cedula,
    edad,
    celular,
    email = '',
    trabajo = '',
    lugarTrabajo = '',
    sueldo = 0,
    puesto = '',
    puestoCliente = '',
    fechaIngreso = null,
    bancoCliente = '',
    cuentaCliente = '',
    tipoCuenta = 'ahorro',
    direccion = '',
    sector = '',
    provincia = '',
    pais = 'República Dominicana',
    cedulaFotos = null,
    fotoUrl = null,
    foto = null,
    activo = true,
    // Campos nuevos (opcionales)
    fechaNacimiento = null,
    estadoCivil = '',
    ocupacion = '',
    ingresosAdicionales = 0,
    gastosMensuales = 0,
    referenciasPersonales = [],
    documentos = [],
    notas = '',
    scoreCrediticio = null,
    // Metadatos
    creadoPor = null,
    fechaCreacion = new Date(),
    fechaActualizacion = null,
    fechaEliminacion = null,
    idAnterior = null
  }) {
    this.id = id;
    this.nombre = nombre;
    this.nombreOriginal = nombreOriginal || nombre;
    this.cedula = this.normalizarCedula(cedula);
    this.edad = this.normalizarNumero(edad);
    this.celular = this.normalizarCelular(celular);
    this.email = email;
    this.trabajo = trabajo || lugarTrabajo;
    this.lugarTrabajo = lugarTrabajo || trabajo;
    this.sueldo = this.normalizarNumero(sueldo);
    this.puesto = puesto || puestoCliente;
    this.puestoCliente = puestoCliente || puesto;
    this.fechaIngreso = fechaIngreso;
    this.bancoCliente = bancoCliente;
    this.cuentaCliente = cuentaCliente;
    this.tipoCuenta = tipoCuenta;
    this.direccion = direccion;
    this.sector = sector;
    this.provincia = provincia;
    this.pais = pais;
    this.cedulaFotos = cedulaFotos;
    this.fotoUrl = fotoUrl || foto || null;
    this.foto = this.fotoUrl; // compatibilidad
    this.activo = activo;
    this.fechaNacimiento = fechaNacimiento;
    this.estadoCivil = estadoCivil;
    this.ocupacion = ocupacion;
    this.ingresosAdicionales = this.normalizarNumero(ingresosAdicionales);
    this.gastosMensuales = this.normalizarNumero(gastosMensuales);
    this.referenciasPersonales = Array.isArray(referenciasPersonales) ? referenciasPersonales : [];
    this.documentos = Array.isArray(documentos) ? documentos : [];
    this.notas = notas;
    this.scoreCrediticio = scoreCrediticio;
    this.creadoPor = creadoPor;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
    this.fechaEliminacion = fechaEliminacion;
    this.idAnterior = idAnterior;
  }

  normalizarCedula(cedula) {
    if (!cedula) return '';
    const limpio = String(cedula).replace(/\D/g, '');
    if (limpio.length === 11) {
      return `${limpio.slice(0, 3)}-${limpio.slice(3, 10)}-${limpio.slice(10)}`;
    }
    return String(cedula).trim();
  }

  normalizarCelular(celular) {
    if (!celular) return '';
    const limpio = String(celular).replace(/\D/g, '');
    if (limpio.length === 10) {
      return `${limpio.slice(0, 3)}-${limpio.slice(3, 6)}-${limpio.slice(6)}`;
    }
    if (limpio.length === 11 && limpio.startsWith('1')) {
      return `+${limpio.slice(0, 1)}-${limpio.slice(1, 4)}-${limpio.slice(4, 7)}-${limpio.slice(7)}`;
    }
    return String(celular).trim();
  }

  normalizarNumero(valor) {
    if (valor === null || valor === undefined || valor === '') return 0;
    if (typeof valor === 'number') return valor;
    const limpio = String(valor).replace(/[^\d.-]/g, '');
    const num = parseFloat(limpio);
    return isNaN(num) ? 0 : num;
  }

  validar() {
    const errors = [];

    if (!this.nombre || this.nombre.trim().length < 2) {
      errors.push('El nombre es obligatorio y debe tener al menos 2 caracteres');
    }

    if (!this.cedula || this.cedula.trim().length < 5) {
      errors.push('La cédula es obligatoria');
    }

    if (!this.celular || this.celular.replace(/\D/g, '').length < 10) {
      errors.push('El celular es obligatorio y debe tener al menos 10 dígitos');
    }

    if (this.edad && (this.edad < 18 || this.edad > 100)) {
      errors.push('La edad debe estar entre 18 y 100 años');
    }

    if (this.email && !/\S+@\S+\.\S+/.test(this.email)) {
      errors.push('El formato del email es inválido');
    }

    if (errors.length > 0) {
      throw new Error(errors.join(', '));
    }

    return true;
  }
}

module.exports = Cliente;