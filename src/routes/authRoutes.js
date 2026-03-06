const express = require('express');
const router = express.Router();

// Importamos o "cérebro" da autenticação
const authController = require('../controllers/authController');

// Definimos os caminhos (Rotas públicas, não precisam do verificarToken)
router.post('/cadastro', authController.cadastrarUsuario);
router.post('/login', authController.loginUsuario);

module.exports = router;