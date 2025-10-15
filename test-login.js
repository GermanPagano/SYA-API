import bcrypt from 'bcryptjs';
import pool from './src/config/database.js';

async function testLogin() {
  try {
    const email = 'prestador@test.com';
    const passwordIntento = 'password123';
    
    console.log('🔍 Probando login para:', email);
    console.log('🔑 Password que intentas:', passwordIntento);
    console.log('');
    
    // Buscar el usuario
    const result = await pool.query(
      'SELECT id, email, password, nombre, user_type FROM users WHERE email = $1',
      [email]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ Usuario no encontrado');
      process.exit(1);
    }
    
    const user = result.rows[0];
    console.log('✅ Usuario encontrado:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Nombre:', user.nombre);
    console.log('   Tipo:', user.user_type);
    console.log('');
    console.log('🔐 Password en DB (primeros 20 caracteres):', user.password.substring(0, 20) + '...');
    console.log('');
    
    // Verificar si está hasheado
    const isHashed = user.password.startsWith('$2a$') || user.password.startsWith('$2b$');
    console.log('📊 ¿Password hasheado?:', isHashed ? '✅ SÍ' : '❌ NO');
    console.log('');
    
    if (!isHashed) {
      console.log('⚠️  EL PASSWORD NO ESTÁ HASHEADO!');
      console.log('🔧 Arreglando...');
      
      const hashedPassword = await bcrypt.hash('password123', 10);
      await pool.query(
        'UPDATE users SET password = $1 WHERE id = $2',
        [hashedPassword, user.id]
      );
      
      console.log('✅ Password hasheado correctamente');
      console.log('🔑 Ahora puedes usar: password123');
    } else {
      // Probar el password
      console.log('🧪 Probando comparación de password...');
      const isValid = await bcrypt.compare(passwordIntento, user.password);
      
      console.log('');
      console.log('resultado:', isValid ? '✅ PASSWORD CORRECTO' : '❌ PASSWORD INCORRECTO');
      
      if (!isValid) {
        console.log('');
        console.log('🔧 Reseteando password a "password123"...');
        const newHashedPassword = await bcrypt.hash('password123', 10);
        await pool.query(
          'UPDATE users SET password = $1 WHERE id = $2',
          [newHashedPassword, user.id]
        );
        console.log('✅ Password reseteado correctamente');
      }
    }
    
    console.log('');
    console.log('✨ Prueba completada!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testLogin();