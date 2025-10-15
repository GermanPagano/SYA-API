export const validateServiceRequest = (req, res, next) => {
  const { ciudad, rubro, descripcion, nombre, apellido, telefono } = req.body;

  if (!ciudad || !rubro || !descripcion || !nombre || !apellido || !telefono) {
    return res.status(400).json({ 
      error: 'Todos los campos obligatorios deben ser completados' 
    });
  }

  if (telefono.length < 8) {
    return res.status(400).json({ 
      error: 'El teléfono debe tener al menos 8 dígitos' 
    });
  }

  next();
};

export const validateRegistration = (req, res, next) => {
  const { email, password, nombre, apellido, userType } = req.body;

  if (!email || !password || !nombre || !apellido || !userType) {
    return res.status(400).json({ 
      error: 'Todos los campos son obligatorios' 
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ 
      error: 'Email inválido' 
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ 
      error: 'La contraseña debe tener al menos 6 caracteres' 
    });
  }

  next();
};