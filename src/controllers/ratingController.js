import { query } from '../config/database.js';

export const createRating = async (req, res) => {
  try {
    const { serviceRequestId, providerId, rating, comentario } = req.body;
    const userId = req.user.id;

    // Verificar que la solicitud existe y fue completada
    const serviceCheck = await query(
      `SELECT * FROM service_requests 
       WHERE id = $1 AND user_id = $2 AND provider_id = $3 AND status = 'completado'`,
      [serviceRequestId, userId, providerId]
    );

    if (serviceCheck.rows.length === 0) {
      return res.status(400).json({ 
        error: 'Solo puedes calificar servicios completados' 
      });
    }

    // Crear la calificación
    const result = await query(
      `INSERT INTO ratings (service_request_id, user_id, provider_id, rating, comentario) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [serviceRequestId, userId, providerId, rating, comentario]
    );

    // Actualizar el rating promedio del prestador
    await updateProviderRating(providerId);

    res.status(201).json({
      message: 'Calificación registrada exitosamente',
      rating: result.rows[0]
    });

  } catch (error) {
    console.error('Error al crear calificación:', error);
    res.status(500).json({ error: 'Error al crear calificación' });
  }
};

export const getProviderRatings = async (req, res) => {
  try {
    const { providerId } = req.params;

    const result = await query(
      `SELECT r.*, u.nombre, u.apellido 
       FROM ratings r 
       JOIN users u ON r.user_id = u.id 
       WHERE r.provider_id = $1 
       ORDER BY r.created_at DESC`,
      [providerId]
    );

    res.json({ ratings: result.rows });

  } catch (error) {
    console.error('Error al obtener calificaciones:', error);
    res.status(500).json({ error: 'Error al obtener calificaciones' });
  }
};

async function updateProviderRating(providerId) {
  try {
    const result = await query(
      'SELECT AVG(rating) as avg_rating FROM ratings WHERE provider_id = $1',
      [providerId]
    );

    const avgRating = result.rows[0].avg_rating || 0;

    await query(
      'UPDATE users SET rating = $1 WHERE id = $2',
      [avgRating, providerId]
    );

  } catch (error) {
    console.error('Error al actualizar rating del prestador:', error);
  }
}