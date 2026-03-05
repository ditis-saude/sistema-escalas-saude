# 🏥 Sistema de Gestão de Escalas e Sobreaviso (SMS Guarapuava)

**Descrição:**
Desenvolvimento de um Produto Mínimo Viável (MVP) de um sistema web Full-Stack para a Secretaria Municipal de Saúde de Guarapuava. O software tem como objetivo digitalizar, organizar e auditar as escalas de plantão presencial e sobreaviso de médicos e enfermeiros nas unidades de saúde (UPAs, SAMU, UBSs), evitando falhas humanas e otimizando a folha de pagamento.

## 💻 Tecnologias Utilizadas
* **Backend (API Restful):** Node.js com Express.js.
* **Banco de Dados:** PostgreSQL (Relacional).
* **Frontend:** HTML5, JavaScript Vanilla, TailwindCSS (Estilização).
* **Segurança:** JWT (JSON Web Tokens) para sessões e `bcrypt` para hash/criptografia de senhas.
* **Bibliotecas Extras:** FullCalendar.js (Calendário interativo), UI Avatars API (Geração dinâmica de avatares).

## 🚀 Principais Funcionalidades
* **Autenticação Segura:** Fluxo completo de Cadastro e Login de coordenadores, protegendo o acesso à API através de validação de tokens JWT. Senhas salvas com criptografia de mão única (Hash).
* **Gestão de Escalas (CRUD Completo):** Criação, listagem e exclusão de plantões e sobreavisos em tempo real, refletindo simultaneamente na tabela e no calendário visual.
* **Proteção Anti-Choque de Horários:** Implementação de um algoritmo no servidor que cruza datas e horários, bloqueando a tentativa de agendar o mesmo profissional em duas unidades diferentes no mesmo período.
* **Interface Dinâmica e UI/UX:** Formulários alimentados diretamente pelo banco de dados (selects dinâmicos de médicos e unidades) e design moderno utilizando efeito *Glassmorphism*.
* **Relatórios Financeiros Automatizados:** Cálculo automático no servidor via SQL das horas totais trabalhadas por cada profissional no mês vigente, servindo como base para a folha de pagamento.
* **Geração de Documentos Oficiais:** Funcionalidade de impressão (PDF) otimizada com CSS (`print:hidden`), gerando um documento limpo, com cabeçalho oficial e data de emissão.

---
*Projeto desenvolvido para fins de estudo e composição de portfólio Full-Stack.*

