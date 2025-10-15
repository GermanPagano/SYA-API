import { query } from '../config/database.js';

/* =============== helpers =============== */
async function columnExists(table, column) {
  const sql = `
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = $1 AND column_name = $2
    LIMIT 1
  `;
  const { rows } = await query(sql, [table, column]);
  return rows.length > 0;
}

async function firstExistingColumn(table, candidates) {
  for (const c of candidates) {
    // eslint-disable-next-line no-await-in-loop
    if (await columnExists(table, c)) return c;
  }
  return null;
}

/* =============== GET /providers/dashboard =============== */
export const getProviderDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const uRes = await query(
      `
      SELECT 
        id, email, nombre, apellido,
        COALESCE(rubros, '{}'::text[])            AS rubros,
        COALESCE(rating, 0)::float                AS rating,
        COALESCE(subscription_type::text, 'free') AS subscription_type
      FROM users
      WHERE id = $1
      `,
      [userId]
    );
    if (uRes.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    const user = uRes.rows[0];
    const rubros = Array.isArray(user.rubros) ? user.rubros : [];

    const table = 'service_requests';
    const colStatus = (await columnExists(table, 'status')) ? 'status'
                    : (await columnExists(table, 'estado')) ? 'estado'
                    : null;
    if (!colStatus) {
      return res.status(500).json({ error: 'Falta columna de estado (status/estado) en service_requests' });
    }

    const colProvider = await firstExistingColumn(table, [
      'provider_id', 'prestador_id', 'provider', 'assigned_to', 'user_id'
    ]);
    const colTitle   = await firstExistingColumn(table, ['titulo', 'title', 'asunto', 'subject']);
    const colDesc    = await firstExistingColumn(table, ['descripcion', 'description', 'detalle']);
    const colCity    = await firstExistingColumn(table, ['ciudad', 'city', 'localidad']);
    const colRubro   = await firstExistingColumn(table, ['rubro', 'categoria', 'category']);
    const colUrgente = await firstExistingColumn(table, ['urgente', 'priority', 'is_urgent']);
    const colCreated = await firstExistingColumn(table, ['created_at', 'fecha_creacion', 'createdat', 'created']);

    const selTitulo  = colTitle   ? `COALESCE(${colTitle}, '')      AS titulo`      : `''::text AS titulo`;
    const selDesc    = colDesc    ? `COALESCE(${colDesc}, '')       AS descripcion` : `''::text AS descripcion`;
    const selCiudad  = colCity    ? `COALESCE(${colCity}, '')       AS ciudad`      : `''::text AS ciudad`;
    const selRubro   = colRubro   ? `COALESCE(${colRubro}, '')      AS rubro`       : `''::text AS rubro`;
    const selUrgente = colUrgente ? `COALESCE(${colUrgente}, false) AS urgente`     : `false AS urgente`;
    const selCreated = colCreated ? `COALESCE(${colCreated}, NOW()) AS created_at`  : `NOW() AS created_at`;

    const sqlSR = `
      SELECT
        id, ${selTitulo}, ${selDesc}, ${selRubro}, ${selCiudad},
        COALESCE(${colStatus}, 'pendiente') AS status,
        ${selUrgente}, ${selCreated}
      FROM ${table}
      WHERE ${colStatus} = 'pendiente'
      ORDER BY ${colUrgente ? 'urgente DESC,' : ''} created_at DESC
      LIMIT 50
    `;
    const srRes = await query(sqlSR, []);

    let stats = { en_progreso: 0, completados: 0 };
    if (colProvider) {
      const sqlStats = `
        SELECT
          COALESCE(SUM( (${colStatus} = 'en_progreso')::int ), 0) AS en_progreso,
          COALESCE(SUM( (${colStatus} = 'completado' )::int ), 0) AS completados
        FROM ${table}
        WHERE ${colProvider} = $1
      `;
      const stRes = await query(sqlStats, [userId]);
      stats = stRes.rows[0] || stats;
    }

    return res.json({
      user: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        rubros,
        rating: user.rating,
        subscription: user.subscription_type
      },
      serviceRequests: srRes.rows,
      stats
    });
  } catch (error) {
    console.error('❌ Error en getProviderDashboard:\n', error?.stack || error);
    return res.status(500).json({ error: 'Error al obtener dashboard' });
  }
};

/* =============== GET /providers/available =============== */
/**
 * Filtra por:
 *  - province (string) → igualdad tolerante sobre un “geo” virtual (provincia si existe, si no ciudad/localidad).
 *  - urgent    (0/1)
 *  - showAll   (0/1)
 *  - rubros    (csv)   → si showAll=0, se usa este subconjunto o los rubros del usuario.
 */
export const getAvailableRequests = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1) rubros del usuario
    const rubrosRes = await query(
      `SELECT COALESCE(rubros, '{}'::text[]) AS rubros FROM users WHERE id = $1`,
      [userId]
    );
    const userRubros = rubrosRes.rows[0]?.rubros || [];

    // 2) provincias del usuario (provincias[] o provincia)
    const usersTable = 'users';
    const hasProvincias = await columnExists(usersTable, 'provincias'); // text[]
    const hasProvincia  = await columnExists(usersTable, 'provincia');  // text

    let userProvinces = [];
    if (hasProvincias) {
      const { rows } = await query(`SELECT COALESCE(provincias, '{}'::text[]) AS p FROM users WHERE id=$1`, [userId]);
      userProvinces = (rows[0]?.p || []).filter(Boolean).map(p => p.trim().toLowerCase());
    } else if (hasProvincia) {
      const { rows } = await query(`SELECT COALESCE(provincia, '') AS p FROM users WHERE id=$1`, [userId]);
      if (rows[0]?.p) userProvinces = [rows[0].p.trim().toLowerCase()];
    }

    // 3) params del cliente
    const province   = (req.query.province || '').trim();
    const urgentOnly = req.query.urgent === '1' || req.query.urgent === 'true';
    const showAll    = req.query.showAll === '1' || req.query.showAll === 'true';
    const rubrosCsv  = (req.query.rubros || '').trim();

    // 4) columnas de service_requests
    const table = 'service_requests';
    const colStatus  = (await columnExists(table, 'status')) ? 'status'
                     : (await columnExists(table, 'estado')) ? 'estado'
                     : null;
    if (!colStatus) {
      return res.status(500).json({ error: 'Falta columna de estado (status/estado) en service_requests' });
    }

    // intentos de provincia y de ciudad
    const provCandidates  = ['provincia','province','estado_provincia','state','provincia_nombre','province_name'];
    const cityCandidates  = ['ciudad','city','localidad','locality'];
    const provCols = [];
    for (const c of provCandidates) if (await columnExists(table, c)) provCols.push(c);
    const cityCols = [];
    for (const c of cityCandidates) if (await columnExists(table, c)) cityCols.push(c);

    // geo virtual (coalesce de provincia, y si no hay, de ciudad)
    const coalesceParts = [
      ...provCols.map(c => `NULLIF(TRIM(${c}), '')`),
      ...cityCols.map(c => `NULLIF(TRIM(${c}), '')`)
    ];
    const geoExpr = coalesceParts.length ? `LOWER(COALESCE(${coalesceParts.join(', ')}))` : `LOWER('')`;

    const colTitle   = await firstExistingColumn(table, ['titulo', 'title', 'asunto', 'subject']);
    const colDesc    = await firstExistingColumn(table, ['descripcion', 'description', 'detalle']);
    const colRubro   = await firstExistingColumn(table, ['rubro', 'categoria', 'category']);
    const colUrgente = await firstExistingColumn(table, ['urgente', 'priority', 'is_urgent']);
    const colCreated = await firstExistingColumn(table, ['created_at', 'fecha_creacion', 'createdat', 'created']);

    const selTitulo  = colTitle   ? `COALESCE(${colTitle}, '')      AS titulo`      : `''::text AS titulo`;
    const selDesc    = colDesc    ? `COALESCE(${colDesc}, '')       AS descripcion` : `''::text AS descripcion`;
    const selRubro   = colRubro   ? `COALESCE(${colRubro}, '')      AS rubro`       : `''::text AS rubro`;
    const selUrgente = colUrgente ? `COALESCE(${colUrgente}, false) AS urgente`     : `false AS urgente`;
    const selCreated = colCreated ? `COALESCE(${colCreated}, NOW()) AS created_at`  : `NOW() AS created_at`;

    // 5) WHERE
    const where = [`${colStatus} = 'pendiente'`];
    const params = [];
    let idx = 1;

    // rubros (si no showAll)
    const rubrosFilter = showAll
      ? []
      : (rubrosCsv ? rubrosCsv.split(',').map(s => s.trim()).filter(Boolean) : userRubros);

    if (!showAll && colRubro && rubrosFilter.length > 0) {
      where.push(`${colRubro} = ANY($${idx}::text[])`);
      params.push(rubrosFilter);
      idx++;
    }

    if (urgentOnly && colUrgente) where.push(`${colUrgente} = true`);

    // provincia (sobre "geo")
    if (province) {
      where.push(`${geoExpr} = LOWER(TRIM($${idx}))`);
      params.push(province);
      idx++;
    } else if (!showAll && userProvinces.length > 0) {
      where.push(`${geoExpr} = ANY($${idx}::text[])`);
      params.push(userProvinces);
      idx++;
    }

    const orderBy = colUrgente ? `ORDER BY urgente DESC, created_at DESC` : `ORDER BY created_at DESC`;

    const sql = `
      SELECT
        id, ${selTitulo}, ${selDesc}, ${selRubro},
        ${geoExpr} AS provincia,
        COALESCE(${colStatus}, 'pendiente') AS status,
        ${selUrgente}, ${selCreated}
      FROM ${table}
      WHERE ${where.join(' AND ')}
      ${orderBy}
      LIMIT 100
    `;

    const { rows } = await query(sql, params);
    return res.json({ available: rows });
  } catch (error) {
    console.error('❌ Error en getAvailableRequests:\n', error?.stack || error);
    return res.status(500).json({ error: 'Error al filtrar solicitudes' });
  }
};

/* =============== POST /providers/accept/:id =============== */
export const acceptServiceRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const providerId = req.user.id;

    const table = 'service_requests';
    const colStatus = (await columnExists(table, 'status')) ? 'status'
                    : (await columnExists(table, 'estado')) ? 'estado'
                    : null;
    if (!colStatus) {
      return res.status(500).json({ error: 'Falta columna de estado (status/estado) en service_requests' });
    }
    const colProvider = await firstExistingColumn(table, [
      'provider_id', 'prestador_id', 'provider', 'assigned_to', 'user_id'
    ]);
    if (!colProvider) {
      return res.status(500).json({ error: 'Falta columna de asignación del prestador (provider_id/prestador_id/...)' });
    }

    const sql = `
      UPDATE ${table}
      SET ${colProvider} = $1, ${colStatus} = 'en_progreso', updated_at = NOW()
      WHERE id = $2 AND ${colStatus} = 'pendiente'
      RETURNING *
    `;
    const result = await query(sql, [providerId, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada o ya fue tomada' });
    }

    res.json({
      message: 'Solicitud aceptada exitosamente',
      serviceRequest: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error al aceptar solicitud:\n', error?.stack || error);
    res.status(500).json({ error: 'Error al aceptar solicitud' });
  }
};

/* =============== GET /providers/my-requests =============== */
export const getProviderServiceRequests = async (req, res) => {
  try {
    const providerId = req.user.id;

    const table = 'service_requests';
    const colProvider = await firstExistingColumn(table, [
      'provider_id', 'prestador_id', 'provider', 'assigned_to', 'user_id'
    ]);
    if (!colProvider) {
      return res.status(500).json({ error: 'Falta columna de asignación del prestador (provider_id/prestador_id/...)' });
    }

    const result = await query(
      `
      SELECT *
      FROM ${table}
      WHERE ${colProvider} = $1
      ORDER BY created_at DESC
      `,
      [providerId]
    );

    res.json({ serviceRequests: result.rows });
  } catch (error) {
    console.error('❌ Error al obtener solicitudes del prestador:\n', error?.stack || error);
    res.status(500).json({ error: 'Error al obtener solicitudes' });
  }
};

/* =============== GET /providers/requests/:id =============== */
export const getServiceRequestById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const table = 'service_requests';
    const colStatus   = (await columnExists(table, 'status')) ? 'status'
                      : (await columnExists(table, 'estado')) ? 'estado'
                      : null;
    const colProvider = await firstExistingColumn(table, [
      'provider_id', 'prestador_id', 'provider', 'assigned_to', 'user_id'
    ]);
    if (!colStatus) {
      return res.status(500).json({ error: 'Falta columna de estado (status/estado) en service_requests' });
    }

    const colTitle   = await firstExistingColumn(table, ['titulo', 'title', 'asunto', 'subject']);
    const colDesc    = await firstExistingColumn(table, ['descripcion', 'description', 'detalle']);
    const colCity    = await firstExistingColumn(table, ['ciudad', 'city', 'localidad']);
    const colRubro   = await firstExistingColumn(table, ['rubro', 'categoria', 'category']);
    const colPhone   = await firstExistingColumn(table, ['telefono', 'phone', 'contact_phone']);
    const colName    = await firstExistingColumn(table, ['nombre', 'contacto_nombre', 'contact_name']);
    const colSurname = await firstExistingColumn(table, ['apellido', 'contacto_apellido', 'contact_lastname']);
    const colCreated = await firstExistingColumn(table, ['created_at', 'fecha_creacion', 'createdat', 'created']);

    const selTitulo  = colTitle   ? `COALESCE(${colTitle}, '')      AS titulo`      : `''::text AS titulo`;
    const selDesc    = colDesc    ? `COALESCE(${colDesc}, '')       AS descripcion` : `''::text AS descripcion`;
    const selCiudad  = colCity    ? `COALESCE(${colCity}, '')       AS ciudad`      : `''::text AS ciudad`;
    const selRubro   = colRubro   ? `COALESCE(${colRubro}, '')      AS rubro`       : `''::text AS rubro`;
    const selPhone   = colPhone   ? `COALESCE(${colPhone}, '')      AS telefono`    : `''::text AS telefono`;
    const selName    = colName    ? `COALESCE(${colName}, '')       AS nombre`      : `''::text AS nombre`;
    const selSurname = colSurname ? `COALESCE(${colSurname}, '')    AS apellido`    : `''::text AS apellido`;
    const selCreated = colCreated ? `COALESCE(${colCreated}, NOW()) AS created_at`  : `NOW() AS created_at`;

    let whereOwner = '';
    let params = [id];
    if (colProvider) {
      whereOwner = `AND ( ${colProvider} = $2 OR ${colStatus} = 'pendiente' )`;
      params = [id, userId];
    }

    const sql = `
      SELECT
        id, ${selTitulo}, ${selDesc}, ${selRubro}, ${selCiudad},
        ${selPhone}, ${selName}, ${selSurname},
        COALESCE(${colStatus}, 'pendiente') AS status,
        ${selCreated}
      FROM ${table}
      WHERE id = $1
      ${whereOwner}
      LIMIT 1
    `;
    const { rows } = await query(sql, params);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }
    return res.json({ request: rows[0] });
  } catch (error) {
    console.error('❌ Error en getServiceRequestById:\n', error?.stack || error);
    return res.status(500).json({ error: 'Error al obtener detalle de la solicitud' });
  }
};


