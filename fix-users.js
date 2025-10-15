// backend/fix-users.js
import bcrypt from 'bcryptjs';
import pool from './src/config/database.js';

async function fixUsers() {
  try {
    console.log('🔍 Verificando usuarios en la base de datos...\n');
    
    // Obtener todos los usuarios
    const result = await pool.query('SELECT id, email, password, nombre, apellido, user_type FROM users');
    
    if (result.rows.length === 0) {
      console.log('❌ No hay usuarios en la base de datos.');
      console.log('📝 Creando usuarios de prueba...\n');
      
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      await pool.query(`
        INSERT INTO users (email, password, nombre, apellido, telefono, user_type, rubros) 
        VALUES 
          ('prestador@test.com', $1, 'Juan', 'Pérez', '1234567890', 'prestador', ARRAY['Plomería', 'Electricidad']),
          ('solicitante@test.com', $1, 'María', 'García', '0987654321', 'solicitante', NULL)
      `, [hashedPassword]);
      
      console.log('✅ Usuarios de prueba creados correctamente\n');
      console.log('👤 Prestador:');
      console.log('   Email: prestador@test.com');
      console.log('   Password: password123\n');
      console.log('👤 Solicitante:');
      console.log('   Email: solicitante@test.com');
      console.log('   Password: password123\n');
      
    } else {
      console.log(`📊 Encontrados ${result.rows.length} usuarios:\n`);
      
      for (const user of result.rows) {
        console.log(`👤 ${user.nombre} ${user.apellido}`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Tipo: ${user.user_type}`);
        
        // Verificar si el password está hasheado (bcrypt hashes empiezan con $2a$ o $2b$)
        const isHashed = user.password.startsWith('$2a$') || user.password.startsWith('$2b$');
        
        if (!isHashed) {
          console.log('   ⚠️  Password NO hasheado - ARREGLANDO...');
          
          // Asumir que el password es "password123" si no está hasheado
          const hashedPassword = await bcrypt.hash('password123', 10);
          
          await pool.query(
            'UPDATE users SET password = $1 WHERE id = $2',
            [hashedPassword, user.id]
          );
          
          console.log('   ✅ Password hasheado correctamente');
          console.log('   🔑 Nueva password: password123');
        } else {
          console.log('   ✅ Password correctamente hasheado');
        }
        console.log('');
      }
    }
    
    console.log('\n✨ Proceso completado!\n');
    console.log('🚀 Ahora puedes iniciar sesión con:');
    console.log('   📧 Email de cualquier usuario');
    console.log('   🔑 Password: password123\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixUsers();