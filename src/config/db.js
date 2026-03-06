const { Pool } = require('pg');
require('dotenv').config(); // Garante que lê as variáveis do ficheiro .env

// Configuração da ligação com o PostgreSQL
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: 5432,
});

// Testa a ligação logo ao arrancar (opcional, mas boa prática)
pool.connect((err, client, release) => {
    if (err) {
        console.error('Erro ao conectar à base de dados:', err.stack);
    } else {
        console.log('Ligação à base de dados estabelecida com sucesso!');
        release();
    }
});

// Exporta o pool para ser usado noutros ficheiros
module.exports = pool;