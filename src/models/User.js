// backend/src/models/User.js
import { query } from '../config/database.js';
import bcrypt from 'bcryptjs';

class User {
  /**
   * Crear un nuevo usuario
   */
  static async create({ email, password, nombre, apellido, telefono, userType, rubros = [] }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const result = await query(
      `INSERT INTO users (email, password, nombre, apellido, telefono, user_type, rubros) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING id, email, nombre, apellido, telefono, user_type, rubros, subscription_type, rating, created_at`,
      [email, hashedPassword, nombre, apellido, telefono, userType, rubros]
    );
    
    return result.rows[0];
  }

  /**
   * Buscar usuario por email
   */
  static async findByEmail(email) {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Buscar usuario por ID
   */
  static async findById(id) {
    const result = await query(
      'SELECT id, email, nombre, apellido, telefono, user_type, rubros, subscription_type, rating, is_active, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Actualizar información del usuario
   */
  static async update(id, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    // Construir dinámicamente la query según los campos a actualizar
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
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
      `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    
    return result.rows[0];
  }

  /**
   * Actualizar rating del usuario
   */
  static async updateRating(userId, newRating) {
    const result = await query(
      'UPDATE users SET rating = $1 WHERE id = $2 RETURNING rating',
      [newRating, userId]
    );
    
    return result.rows[0];
  }

  /**
   * Verificar contraseña
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Cambiar contraseña
   */
  static async changePassword(userId, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await query(
      'UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, userId]
    );
    
    return true;
  }

  /**
   * Obtener todos los prestadores por rubro
   */
  static async findProvidersByRubro(rubro) {
    const result = await query(
      `SELECT id, nombre, apellido, telefono, rubros, rating, subscription_type 
       FROM users 
       WHERE user_type = 'prestador' 
       AND is_active = true 
       AND $1 = ANY(rubros)
       ORDER BY rating DESC`,
      [rubro]
    );
    
    return result.rows;
  }

  /**
   * Obtener estadísticas del prestador
   */
  static async getProviderStats(providerId) {
    const result = await query(
      `SELECT 
        COUNT(*) FILTER (WHERE status = 'completado') as total_completados,
        COUNT(*) FILTER (WHERE status = 'en_progreso') as total_en_progreso,
        COUNT(*) FILTER (WHERE status = 'cancelado') as total_cancelados,
        AVG(rating) FILTER (WHERE rating IS NOT NULL) as rating_promedio
       FROM service_requests 
       WHERE provider_id = $1`,
      [providerId]
    );
    
    return result.rows[0];
  }

  /**
   * Desactivar usuario
   */
  static async deactivate(userId) {
    await query(
      'UPDATE users SET is_active = false WHERE id = $1',
      [userId]
    );
    
    return true;
  }

  /**
   * Activar usuario
   */
  static async activate(userId) {
    await query(
      'UPDATE users SET is_active = true WHERE id = $1',
      [userId]
    );
    
    return true;
  }

  /**
   * Actualizar suscripción
   */
  static async updateSubscription(userId, subscriptionType) {
    const result = await query(
      'UPDATE users SET subscription_type = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [subscriptionType, userId]
    );
    
    return result.rows[0];
  }

  /**
   * Buscar usuarios con paginación
   */
  static async findAll({ page = 1, limit = 10, userType = null, search = null }) {
    const offset = (page - 1) * limit;
    let queryText = 'SELECT id, email, nombre, apellido, user_type, rubros, rating, is_active, created_at FROM users WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (userType) {
      queryText += ` AND user_type = $${paramIndex}`;
      params.push(userType);
      paramIndex++;
    }

    if (search) {
      queryText += ` AND (nombre ILIKE $${paramIndex} OR apellido ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query(queryText, params);
    
    // Obtener el total de registros
    const countResult = await query(
      'SELECT COUNT(*) FROM users WHERE 1=1' + 
      (userType ? ' AND user_type = $1' : ''),
      userType ? [userType] : []
    );
    
    return {
      users: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
    };
  }

  /**
   * Verificar si el email ya existe
   */
  static async emailExists(email, excludeUserId = null) {
    let queryText = 'SELECT id FROM users WHERE email = $1';
    const params = [email];

    if (excludeUserId) {
      queryText += ' AND id != $2';
      params.push(excludeUserId);
    }

    const result = await query(queryText, params);
    return result.rows.length > 0;
  }
}

export default User;