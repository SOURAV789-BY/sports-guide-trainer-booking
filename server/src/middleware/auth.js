import jwt from 'jsonwebtoken';

const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export function createToken(userId, role) {
  return jwt.sign({ userId, role }, jwtSecret, { expiresIn: '7d' });
}

export function authenticateToken(request, response, next) {
  const authHeader = request.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    response.status(401).json({ message: 'Access token required.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    request.user = decoded;
    next();
  } catch (error) {
    response.status(403).json({ message: 'Invalid or expired token.' });
  }
}
