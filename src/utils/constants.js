// backend/src/utils/constants.js

/**
 * Tipos de usuario en el sistema
 */
export const USER_TYPES = {
  REQUESTER: 'solicitante',
  PROVIDER: 'prestador'
};

/**
 * Estados posibles de una solicitud de servicio
 */
export const SERVICE_STATUS = {
  PENDING: 'pendiente',
  IN_PROGRESS: 'en_progreso',
  COMPLETED: 'completado',
  CANCELLED: 'cancelado'
};

/**
 * Tipos de suscripción para prestadores
 */
export const SUBSCRIPTION_TYPES = {
  FREE: 'gratuito',
  BASIC: 'basico',
  PREMIUM: 'premium'
};

/**
 * Rubros/Categorías de servicios disponibles
 */
export const RUBROS = [
  'Plomería',
  'Electricidad',
  'Carpintería',
  'Pintura',
  'Jardinería',
  'Limpieza',
  'Mudanzas',
  'Reparación de PC',
  'Clases Particulares',
  'Cerrajería',
  'Gas',
  'Aire Acondicionado',
  'Construcción',
  'Techista',
  'Herrería',
  'Albañilería',
  'Diseño Gráfico',
  'Fotografía',
  'Catering',
  'Mecánica',
  'Tapicería',
  'Veterinaria',
  'Peluquería/Barbería',
  'Masajes',
  'Entrenador Personal',
  'Delivery',
  'Paseo de Mascotas',
  'Niñera/Cuidado',
  'Traducción',
  'Asesoría Legal',
  'Contabilidad',
  'Marketing Digital',
  'Desarrollo Web',
  'Reparación de Celulares',
  'Instalación de Pisos',
  'Impermeabilización',
  'Fumigación',
  'Seguridad',
  'Sonido/DJ',
  'Animación de Eventos',
  'Otro'
];

/**
 * Principales ciudades de Argentina
 */
export const CIUDADES_ARGENTINA = [
  'Buenos Aires',
  'Córdoba',
  'Rosario',
  'Mendoza',
  'San Miguel de Tucumán',
  'La Plata',
  'Mar del Plata',
  'Salta',
  'Santa Fe',
  'San Juan',
  'Resistencia',
  'Neuquén',
  'Santiago del Estero',
  'Corrientes',
  'Posadas',
  'San Salvador de Jujuy',
  'Bahía Blanca',
  'Paraná',
  'Formosa',
  'San Luis',
  'Catamarca',
  'La Rioja',
  'Río Cuarto',
  'Comodoro Rivadavia',
  'San Carlos de Bariloche',
  'Quilmes',
  'San Nicolás',
  'Concordia',
  'Trelew',
  'Villa María'
];

/**
 * Rangos de calificación
 */
export const RATING_RANGE = {
  MIN: 1,
  MAX: 5
};

/**
 * Límites de suscripciones
 */
export const SUBSCRIPTION_LIMITS = {
  FREE: {
    maxRequests: 3,           // Máximo de solicitudes por mes
    canSeeUrgent: false,      // No puede ver servicios urgentes
    responseTime: 60,         // Minutos antes de poder responder
    featured: false,          // No aparece destacado
    maxRubros: 2             // Máximo de rubros permitidos
  },
  BASIC: {
    maxRequests: 15,
    canSeeUrgent: true,
    responseTime: 15,
    featured: false,
    maxRubros: 5
  },
  PREMIUM: {
    maxRequests: -1,          // Ilimitado
    canSeeUrgent: true,
    responseTime: 0,          // Inmediato
    featured: true,
    maxRubros: -1            // Ilimitado
  }
};

/**
 * Precios de suscripciones (en pesos argentinos)
 */
export const SUBSCRIPTION_PRICES = {
  FREE: 0,
  BASIC: 5000,              // Por mes
  PREMIUM: 10000            // Por mes
};

/**
 * Precio del servicio urgente
 */
export const URGENT_SERVICE_PRICE = 2000;

/**
 * Precio de espacios publicitarios
 */
export const ADVERTISING_PRICE = 10000;

/**
 * Configuración de paginación
 */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
};

/**
 * Límites de rate limiting
 */
export const RATE_LIMITS = {
  GENERAL: {
    windowMs: 15 * 60 * 1000,  // 15 minutos
    max: 100                    // 100 peticiones
  },
  AUTH: {
    windowMs: 15 * 60 * 1000,
    max: 5                      // 5 intentos de login
  },
  CREATE_REQUEST: {
    windowMs: 60 * 60 * 1000,  // 1 hora
    max: 10                     // 10 solicitudes por hora
  }
};

/**
 * Configuración de JWT
 */
export const JWT_CONFIG = {
  EXPIRE_TIME: '7d',
  REFRESH_EXPIRE_TIME: '30d'
};

/**
 * Mensajes de error comunes
 */
export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'No autorizado. Por favor inicia sesión.',
  FORBIDDEN: 'No tienes permisos para realizar esta acción.',
  NOT_FOUND: 'Recurso no encontrado.',
  VALIDATION_ERROR: 'Error de validación en los datos proporcionados.',
  SERVER_ERROR: 'Error interno del servidor.',
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos.',
  EMAIL_EXISTS: 'El email ya está registrado.',
  WEAK_PASSWORD: 'La contraseña debe tener al menos 6 caracteres.',
  INVALID_EMAIL: 'Email inválido.',
  REQUIRED_FIELDS: 'Todos los campos obligatorios deben ser completados.',
  SERVICE_UNAVAILABLE: 'La solicitud no está disponible o ya fue tomada.',
  ALREADY_RATED: 'Ya has calificado este servicio.',
  CANNOT_RATE: 'Solo puedes calificar servicios completados.',
  SUBSCRIPTION_LIMIT: 'Has alcanzado el límite de tu suscripción.',
  INVALID_RATING: 'La calificación debe estar entre 1 y 5.'
};

/**
 * Mensajes de éxito comunes
 */
export const SUCCESS_MESSAGES = {
  REGISTER: 'Usuario registrado exitosamente.',
  LOGIN: 'Inicio de sesión exitoso.',
  CREATED: 'Creado exitosamente.',
  UPDATED: 'Actualizado exitosamente.',
  DELETED: 'Eliminado exitosamente.',
  REQUEST_CREATED: 'Solicitud de servicio creada exitosamente.',
  REQUEST_ACCEPTED: 'Solicitud aceptada exitosamente.',
  RATING_CREATED: 'Calificación registrada exitosamente.',
  PASSWORD_CHANGED: 'Contraseña cambiada exitosamente.'
};

/**
 * Expresiones regulares útiles
 */
export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_AR: /^(\+54)?(\s)?(\d{2,4})(\s)?(\d{6,8})$/,  // Formato argentino
  PASSWORD: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{6,}$/  // Min 6 chars, 1 letra, 1 número
};

/**
 * Configuración de archivos
 */
export const FILE_CONFIG = {
  MAX_SIZE: 5 * 1024 * 1024,  // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp']
};

/**
 * URLs y enlaces
 */
export const URLS = {
  FRONTEND_DEV: 'http://localhost:5173',
  FRONTEND_PROD: 'https://tudominio.com',
  WHATSAPP_BASE: 'https://wa.me/54'
};

/**
 * Configuración de notificaciones
 */
export const NOTIFICATION_TYPES = {
  NEW_REQUEST: 'nueva_solicitud',
  REQUEST_ACCEPTED: 'solicitud_aceptada',
  REQUEST_COMPLETED: 'solicitud_completada',
  NEW_RATING: 'nueva_calificacion',
  SUBSCRIPTION_EXPIRING: 'suscripcion_por_vencer'
};

/**
 * Días de la semana en español
 */
export const DIAS_SEMANA = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado'
];

/**
 * Meses del año en español
 */
export const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
];

/**
 * Provincias de Argentina
 */
export const PROVINCIAS = [
  'Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
  'Ciudad Autónoma de Buenos Aires'
];

/**
 * HTTP Status Codes más comunes
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500
};

/**
 * Roles adicionales (para futuro)
 */
export const USER_ROLES = {
  ...USER_TYPES,
  ADMIN: 'admin',
  MODERATOR: 'moderador'
};

/**
 * Configuración de geolocalización
 */
export const GEO_CONFIG = {
  DEFAULT_RADIUS_KM: 10,
  MAX_RADIUS_KM: 50,
  EARTH_RADIUS_KM: 6371
};

/**
 * Configuración de tiempo
 */
export const TIME_CONFIG = {
  HOUR_MS: 60 * 60 * 1000,
  DAY_MS: 24 * 60 * 60 * 1000,
  WEEK_MS: 7 * 24 * 60 * 60 * 1000,
  MONTH_MS: 30 * 24 * 60 * 60 * 1000
};

/**
 * Horarios laborales (para futuras funcionalidades)
 */
export const HORARIOS = {
  APERTURA: '08:00',
  CIERRE: '20:00',
  DIAS_LABORALES: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
};

/**
 * Plantillas de mensajes de WhatsApp
 */
export const WHATSAPP_TEMPLATES = {
  SOLICITUD_NUEVA: (nombre, rubro) => 
    `Hola ${nombre}, vi tu solicitud de ${rubro}. ¿Podemos coordinar?`,
  COTIZACION: (nombre, servicio) => 
    `Hola ${nombre}, te envío la cotización para ${servicio}`,
  CONFIRMACION: (nombre) => 
    `Hola ${nombre}, confirmo que puedo realizar el servicio`
};

/**
 * Configuración de logs
 */
export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug'
};

/**
 * Eventos del sistema (para socket.io o webhooks)
 */
export const SYSTEM_EVENTS = {
  USER_REGISTERED: 'user:registered',
  REQUEST_CREATED: 'request:created',
  REQUEST_ACCEPTED: 'request:accepted',
  REQUEST_COMPLETED: 'request:completed',
  RATING_CREATED: 'rating:created',
  PAYMENT_RECEIVED: 'payment:received'
};

// Exportar todo como objeto también para importación simplificada
export default {
  USER_TYPES,
  SERVICE_STATUS,
  SUBSCRIPTION_TYPES,
  RUBROS,
  CIUDADES_ARGENTINA,
  RATING_RANGE,
  SUBSCRIPTION_LIMITS,
  SUBSCRIPTION_PRICES,
  URGENT_SERVICE_PRICE,
  ADVERTISING_PRICE,
  PAGINATION,
  RATE_LIMITS,
  JWT_CONFIG,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  REGEX,
  FILE_CONFIG,
  URLS,
  NOTIFICATION_TYPES,
  DIAS_SEMANA,
  MESES,
  PROVINCIAS,
  HTTP_STATUS,
  USER_ROLES,
  GEO_CONFIG,
  TIME_CONFIG,
  HORARIOS,
  WHATSAPP_TEMPLATES,
  LOG_LEVELS,
  SYSTEM_EVENTS
};