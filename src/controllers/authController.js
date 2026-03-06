// Importamos as bibliotecas necessárias para a autenticação
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Importamos a ligação à base de dados
const pool = require('../config/db');

// O segredo do token (Lido do .env)
const JWT_SECRET = process.env.JWT_SECRET || '@7896813867#';

// ------------------------------------------------------------------
// LÓGICA DE CADASTRO
// ------------------------------------------------------------------
const cadastrarUsuario = async (req, res) => {
    const { nome, email, senha } = req.body;

    try {
        const usuarioExistente = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        if (usuarioExistente.rows.length > 0) {
            return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
        }

        const salt = await bcrypt.genSalt(10);
        const senhaHash = await bcrypt.hash(senha, salt);

        await pool.query(
            'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3)', 
            [nome, email, senhaHash]
        );

        res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso!' });
    } catch (err) {
        console.error('Erro ao cadastrar:', err);
        res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
    }
};

// ------------------------------------------------------------------
// LÓGICA DE LOGIN
// ------------------------------------------------------------------
const loginUsuario = async (req, res) => {
    const { email, senha } = req.body;

    try {
        const resultado = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        
        if (resultado.rows.length === 0) {
            return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
        }

        const usuario = resultado.rows[0];
        const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
        
        if (!senhaValida) {
            return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
        }

        const token = jwt.sign({ id: usuario.id, role: usuario.cargo }, JWT_SECRET, { expiresIn: '8h' });
        res.json({ mensagem: 'Login bem-sucedido', token, nome: usuario.nome });

    } catch (err) {
        console.error('Erro no login:', err);
        res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
};

// Exportamos as funções
module.exports = {
    cadastrarUsuario,
    loginUsuario
};