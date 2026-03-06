require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Importação das Rotas
const authRoutes = require('./routes/authRoutes');
const escalasRoutes = require('./routes/escalasRoutes');

const app = express();

app.use(cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'], // Ajuste para o seu frontend local/produção
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Rota simples de Teste de Saúde da API
app.get('/', (req, res) => {
    res.send('API da SMS Guarapuava operando normalmente!');
});

// ------------------------------------------------------------------
// CONFIGURAÇÃO DOS ENDPOINTS (Rotas)
// ------------------------------------------------------------------
// As rotas de login e cadastro ficarão no caminho /api/login e /api/cadastro
app.use('/api', authRoutes); 

// As rotas de escalas ficarão em /api/escalas
app.use('/api/escalas', escalasRoutes);

// (Poderia ter um app.use('/api/relatorios', relatoriosRoutes) no futuro!)

// ------------------------------------------------------------------
// ARRANCAR O SERVIDOR
// ------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT} - Sistema de Saúde Guarapuava`);
});