document.getElementById('form-login').addEventListener('submit', async function(event) {
            event.preventDefault();
            const email = document.getElementById('email').value;
            const senha = document.getElementById('senha').value;
            const erroDiv = document.getElementById('mensagem-erro');
            const btnSubmit = event.target.querySelector('button[type="submit"]');

            btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Autenticando...';
            btnSubmit.disabled = true;

            try {
                const response = await fetch('http://127.0.0.1:3000/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, senha })
                });
                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem('tokenGuarapuava', data.token);
                    window.location.href = 'index.html';
                } else {
                    erroDiv.querySelector('span').innerText = data.erro || 'Erro no login.';
                    erroDiv.classList.remove('hidden');
                    btnSubmit.innerText = 'Acessar Sistema';
                    btnSubmit.disabled = false;
                }
            } catch (error) {
                erroDiv.querySelector('span').innerText = 'Erro ao conectar ao servidor.';
                erroDiv.classList.remove('hidden');
                btnSubmit.innerText = 'Acessar Sistema';
                btnSubmit.disabled = false;
            }
        });