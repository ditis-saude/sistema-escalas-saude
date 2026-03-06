const express = require('express');
const router = express.Router();

// Importamos o nosso segurança (Middleware)
const verificarToken = require('../middlewares/authMiddleware');

// Importamos o "Cérebro" das escalas (Controller)
const escalasController = require('../controllers/escalasController');

// Definimos o caminho, passamos no segurança, e chamamos a função certa do controller
router.get('/', escalasController.listarEscalas);
router.post('/', verificarToken, escalasController.criarEscala);
router.delete('/:id', verificarToken, escalasController.deletarEscala);

// Exportamos o "sinaleiro"
module.exports = router;