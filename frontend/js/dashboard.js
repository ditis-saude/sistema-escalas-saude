// 1. BARREIRA DE SEGURANÇA: Verifica o Token
        const token = localStorage.getItem('tokenGuarapuava');
        if (!token) {
            window.location.href = 'login.html'; // Expulsa se não tiver token
        }

        // 2. FUNÇÃO DE LOGOUT
        function sair() {
            localStorage.removeItem('tokenGuarapuava');
            window.location.href = 'login.html';
        }

        function abrirModal() { document.getElementById('modal-escala').classList.remove('hidden'); }
        function fecharModal() { document.getElementById('modal-escala').classList.add('hidden'); }

        // Variável global para guardar o calendário
        let calendarioVisual;

        // 3. CARREGAR ESCALAS E PREENCHER O CALENDÁRIO (COM TOKEN)
        async function carregarEscalas() {
    const tbody = document.getElementById('tabela-escalas');
    const loaderCalendario = document.getElementById('loader-calendario');
    
    // ---------------------------------------------------------
    // 1. ATO 1: MOSTRAR OS LOADERS (Tabela e Calendário)
    // ---------------------------------------------------------
    
    // Tabela
    tbody.innerHTML = `
        <tr>
            <td colspan="6" class="p-6 text-center text-gray-500 font-medium">
                <i class="fas fa-spinner fa-spin text-blue-500 text-2xl mb-2 block"></i> 
                A carregar as escalas...
            </td>
        </tr>
    `;
    
    // Calendário (Removemos a classe 'hidden' para mostrar a camada de carregamento)
    if(loaderCalendario) loaderCalendario.classList.remove('hidden');

    try {
        // ---------------------------------------------------------
        // 2. ATO 2: FAZER O PEDIDO AO SERVIDOR
        // ---------------------------------------------------------
        const resposta = await fetch(`${API_URL}/escalas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!resposta.ok) throw new Error('Falha na autenticação');

        const escalas = await resposta.json();
        
        // ---------------------------------------------------------
        // 3. ATO 3: DADOS CHEGARAM! ESCONDER LOADERS E MOSTRAR DADOS
        // ---------------------------------------------------------
        
        // Escondemos o loader do calendário
        if(loaderCalendario) loaderCalendario.classList.add('hidden');
        
        // Limpamos o loader da tabela
        tbody.innerHTML = ''; 

        // --- LÓGICA DO CALENDÁRIO ---
        const eventosParaCalendario = escalas.map(escala => {
            return {
                title: `${escala.profissional} (${escala.tipo_escala})`,
                start: escala.inicio,
                end: escala.fim,
                backgroundColor: escala.tipo_escala === 'Plantão' ? '#2563eb' : '#ca8a04', 
                borderColor: 'transparent'
            };
        });

        if (!calendarioVisual) {
            const calendarEl = document.getElementById('calendario-escalas');
            calendarioVisual = new FullCalendar.Calendar(calendarEl, {
                initialView: 'dayGridMonth',
                locale: 'pt',
                headerToolbar: {
                    left: 'prev,next today',
                    center: 'title',
                    right: 'dayGridMonth,timeGridWeek,timeGridDay'
                },
                events: eventosParaCalendario
            });
            calendarioVisual.render();
        } else {
            calendarioVisual.removeAllEvents();
            calendarioVisual.addEventSource(eventosParaCalendario);
        }

        // --- LÓGICA DA TABELA ---
        if (escalas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-gray-500">Nenhuma escala registada.</td></tr>`;
            return;
        }

        escalas.forEach(escala => {
            const dataInicio = new Date(escala.inicio).toLocaleString('pt-PT');
            const corTipo = escala.tipo_escala === 'Plantão' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800';
            
            tbody.innerHTML += `
                <tr class="border-b hover:bg-gray-50">
                    <td class="p-3 font-medium">${escala.profissional}</td>
                    <td class="p-3 text-sm">${escala.unidade}</td>
                    <td class="p-3"><span class="${corTipo} text-xs px-2 py-1 rounded-full">${escala.tipo_escala}</span></td>
                    <td class="p-3 text-sm text-gray-600">${dataInicio}</td>
                    <td class="p-3 text-sm font-semibold">${escala.status}</td>
                    <td class="p-4 text-center print:hidden">
                        <button onclick="deletarEscala(${escala.id})" class="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition-colors" title="Cancelar Escala">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </td>
                </tr>`;
        });

    } catch (erro) { 
        console.error(erro);
        
        // Em caso de erro, escondemos na mesma o loader do calendário...
        if(loaderCalendario) loaderCalendario.classList.add('hidden');
        
        // ... E mostramos o erro na tabela!
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="p-4 text-center text-red-500 font-medium">
                    <i class="fas fa-exclamation-triangle mr-2"></i> Erro de comunicação com o servidor.
                </td>
            </tr>
        `;
    }
}
        // 4. CARREGAR RELATÓRIOS (COM TOKEN)
        async function carregarRelatorios() {
    const tbody = document.getElementById('tabela-relatorios');
    
    // ---------------------------------------------------------
    // ATO 1: MOSTRAR O LOADER (Avisar que está a calcular)
    // ---------------------------------------------------------
    tbody.innerHTML = `
        <tr>
            <td colspan="4" class="p-6 text-center text-gray-500 font-medium">
                <i class="fas fa-spinner fa-spin text-green-500 text-2xl mb-2 block"></i> 
                A calcular o relatório de horas...
            </td>
        </tr>
    `;

    try {
        // ---------------------------------------------------------
        // ATO 2: FAZER O PEDIDO AO SERVIDOR (A Espera)
        // ---------------------------------------------------------
        const resposta = await fetch(`${API_URL}/relatorios/horas`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!resposta.ok) throw new Error('Falha na autenticação');

        const relatorios = await resposta.json();
        
        // Limpar o loader
        tbody.innerHTML = '';
        
        // ---------------------------------------------------------
        // ATO 3: DADOS CHEGARAM! MOSTRAR NA TABELA
        // ---------------------------------------------------------
        if(relatorios.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-gray-500">Nenhum registo neste mês.</td></tr>`;
            return;
        }

        relatorios.forEach(relatorio => {
            tbody.innerHTML += `
                <tr class="border-b hover:bg-green-50 transition">
                    <td class="p-3 font-medium text-gray-800">${relatorio.profissional}</td>
                    <td class="p-3 text-sm text-gray-600">${relatorio.cargo}</td>
                    <td class="p-3 text-sm text-gray-600">${relatorio.tipo_escala}</td>
                    <td class="p-3 text-right font-bold text-green-700">${relatorio.total_horas} h</td>
                </tr>`;
        });
    } catch (erro) { 
        console.error(erro);
        // Mostrar erro amigável em caso de falha
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="p-4 text-center text-red-500 font-medium">
                    <i class="fas fa-exclamation-triangle mr-2"></i> Erro ao calcular o relatório.
                </td>
            </tr>
        `;
    }
}

        // 5. CADASTRAR NOVA ESCALA (COM TOKEN E AVISO DE CHOQUE)
        document.getElementById('form-escala').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const novaEscala = {
                profissional_id: document.getElementById('prof_id').value,
                unidade_id: document.getElementById('unidade_id').value,
                tipo_escala: document.getElementById('tipo_escala').value,
                inicio: document.getElementById('inicio').value,
                fim: document.getElementById('fim').value
            };

            // Validação simples de datas no frontend: Fim não pode ser antes do Início
            if (new Date(novaEscala.fim) <= new Date(novaEscala.inicio)) {
                alert('Erro: O horário de término deve ser DEPOIS do horário de início!');
                return;
            }

            try {
                const resposta = await fetch('http://127.0.0.1:3000/api/escalas', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify(novaEscala)
                });

                // Lemos a resposta do servidor (seja sucesso ou erro)
                const dados = await resposta.json();

                if (resposta.ok) {
                    fecharModal();
                    carregarEscalas(); // Atualiza a tabela e o calendário
                    carregarRelatorios(); // Atualiza o financeiro
                    
                    // Limpa os campos
                    document.getElementById('inicio').value = '';
                    document.getElementById('fim').value = '';
                    
                    // Alerta de Sucesso
                    alert('Escala agendada com sucesso!');
                } else {
                    // AQUI ACONTECE A MÁGICA: Mostra o aviso de Choque de Horários!
                    alert(dados.erro || 'Erro ao salvar a escala.');
                }
            } catch (erro) {
                console.error(erro);
                alert('Erro de conexão com o servidor.');
            }
        });
        // 6. FUNÇÃO DE IMPRESSÃO / GERAR PDF
        function prepararImpressao() {
            const dataAtual = new Date().toLocaleString('pt-BR');
            document.getElementById('data-impressao').innerText = `Documento gerado em: ${dataAtual}`;
            window.print();
        }

            try {
                const resposta = await fetch('http://127.0.0.1:3000/api/escalas', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` // Enviando o crachá
                    },
                    body: JSON.stringify(novaEscala)
                });

                if (resposta.ok) {
                    fecharModal();
                    carregarEscalas(); 
                    carregarRelatorios(); 
                    document.getElementById('inicio').value = '';
                    document.getElementById('fim').value = '';
                } else {
                    alert('Erro ao salvar a escala. Verifique suas permissões.');
                }
            } catch (erro) {
                console.error(erro);
            }
        

        // 7. CARREGAR DADOS DINÂMICOS PARA O FORMULÁRIO
        async function carregarFiltrosModal() {
            try {
                // Busca Profissionais
                const resProf = await fetch('http://127.0.0.1:3000/api/profissionais', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const profissionais = await resProf.json();
                
                const selectProf = document.getElementById('prof_id');
                selectProf.innerHTML = '<option value="">Selecione um profissional...</option>';
                profissionais.forEach(p => {
                    selectProf.innerHTML += `<option value="${p.id}">${p.nome} - ${p.cargo}</option>`;
                });

                // Busca Unidades
                const resUnidades = await fetch('http://127.0.0.1:3000/api/unidades', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const unidades = await resUnidades.json();
                
                const selectUnidade = document.getElementById('unidade_id');
                selectUnidade.innerHTML = '<option value="">Selecione a unidade...</option>';
                unidades.forEach(u => {
                    selectUnidade.innerHTML += `<option value="${u.id}">${u.nome}</option>`;
                });

            } catch (erro) {
                console.error('Erro ao carregar listas do banco de dados:', erro);
            }
        }

        // 8. FUNÇÃO PARA DELETAR A ESCALA
        async function deletarEscala(id) {
            // Pede uma confirmação para evitar cliques acidentais
            const confirmacao = confirm("Tem certeza que deseja cancelar e apagar esta escala?");
            
            if (!confirmacao) return; // Se o usuário clicar em 'Cancelar', não faz nada

            try {
                const resposta = await fetch(`http://127.0.0.1:3000/api/escalas/${id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (resposta.ok) {
                    // Se apagou com sucesso, recarrega as tabelas para sumir da tela e recalcular horas
                    carregarEscalas();
                    carregarRelatorios();
                } else {
                    const dados = await resposta.json();
                    alert(dados.erro || "Erro ao apagar escala.");
                }
            } catch (erro) {
                console.error(erro);
                alert("Erro de conexão ao tentar apagar a escala.");
            }
        }

        // Inicializa o sistema ao abrir a página
        carregarEscalas();
        carregarRelatorios();
        carregarFiltrosModal(); 