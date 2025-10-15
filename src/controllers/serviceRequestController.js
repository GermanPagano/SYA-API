import { query } from '../config/database.js';
import { SERVICE_STATUS } from '../utils/constants.js';

export const createServiceRequest = async (req, res) => {
  try {
    const { 
      ciudad, 
      zona, 
      rubro, 
      descripcion, 
      nombre, 
      apellido, 
      telefono, 
      urgente,
      latitud,
      longitud
    } = req.body;

    const userId = req.user?.id || null;

    const result = await query(
      `INSERT INTO service_requests 
       (user_id, ciudad, zona, rubro, descripcion, nombre, apellido, telefono, 
        urgente, latitud, longitud, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
       RETURNING *`,
      [userId, ciudad, zona, rubro, descripcion, nombre, apellido, telefono, 
       urgente || false, latitud, longitud, SERVICE_STATUS.PENDING]
    );

    res.status(201).json({
      message: 'Solicitud de servicio creada exitosamente',
      serviceRequest: result.rows[0]
    });

  } catch (error) {
    console.error('Error al crear solicitud:', error);
    res.status(500).json({ error: 'Error al crear solicitud de servicio' });
  }
};

export const getServiceRequests = async (req, res) => {
  try {
    const { ciudad, rubro, status, urgente } = req.query;
    let queryText = 'SELECT * FROM service_requests WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (ciudad) {
      queryText += ` AND ciudad ILIKE $${paramIndex}`;
      params.push(`%${ciudad}%`);
      paramIndex++;
    }

    if (rubro) {
      queryText += ` AND rubro = $${paramIndex}`;
      params.push(rubro);
      paramIndex++;
    }

    if (status) {
      queryText += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (urgente !== undefined) {
      queryText += ` AND urgente = $${paramIndex}`;
      params.push(urgente === 'true');
      paramIndex++;
    }

    queryText += ' ORDER BY urgente DESC, created_at DESC';

    const result = await query(queryText, params);

    res.json({ serviceRequests: result.rows });

  } catch (error) {
    console.error('Error al obtener solicitudes:', error);
    res.status(500).json({ error: 'Error al obtener solicitudes' });
  }
};

export const getServiceRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT * FROM service_requests WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    res.json({ serviceRequest: result.rows[0] });

  } catch (error) {
    console.error('Error al obtener solicitud:', error);
    res.status(500).json({ error: 'Error al obtener solicitud' });
  }
};

export const updateServiceRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await query(
      'UPDATE service_requests SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    res.json({
      message: 'Estado actualizado exitosamente',
      serviceRequest: result.rows[0]
    });

  } catch (error) {
    console.error('Error al actualizar estado:', error);
    res.status(500).json({ error: 'Error al actualizar estado' });
  }
};

export const deleteServiceRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM service_requests WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada o sin permisos' });
    }

    res.json({ message: 'Solicitud eliminada exitosamente' });

  } catch (error) {
    console.error('Error al eliminar solicitud:', error);
    res.status(500).json({ error: 'Error al eliminar solicitud' });
  }
};