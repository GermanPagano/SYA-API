// backend/src/models/Rating.js
import { query } from '../config/database.js';

class Rating {
  /**
   * Crear una nueva calificación
   */
  static async create({ serviceRequestId, userId, providerId, rating, comentario = null }) {
    // Verificar que el rating esté entre 1 y 5
    if (rating < 1 || rating > 5) {
      throw new Error('La calificación debe estar entre 1 y 5');
    }

    // Verificar que la solicitud existe y fue completada por este prestador
    const serviceCheck = await query(
      `SELECT * FROM service_requests 
       WHERE id = $1 
       AND user_id = $2 
       AND provider_id = $3 
       AND status = 'completado'`,
      [serviceRequestId, userId, providerId]
    );

    if (serviceCheck.rows.length === 0) {
      throw new Error('Solo puedes calificar servicios completados');
    }

    // Verificar que no exista ya una calificación para este servicio
    const existingRating = await query(
      'SELECT id FROM ratings WHERE service_request_id = $1 AND user_id = $2',
      [serviceRequestId, userId]
    );

    if (existingRating.rows.length > 0) {
      throw new Error('Ya has calificado este servicio');
    }

    // Crear la calificación
    const result = await query(
      `INSERT INTO ratings (service_request_id, user_id, provider_id, rating, comentario) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [serviceRequestId, userId, providerId, rating, comentario]
    );

    // Actualizar el rating promedio del prestador
    await this.updateProviderAverageRating(providerId);

    return result.rows[0];
  }

  /**
   * Buscar calificación por ID
   */
  static async findById(id) {
    const result = await query(
      `SELECT r.*, 
              u.nombre as usuario_nombre, 
              u.apellido as usuario_apellido,
              p.nombre as prestador_nombre,
              p.apellido as prestador_apellido,
              sr.rubro as servicio_rubro
       FROM ratings r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN users p ON r.provider_id = p.id
       LEFT JOIN service_requests sr ON r.service_request_id = sr.id
       WHERE r.id = $1`,
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Obtener todas las calificaciones de un prestador
   */
  static async findByProviderId(providerId, { page = 1, limit = 10 } = {}) {
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT r.*, 
              u.nombre as usuario_nombre, 
              u.apellido as usuario_apellido,
              sr.rubro as servicio_rubro,
              sr.created_at as servicio_fecha
       FROM ratings r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN service_requests sr ON r.service_request_id = sr.id
       WHERE r.provider_id = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [providerId, limit, offset]
    );

    // Obtener el total de calificaciones
    const countResult = await query(
      'SELECT COUNT(*) FROM ratings WHERE provider_id = $1',
      [providerId]
    );

    return {
      ratings: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    };
  }

  /**
   * Obtener calificaciones de un usuario (las que ha dado)
   */
  static async findByUserId(userId) {
    const result = await query(
      `SELECT r.*, 
              p.nombre as prestador_nombre, 
              p.apellido as prestador_apellido,
              sr.rubro as servicio_rubro
       FROM ratings r
       LEFT JOIN users p ON r.provider_id = p.id
       LEFT JOIN service_requests sr ON r.service_request_id = sr.id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Actualizar una calificación
   */
  static async update(id, { rating, comentario }) {
    if (rating && (rating < 1 || rating > 5)) {
      throw new Error('La calificación debe estar entre 1 y 5');
    }

    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (rating !== undefined) {
      fields.push(`rating = $${paramIndex}`);
      values.push(rating);
      paramIndex++;
    }

    if (comentario !== undefined) {
      fields.push(`comentario = $${paramIndex}`);
      values.push(comentario);
      paramIndex++;
    }

    if (fields.length === 0) {
      throw new Error('No hay campos para actualizar');
    }

    values.push(id);

    const result = await query(
      `UPDATE ratings 
       SET ${fields.join(', ')} 
       WHERE id = $${paramIndex} 
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('Calificación no encontrada');
    }

    // Actualizar el rating promedio del prestador
    const rating_data = result.rows[0];
    await this.updateProviderAverageRating(rating_data.provider_id);

    return result.rows[0];
  }

  /**
   * Eliminar una calificación
   */
  static async delete(id, userId) {
    const result = await query(
      'DELETE FROM ratings WHERE id = $1 AND user_id = $2 RETURNING provider_id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Calificación no encontrada o sin permisos');
    }

    // Actualizar el rating promedio del prestador
    await this.updateProviderAverageRating(result.rows[0].provider_id);

    return true;
  }

  /**
   * Actualizar el rating promedio de un prestador
   */
  static async updateProviderAverageRating(providerId) {
    const result = await query(
      'SELECT AVG(rating)::numeric(3,2) as avg_rating FROM ratings WHERE provider_id = $1',
      [providerId]
    );

    const avgRating = result.rows[0].avg_rating || 0;

    await query(
      'UPDATE users SET rating = $1 WHERE id = $2',
      [avgRating, providerId]
    );

    return avgRating;
  }

  /**
   * Obtener estadísticas de un prestador
   */
  static async getProviderStats(providerId) {
    const result = await query(
      `SELECT 
        COUNT(*) as total_calificaciones,
        AVG(rating)::numeric(3,2) as rating_promedio,
        COUNT(*) FILTER (WHERE rating = 5) as cinco_estrellas,
        COUNT(*) FILTER (WHERE rating = 4) as cuatro_estrellas,
        COUNT(*) FILTER (WHERE rating = 3) as tres_estrellas,
        COUNT(*) FILTER (WHERE rating = 2) as dos_estrellas,
        COUNT(*) FILTER (WHERE rating = 1) as una_estrella
       FROM ratings 
       WHERE provider_id = $1`,
      [providerId]
    );

    return result.rows[0];
  }

  /**
   * Verificar si un usuario ya calificó una solicitud
   */
  static async hasUserRated(serviceRequestId, userId) {
    const result = await query(
      'SELECT id FROM ratings WHERE service_request_id = $1 AND user_id = $2',
      [serviceRequestId, userId]
    );

    return result.rows.length > 0;
  }

  /**
   * Obtener calificación de una solicitud específica
   */
  static async findByServiceRequest(serviceRequestId) {
    const result = await query(
      `SELECT r.*, 
              u.nombre as usuario_nombre, 
              u.apellido as usuario_apellido
       FROM ratings r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.service_request_id = $1`,
      [serviceRequestId]
    );

    return result.rows[0] || null;
  }

  /**
   * Obtener las mejores calificaciones (para mostrar testimonios)
   */
  static async getTopRatings(limit = 10) {
    const result = await query(
      `SELECT r.*, 
              u.nombre as usuario_nombre, 
              u.apellido as usuario_apellido,
              p.nombre as prestador_nombre,
              p.apellido as prestador_apellido,
              sr.rubro as servicio_rubro
       FROM ratings r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN users p ON r.provider_id = p.id
       LEFT JOIN service_requests sr ON r.service_request_id = sr.id
       WHERE r.rating >= 4 AND r.comentario IS NOT NULL
       ORDER BY r.rating DESC, r.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows;
  }

  /**
   * Obtener distribución de calificaciones por rubro
   */
  static async getRatingDistributionByRubro() {
    const result = await query(`
      SELECT 
        sr.rubro,
        AVG(r.rating)::numeric(3,2) as rating_promedio,
        COUNT(*) as total_calificaciones
      FROM ratings r
      JOIN service_requests sr ON r.service_request_id = sr.id
      GROUP BY sr.rubro
      ORDER BY rating_promedio DESC
    `);

    return result.rows;
  }

  /**
   * Obtener calificaciones recientes
   */
  static async getRecentRatings(limit = 5) {
    const result = await query(
      `SELECT r.*, 
              u.nombre as usuario_nombre,
              p.nombre as prestador_nombre,
              p.apellido as prestador_apellido,
              sr.rubro as servicio_rubro
       FROM ratings r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN users p ON r.provider_id = p.id
       LEFT JOIN service_requests sr ON r.service_request_id = sr.id
       ORDER BY r.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows;
  }

  /**
   * Obtener el promedio general de todas las calificaciones
   */
  static async getOverallAverage() {
    const result = await query(
      'SELECT AVG(rating)::numeric(3,2) as average FROM ratings'
    );

    return parseFloat(result.rows[0].average) || 0;
  }
}

export default Rating;