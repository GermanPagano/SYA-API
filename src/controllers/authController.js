// controllers/auth.controller.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';
import { USER_TYPES } from '../utils/constants.js';

export const register = async (req, res) => {
  try {
    const { email, password, nombre, apellido, telefono, userType, rubros } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'El email ya está registrado' });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insertar usuario
    const result = await query(
      `INSERT INTO users (email, password, nombre, apellido, telefono, user_type, rubros) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING id, email, nombre, apellido, user_type`,
      [email, hashedPassword, nombre, apellido, telefono, userType, rubros || []]
    );

    const user = result.rows[0];

    // Generar JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        userType: user.user_type 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        apellido: user.apellido,
        userType: user.user_type
      }
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 🔎 Logs de depuración
    console.log('🔐 Intento de login:', email);
    console.log('🔑 Password recibido:', password ? '(presente)' : '(vacío)');

    // Buscar usuario
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      console.log('❌ Usuario no encontrado');
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = result.rows[0];
    console.log('✅ Usuario encontrado:', user.email);
    if (user.password) {
      console.log('🔐 Password hash (primeros 10 chars):', String(user.password).substring(0, 10) + '...');
    }

    // Verificar contraseña
    console.log('🧪 Comparando passwords...');
    const isValidPassword = await bcrypt.compare(password, user.password);
    console.log('📊 Resultado:', isValidPassword ? '✅ VÁLIDO' : '❌ INVÁLIDO');

    if (!isValidPassword) {
      console.log('❌ Password incorrecto para:', email);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Generar JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        userType: user.user_type 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    console.log('✅ Login exitoso para:', email);

    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        apellido: user.apellido,
        userType: user.user_type,
        rubros: user.rubros
      }
    });

  } catch (error) {
    console.error('❌ Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, email, nombre, apellido, telefono, user_type, rubros, 
              subscription_type, rating, created_at 
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ user: result.rows[0] });

  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
};
