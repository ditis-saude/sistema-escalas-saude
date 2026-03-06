const jwt = require('jsonwebtoken');

// Trazemos o segredo para cá, lendo do .env
const JWT_SECRET = process.env.JWT_SECRET || '@7896813867#';

function verificarToken(req, res, next) {
    const headerAuth = req.headers['authorization'];
    if (!headerAuth) return res.status(403).json({ erro: 'Acesso negado. Token não fornecido.' });

    const token = headerAuth.split(' ')[1]; // Extrai o token da string "Bearer <token>"

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ erro: 'Sessão expirada ou token inválido.' });
        req.usuarioId = decoded.id;
        next(); // Pode entrar!
    });
}

// Exportamos a função para o resto do sistema
module.exports = verificarToken;