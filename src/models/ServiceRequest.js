// backend/src/models/ServiceRequest.js
import { query } from '../config/database.js';
import { SERVICE_STATUS } from '../utils/constants.js';

class ServiceRequest {
  /**
   * Crear una nueva solicitud de servicio
   */
  static async create(data) {
    const {
      userId,
      ciudad,
      zona,
      rubro,
      descripcion,
      nombre,
      apellido,
      telefono,
      urgente = false,
      latitud = null,
      longitud = null,
      fotoUrl = null
    } = data;

    const result = await query(
      `INSERT INTO service_requests 
       (user_id, ciudad, zona, rubro, descripcion, nombre, apellido, telefono, urgente, latitud, longitud, foto_url, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
       RETURNING *`,
      [userId, ciudad, zona, rubro, descripcion, nombre, apellido, telefono, urgente, latitud, longitud, fotoUrl, SERVICE_STATUS.PENDING]
    );

    return result.rows[0];
  }

  /**
   * Buscar solicitud por ID
   */
  static async findById(id) {
    const result = await query(
      `SELECT sr.*, 
              u.nombre as solicitante_nombre, 
              u.apellido as solicitante_apellido,
              p.nombre as prestador_nombre,
              p.apellido as prestador_apellido,
              p.rating as prestador_rating
       FROM service_requests sr
       LEFT JOIN users u ON sr.user_id = u.id
       LEFT JOIN users p ON sr.provider_id = p.id
       WHERE sr.id = $1`,
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Buscar solicitudes con filtros
   */
  static async findAll(filters = {}) {
    const {
      ciudad,
      rubro,
      status,
      urgente,
      providerId,
      userId,
      page = 1,
      limit = 50
    } = filters;

    let queryText = `
      SELECT sr.*, 
             u.nombre as solicitante_nombre, 
             u.apellido as solicitante_apellido
      FROM service_requests sr
      LEFT JOIN users u ON sr.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (ciudad) {
      queryText += ` AND sr.ciudad ILIKE $${paramIndex}`;
      params.push(`%${ciudad}%`);
      paramIndex++;
    }

    if (rubro) {
      queryText += ` AND sr.rubro = $${paramIndex}`;
      params.push(rubro);
      paramIndex++;
    }

    if (status) {
      queryText += ` AND sr.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (urgente !== undefined) {
      queryText += ` AND sr.urgente = $${paramIndex}`;
      params.push(urgente);
      paramIndex++;
    }

    if (providerId) {
      queryText += ` AND sr.provider_id = $${paramIndex}`;
      params.push(providerId);
      paramIndex++;
    }

    if (userId) {
      queryText += ` AND sr.user_id = $${paramIndex}`;
      params.push(userId);
      paramIndex++;
    }

    queryText += ` ORDER BY sr.urgente DESC, sr.created_at DESC`;

    // Agregar paginación
    const offset = (page - 1) * limit;
    queryText += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query(queryText, params);
    return result.rows;
  }

  /**
   * Buscar solicitudes disponibles para un prestador
   */
  static async findAvailableForProvider(providerId, providerRubros) {
    let queryText = `
      SELECT sr.*, 
             u.nombre as solicitante_nombre, 
             u.apellido as solicitante_apellido
      FROM service_requests sr
      LEFT JOIN users u ON sr.user_id = u.id
      WHERE sr.status = $1
    `;
    const params = [SERVICE_STATUS.PENDING];

    // Si el prestador tiene rubros específicos, filtrar por ellos
    if (providerRubros && providerRubros.length > 0) {
      queryText += ` AND sr.rubro = ANY($2)`;
      params.push(providerRubros);
    }

    queryText += ` ORDER BY sr.urgente DESC, sr.created_at DESC LIMIT 50`;

    const result = await query(queryText, params);
    return result.rows;
  }

  /**
   * Actualizar estado de la solicitud
   */
  static async updateStatus(id, status, providerId = null) {
    const result = await query(
      `UPDATE service_requests 
       SET status = $1, provider_id = $2, updated_at = NOW() 
       WHERE id = $3 
       RETURNING *`,
      [status, providerId, id]
    );

    return result.rows[0];
  }

  /**
   * Asignar prestador a una solicitud
   */
  static async assignProvider(requestId, providerId) {
    const result = await query(
      `UPDATE service_requests 
       SET provider_id = $1, status = $2, updated_at = NOW() 
       WHERE id = $3 AND status = $4
       RETURNING *`,
      [providerId, SERVICE_STATUS.IN_PROGRESS, requestId, SERVICE_STATUS.PENDING]
    );

    if (result.rows.length === 0) {
      throw new Error('La solicitud no está disponible o ya fue tomada');
    }

    return result.rows[0];
  }

  /**
   * Actualizar solicitud
   */
  static async update(id, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    // Construir dinámicamente la query según los campos a actualizar
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined && key !== 'id') {
        fields.push(`${key} = $${paramIndex}`);
        values.push(updates[key]);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No hay campos para actualizar');
    }

    values.push(id);

    const result = await query(
      `UPDATE service_requests 
       SET ${fields.join(', ')}, updated_at = NOW() 
       WHERE id = $${paramIndex} 
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  /**
   * Eliminar solicitud
   */
  static async delete(id, userId = null) {
    let queryText = 'DELETE FROM service_requests WHERE id = $1';
    const params = [id];

    // Si se proporciona userId, solo eliminar si pertenece al usuario
    if (userId) {
      queryText += ' AND user_id = $2';
      params.push(userId);
    }

    queryText += ' RETURNING *';

    const result = await query(queryText, params);

    if (result.rows.length === 0) {
      throw new Error('Solicitud no encontrada o sin permisos para eliminar');
    }

    return result.rows[0];
  }

  /**
   * Completar solicitud
   */
  static async complete(id, providerId) {
    const result = await query(
      `UPDATE service_requests 
       SET status = $1, updated_at = NOW() 
       WHERE id = $2 AND provider_id = $3
       RETURNING *`,
      [SERVICE_STATUS.COMPLETED, id, providerId]
    );

    if (result.rows.length === 0) {
      throw new Error('No se pudo completar la solicitud');
    }

    return result.rows[0];
  }

  /**
   * Cancelar solicitud
   */
  static async cancel(id, userId = null) {
    let queryText = `
      UPDATE service_requests 
      SET status = $1, updated_at = NOW() 
      WHERE id = $2
    `;
    const params = [SERVICE_STATUS.CANCELLED, id];

    if (userId) {
      queryText += ' AND user_id = $3';
      params.push(userId);
    }

    queryText += ' RETURNING *';

    const result = await query(queryText, params);

    if (result.rows.length === 0) {
      throw new Error('No se pudo cancelar la solicitud');
    }

    return result.rows[0];
  }

  /**
   * Obtener estadísticas generales
   */
  static async getStats() {
    const result = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pendiente') as pendientes,
        COUNT(*) FILTER (WHERE status = 'en_progreso') as en_progreso,
        COUNT(*) FILTER (WHERE status = 'completado') as completados,
        COUNT(*) FILTER (WHERE status = 'cancelado') as cancelados,
        COUNT(*) FILTER (WHERE urgente = true) as urgentes,
        COUNT(DISTINCT rubro) as rubros_activos,
        COUNT(DISTINCT ciudad) as ciudades_activas
      FROM service_requests
    `);

    return result.rows[0];
  }

  /**
   * Obtener solicitudes por rubro
   */
  static async getByRubro() {
    const result = await query(`
      SELECT 
        rubro,
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pendiente') as pendientes,
        COUNT(*) FILTER (WHERE status = 'completado') as completados
      FROM service_requests
      GROUP BY rubro
      ORDER BY total DESC
    `);

    return result.rows;
  }

  /**
   * Obtener solicitudes por ciudad
   */
  static async getByCiudad() {
    const result = await query(`
      SELECT 
        ciudad,
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pendiente') as pendientes
      FROM service_requests
      GROUP BY ciudad
      ORDER BY total DESC
      LIMIT 20
    `);

    return result.rows;
  }

  /**
   * Buscar solicitudes cercanas (por coordenadas)
   */
  static async findNearby(latitud, longitud, radiusKm = 10) {
    // Fórmula de Haversine para calcular distancia
    const result = await query(`
      SELECT *,
        (6371 * acos(
          cos(radians($1)) * cos(radians(latitud)) *
          cos(radians(longitud) - radians($2)) +
          sin(radians($1)) * sin(radians(latitud))
        )) AS distancia_km
      FROM service_requests
      WHERE latitud IS NOT NULL 
        AND longitud IS NOT NULL
        AND status = 'pendiente'
      HAVING distancia_km <= $3
      ORDER BY distancia_km ASC
    `, [latitud, longitud, radiusKm]);

    return result.rows;
  }

  /**
   * Contar solicitudes del usuario
   */
  static async countByUser(userId) {
    const result = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'pendiente') as pendientes,
        COUNT(*) FILTER (WHERE status = 'completado') as completados
      FROM service_requests
      WHERE user_id = $1
    `, [userId]);

    return result.rows[0];
  }

  /**
   * Contar solicitudes del prestador
   */
  static async countByProvider(providerId) {
    const result = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'en_progreso') as en_progreso,
        COUNT(*) FILTER (WHERE status = 'completado') as completados
      FROM service_requests
      WHERE provider_id = $1
    `, [providerId]);

    return result.rows[0];
  }
}

export default ServiceRequest;