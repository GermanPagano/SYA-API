-- Eliminar tablas si existen (para reiniciar)
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS service_requests CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Crear tipos ENUM
CREATE TYPE user_type_enum AS ENUM ('solicitante', 'prestador');
CREATE TYPE service_status_enum AS ENUM ('pendiente', 'en_progreso', 'completado', 'cancelado');
CREATE TYPE subscription_type_enum AS ENUM ('gratuito', 'basico', 'premium');

-- Tabla de usuarios
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    user_type user_type_enum NOT NULL,
    rubros TEXT[],
    subscription_type subscription_type_enum DEFAULT 'gratuito',
    rating DECIMAL(3,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de solicitudes de servicio
CREATE TABLE service_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    provider_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    ciudad VARCHAR(100) NOT NULL,
    zona VARCHAR(100),
    rubro VARCHAR(100) NOT NULL,
    descripcion TEXT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    urgente BOOLEAN DEFAULT FALSE,
    latitud DECIMAL(10,8),
    longitud DECIMAL(11,8),
    status service_status_enum DEFAULT 'pendiente',
    foto_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de calificaciones
CREATE TABLE ratings (
    id SERIAL PRIMARY KEY,
    service_request_id INTEGER REFERENCES service_requests(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    provider_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comentario TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(service_request_id, user_id)
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_type ON users(user_type);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_rubro ON service_requests(rubro);
CREATE INDEX idx_service_requests_ciudad ON service_requests(ciudad);
CREATE INDEX idx_service_requests_urgente ON service_requests(urgente);
CREATE INDEX idx_service_requests_user_id ON service_requests(user_id);
CREATE INDEX idx_service_requests_provider_id ON service_requests(provider_id);
CREATE INDEX idx_ratings_provider ON ratings(provider_id);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_requests_updated_at BEFORE UPDATE ON service_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar datos de prueba
INSERT INTO users (email, password, nombre, apellido, telefono, user_type, rubros) VALUES
('prestador@test.com', '$2a$10$YourHashedPasswordHere', 'Juan', 'Pérez', '1234567890', 'prestador', ARRAY['Plomería', 'Electricidad']),
('solicitante@test.com', '$2a$10$YourHashedPasswordHere', 'María', 'García', '0987654321', 'solicitante', NULL);

-- Password para ambos usuarios de prueba: "password123"
-- Hash real: $2a$10$8Z2VqQxO0gVjIXQhYzL5KeMmHvYPQHK7GJ5vZxPQN3XqJqVr.5YGe
