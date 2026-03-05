require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors({
    origin: '*', // Permite acessos de qualquer origem (inclusive do Live Server)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Conexão com o PostgreSQL
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: 5432,
});

const JWT_SECRET = process.env.JWT_SECRET || '@7896813867#';

// Teste simples para ver se a API está online
app.get('/', (req, res) => {
    res.send('API da SMS Guarapuava operando normalmente!');
});

// ------------------------------------------------------------------
// NOVA ROTA: CADASTRO DE USUÁRIO
// ------------------------------------------------------------------
app.post('/api/cadastro', async (req, res) => {
    const { nome, email, senha } = req.body;

    try {
        // 1. Verifica se o e-mail já existe
        const usuarioExistente = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        if (usuarioExistente.rows.length > 0) {
            return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
        }

        // 2. Criptografa a senha (Hash)
        const salt = await bcrypt.genSalt(10);
        const senhaHash = await bcrypt.hash(senha, salt);

        // 3. Salva no banco de dados
        await pool.query(
            'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3)', 
            [nome, email, senhaHash]
        );

        res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso!' });
    } catch (err) {
        console.error('Erro ao cadastrar:', err);
        res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
    }
});

// ------------------------------------------------------------------
// ROTA DE LOGIN ATUALIZADA (Lendo do Banco de Dados)
// ------------------------------------------------------------------
app.post('/api/login', async (req, res) => {
    const { email, senha } = req.body;

    try {
        // 1. Busca o usuário pelo e-mail
        const resultado = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        
        if (resultado.rows.length === 0) {
            return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
        }

        const usuario = resultado.rows[0];

        // 2. Compara a senha digitada com o Hash salvo no banco
        const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
        
        if (!senhaValida) {
            return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
        }

        // 3. Se tudo estiver certo, gera o Token
        const token = jwt.sign({ id: usuario.id, role: usuario.cargo }, JWT_SECRET, { expiresIn: '8h' });
        res.json({ mensagem: 'Login bem-sucedido', token, nome: usuario.nome });

    } catch (err) {
        console.error('Erro no login:', err);
        res.status(500).json({ erro: 'Erro interno no servidor.' });
    }
});

// ------------------------------------------------------------------
// 1. ROTA DE LOGIN (Gera o crachá/token)
// ------------------------------------------------------------------
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;

    // Em produção, buscaríamos isso no banco de dados. 
    // Para o nosso MVP, validamos um usuário coordenador fixo:
    if (email === 'coord.urgencia@guarapuava.pr.gov.br' && senha === '123456') {
        // Gera um token válido por 8 horas
        const token = jwt.sign({ id: 1, role: 'coordenador' }, JWT_SECRET, { expiresIn: '8h' });
        return res.json({ mensagem: 'Login bem-sucedido', token });
    }

    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
});

// ------------------------------------------------------------------
// 2. O "SEGURANÇA DA PORTA" (Middleware)
// ------------------------------------------------------------------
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

// ------------------------------------------------------------------
// 3. ROTAS PROTEGIDAS (Agora elas exigem o verificarToken)
// ------------------------------------------------------------------

// ------------------------------------------------------------------
// ROTAS PARA ALIMENTAR O FORMULÁRIO (Selects Dinâmicos)
// ------------------------------------------------------------------

// Buscar todos os profissionais cadastrados
app.get('/api/profissionais', verificarToken, async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT id, nome, cargo FROM profissionais ORDER BY nome ASC');
        res.json(rows);
    } catch (err) {
        console.error('Erro ao buscar profissionais:', err);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});

// Buscar todas as unidades de saúde
app.get('/api/unidades', verificarToken, async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT id, nome FROM unidades ORDER BY nome ASC');
        res.json(rows);
    } catch (err) {
        console.error('Erro ao buscar unidades:', err);
        res.status(500).json({ erro: 'Erro no servidor' });
    }
});

// Rota para listar todas as escalas do dia
app.get('/api/escalas', async (req, res) => {
    try {
        const query = `
            SELECT e.id, p.nome AS profissional, p.cargo, u.nome AS unidade, 
                   e.tipo_escala, e.inicio, e.fim, e.status
            FROM escalas e
            JOIN profissionais p ON e.profissional_id = p.id
            JOIN unidades u ON e.unidade_id = u.id
            ORDER BY e.inicio ASC;
        `;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Erro no servidor');
    }
});

// ------------------------------------------------------------------
// CRIAR NOVA ESCALA (Com Proteção Anti-Choque de Horários)
// ------------------------------------------------------------------
app.post('/api/escalas', verificarToken, async (req, res) => {
    const { profissional_id, unidade_id, tipo_escala, inicio, fim } = req.body;

    try {
        // 1. VALIDAÇÃO DE CHOQUE DE HORÁRIOS
        // Procura se o médico já tem um plantão que cruza com o horário tentado
        const queryChoque = `
            SELECT u.nome AS unidade_conflito
            FROM escalas e
            JOIN unidades u ON e.unidade_id = u.id
            WHERE e.profissional_id = $1
              AND e.status != 'Falta'
              AND e.inicio < $3 -- O início da escala que já existe é ANTES do fim da nova
              AND e.fim > $2    -- O fim da escala que já existe é DEPOIS do início da nova
        `;
        
        // Passamos: 1 = profissional_id, 2 = inicio_novo, 3 = fim_novo
        const valoresChoque = [profissional_id, inicio, fim];
        const conflitos = await pool.query(queryChoque, valoresChoque);

        if (conflitos.rows.length > 0) {
            // Se encontrou alguma linha, há um choque!
            const unidadeConflito = conflitos.rows[0].unidade_conflito;
            return res.status(400).json({ 
                erro: `Choque de Horários: Este profissional já está agendado na unidade "${unidadeConflito}" neste mesmo período.` 
            });
        }

        // 2. SE PASSAR PELA VALIDAÇÃO, INSERE A ESCALA NORMALMENTE
        const queryInsert = `
            INSERT INTO escalas (profissional_id, unidade_id, tipo_escala, inicio, fim, status) 
            VALUES ($1, $2, $3, $4, $5, 'Agendado') RETURNING *;
        `;
        const { rows } = await pool.query(queryInsert, [profissional_id, unidade_id, tipo_escala, inicio, fim]);
        
        res.status(201).json(rows[0]);

    } catch (err) { 
        console.error('Erro ao cadastrar escala:', err);
        res.status(500).json({ erro: 'Erro interno ao cadastrar escala' }); 
    }
});

// ------------------------------------------------------------------
// ROTA PARA DELETAR/CANCELAR UMA ESCALA
// ------------------------------------------------------------------
app.delete('/api/escalas/:id', verificarToken, async (req, res) => {
    const { id } = req.params; // Pega o ID que vem na URL

    try {
        const query = 'DELETE FROM escalas WHERE id = $1 RETURNING *';
        const { rows } = await pool.query(query, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ erro: 'Escala não encontrada.' });
        }

        res.json({ mensagem: 'Escala removida com sucesso!' });
    } catch (err) {
        console.error('Erro ao deletar escala:', err);
        res.status(500).json({ erro: 'Erro interno ao remover a escala.' });
    }
});

// Rota para cadastrar um novo plantão/sobreaviso
app.post('/api/escalas', async (req, res) => {
    const { profissional_id, unidade_id, tipo_escala, inicio, fim } = req.body;
    try {
        const query = `
            INSERT INTO escalas (profissional_id, unidade_id, tipo_escala, inicio, fim) 
            VALUES ($1, $2, $3, $4, $5) RETURNING *;
        `;
        const values = [profissional_id, unidade_id, tipo_escala, inicio, fim];
        const { rows } = await pool.query(query, values);
        res.status(201).json(rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Erro ao cadastrar escala');
    }
});

// Rota para o Relatório de Horas Trabalhadas no Mês Atual
app.get('/api/relatorios/horas', async (req, res) => {
    try {
        const query = `
            SELECT p.nome AS profissional, p.cargo, e.tipo_escala,
                   ROUND(CAST(SUM(EXTRACT(EPOCH FROM (e.fim - e.inicio))/3600) AS NUMERIC), 2) AS total_horas
            FROM escalas e
            JOIN profissionais p ON e.profissional_id = p.id
            WHERE EXTRACT(MONTH FROM e.inicio) = EXTRACT(MONTH FROM CURRENT_DATE)
              AND EXTRACT(YEAR FROM e.inicio) = EXTRACT(YEAR FROM CURRENT_DATE)
            GROUP BY p.nome, p.cargo, e.tipo_escala
            ORDER BY p.nome;
        `;
        const { rows } = await pool.query(query);
        res.json(rows);
    } catch (err) {
        console.error('Erro ao gerar relatório de horas:', err);
        res.status(500).json({ erro: 'Erro ao gerar relatório' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT} - Sistema de Saúde Guarapuava`);
});