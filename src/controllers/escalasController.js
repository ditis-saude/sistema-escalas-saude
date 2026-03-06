// Importamos a nossa ligação à base de dados limpa
const pool = require('../config/db');

// Função para listar todas as escalas (Lógica do antigo app.get)
const listarEscalas = async (req, res) => {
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
};

// Função para criar uma escala (Lógica do antigo app.post)
const criarEscala = async (req, res) => {
    const { profissional_id, unidade_id, tipo_escala, inicio, fim } = req.body;

    try {
        // Lógica de validação de choque (exatamente igual ao que já tinha)
        const queryChoque = `
            SELECT u.nome AS unidade_conflito
            FROM escalas e JOIN unidades u ON e.unidade_id = u.id
            WHERE e.profissional_id = $1 AND e.status != 'Falta'
              AND e.inicio < $3 AND e.fim > $2
        `;
        const conflitos = await pool.query(queryChoque, [profissional_id, inicio, fim]);

        if (conflitos.rows.length > 0) {
            const unidadeConflito = conflitos.rows[0].unidade_conflito;
            return res.status(400).json({ 
                erro: `Choque de Horários: Agendado na unidade "${unidadeConflito}".` 
            });
        }

        // Insere a escala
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
};

// Função para apagar uma escala
const deletarEscala = async (req, res) => {
    const { id } = req.params;
    try {
        const query = 'DELETE FROM escalas WHERE id = $1 RETURNING *';
        const { rows } = await pool.query(query, [id]);
        if (rows.length === 0) return res.status(404).json({ erro: 'Escala não encontrada.' });
        res.json({ mensagem: 'Escala removida com sucesso!' });
    } catch (err) {
        console.error('Erro ao deletar escala:', err);
        res.status(500).json({ erro: 'Erro interno ao remover a escala.' });
    }
};

// Exportamos todas as funções num objeto
module.exports = {
    listarEscalas,
    criarEscala,
    deletarEscala
};