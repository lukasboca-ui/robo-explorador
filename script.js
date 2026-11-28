
document.addEventListener('DOMContentLoaded', iniciarJogo);

function iniciarJogo() {
    // ==========================================
    // 1. CONFIGURAÇÕES
    // ==========================================

    const LINHAS = 10;
    const COLUNAS = 10;
    const TAMANHO_BLOCO = 50;

    const mapa = [
        [2, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        [1, 1, 0, 1, 0, 1, 1, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
        [0, 1, 1, 1, 1, 1, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
        [1, 1, 0, 1, 0, 1, 1, 1, 1, 0],
        [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 0, 1, 1, 0, 1],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 1, 0, 1, 0, 0, 0, 0, 1, 3]
    ];

    let roboPos;
    let dronePos;
    const destinoPos = { linha: 9, coluna: 9 };

    let emExecucao = false;
    let modoAutomatico = false;
    let missaoConcluida = false;

    let passos = 0;
    let colisoes = 0;

    let intervaloDrone = null;
    let intervaloAuto = null;

    let roboEl = null;
    let droneEl = null;

    const DIRECOES = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    // ==========================================
    // 2. ELEMENTOS HTML
    // ==========================================

    const cenarioEl = document.getElementById('cenario');
    const statusTexto = document.getElementById('status-texto');
    const modoTexto = document.getElementById('modo-texto');
    const passosTexto = document.getElementById('contador-passos');
    const colisoesTexto = document.getElementById('contador-colisoes');
    const msgVitoria = document.getElementById('mensagem-vitoria');

    if (!cenarioEl) {
        console.error('Elemento #cenario não encontrado.');
        return;
    }

    // ==========================================
    // 3. FUNÇÕES AUXILIARES
    // ==========================================

    function atualizarStatus(texto) {
        if (statusTexto) statusTexto.textContent = texto;
    }

    function atualizarModo(texto) {
        if (modoTexto) modoTexto.textContent = texto;
    }

    function atualizarContadores() {
        if (passosTexto) passosTexto.textContent = passos;
        if (colisoesTexto) colisoesTexto.textContent = colisoes;
    }

    function posicaoValida(linha, coluna) {
        return (
            linha >= 0 &&
            linha < LINHAS &&
            coluna >= 0 &&
            coluna < COLUNAS &&
            mapa[linha][coluna] !== 1
        );
    }

    function atualizarPosicaoVisual(elemento, linha, coluna) {
        if (!elemento) return;

        elemento.style.top = `${linha * TAMANHO_BLOCO}px`;
        elemento.style.left = `${coluna * TAMANHO_BLOCO}px`;
    }

    function pararIntervalos() {
        clearInterval(intervaloDrone);
        clearInterval(intervaloAuto);

        intervaloDrone = null;
        intervaloAuto = null;
    }

    function registrarColisao() {
        colisoes++;
        atualizarContadores();
    }

    // ==========================================
    // 4. CONSTRUIR MAPA
    // ==========================================

    function construirCenario() {
        cenarioEl.innerHTML = '';

        for (let linha = 0; linha < LINHAS; linha++) {
            for (let coluna = 0; coluna < COLUNAS; coluna++) {
                const celula = document.createElement('div');

                celula.className = 'celula';
                celula.style.top = `${linha * TAMANHO_BLOCO}px`;
                celula.style.left = `${coluna * TAMANHO_BLOCO}px`;

                if (mapa[linha][coluna] === 1) {
                    celula.classList.add('obstaculo');
                    celula.textContent = '🧱';
                }

                if (mapa[linha][coluna] === 2) {
                    celula.classList.add('partida');
                }

                if (mapa[linha][coluna] === 3) {
                    celula.classList.add('destino');
                    celula.textContent = '🔋';
                }

                cenarioEl.appendChild(celula);
            }
        }

        criarRobo();
        criarDrone();
    }

    // ==========================================
    // 5. CRIAR ROBÔ
    // ==========================================

    function criarRobo() {
        roboEl = document.createElement('div');
        roboEl.id = 'robo';

        roboEl.innerHTML = `
            <div class="visor-robo">
                <div class="olho"></div>
                <div class="olho"></div>
            </div>
        `;

        atualizarPosicaoVisual(roboEl, roboPos.linha, roboPos.coluna);
        cenarioEl.appendChild(roboEl);
    }

    // ==========================================
    // 6. CRIAR DRONE
    // ==========================================

    function criarDrone() {
        droneEl = document.createElement('div');
        droneEl.className = 'drone';
        droneEl.textContent = '⚡';

        atualizarPosicaoVisual(droneEl, dronePos.linha, dronePos.coluna);
        cenarioEl.appendChild(droneEl);
    }

    // ==========================================
    // 7. TELA DE DERROTA
    // ==========================================

    function perderJogo() {
        if (missaoConcluida) return;

        missaoConcluida = true;
        emExecucao = false;
        modoAutomatico = false;

        pararIntervalos();
        registrarColisao();

        atualizarModo('Derrota');
        atualizarStatus('VOCÊ PERDEU!');

        document.getElementById('tela-game-over')?.remove();

        const tela = document.createElement('div');
        tela.id = 'tela-game-over';

        tela.innerHTML = `
            <div class="game-over-conteudo">
                <div style="font-size:75px;">🚨</div>
                <h2>VOCÊ PERDEU!</h2>
                <p>O drone encontrou seu robô!</p>
                <p>A missão foi encerrada.</p>
                <button id="tentar-novamente">
                    🔄 TENTAR NOVAMENTE
                </button>
            </div>
        `;

        document.body.appendChild(tela);

        tela.style.display = 'flex';

        document
            .getElementById('tentar-novamente')
            .addEventListener('click', reiniciarSimulacao);
    }

    // ==========================================
    // 8. VITÓRIA
    // ==========================================

    function concluirMissao() {
        if (missaoConcluida) return;

        missaoConcluida = true;
        emExecucao = false;
        modoAutomatico = false;

        pararIntervalos();

        atualizarModo('Concluído');
        atualizarStatus('Missão concluída!');

        if (msgVitoria) {
            msgVitoria.classList.remove('oculto');
        }
    }

    // ==========================================
    // 9. MOVIMENTAR ROBÔ
    // ==========================================

    function moverRobo(dLinha, dColuna) {
        if (!emExecucao || missaoConcluida) return;

        const novaLinha = roboPos.linha + dLinha;
        const novaColuna = roboPos.coluna + dColuna;

        if (!posicaoValida(novaLinha, novaColuna)) {
            registrarColisao();
            atualizarStatus('Obstáculo ou limite do mapa!');
            return;
        }

        if (
            novaLinha === dronePos.linha &&
            novaColuna === dronePos.coluna
        ) {
            roboPos = { linha: novaLinha, coluna: novaColuna };
            atualizarPosicaoVisual(roboEl, novaLinha, novaColuna);
            perderJogo();
            return;
        }

        roboPos = {
            linha: novaLinha,
            coluna: novaColuna
        };

        passos++;
        atualizarContadores();

        atualizarPosicaoVisual(roboEl, roboPos.linha, roboPos.coluna);
        atualizarStatus('Explorando terreno...');

        if (
            roboPos.linha === destinoPos.linha &&
            roboPos.coluna === destinoPos.coluna
        ) {
            concluirMissao();
        }
    }

    // ==========================================
    // 10. BUSCAR CAMINHO - BFS
    // ==========================================

    function buscarCaminho(origem, destino, bloquearDrone = false) {
        const fila = [{
            linha: origem.linha,
            coluna: origem.coluna,
            caminho: []
        }];

        const visitados = new Set([
            `${origem.linha},${origem.coluna}`
        ]);

        while (fila.length > 0) {
            const atual = fila.shift();

            if (
                atual.linha === destino.linha &&
                atual.coluna === destino.coluna
            ) {
                return atual.caminho;
            }

            for (const [dl, dc] of DIRECOES) {
                const nl = atual.linha + dl;
                const nc = atual.coluna + dc;
                const chave = `${nl},${nc}`;

                if (!posicaoValida(nl, nc)) continue;
                if (visitados.has(chave)) continue;

                if (
                    bloquearDrone &&
                    nl === dronePos.linha &&
                    nc === dronePos.coluna
                ) {
                    continue;
                }

                visitados.add(chave);

                fila.push({
                    linha: nl,
                    coluna: nc,
                    caminho: [...atual.caminho, [dl, dc]]
                });
            }
        }

        return null;
    }

    // ==========================================
    // 11. MOVIMENTAR DRONE
    // ==========================================

    function atualizarDrone() {
        if (!emExecucao || missaoConcluida) return;

        const caminho = buscarCaminho(dronePos, roboPos);

        const opcoes = [];

        for (const [dl, dc] of DIRECOES) {
            const linha = dronePos.linha + dl;
            const coluna = dronePos.coluna + dc;

            if (!posicaoValida(linha, coluna)) continue;

            opcoes.push({ linha, coluna, dl, dc });
        }

        if (opcoes.length === 0) return;

        let escolhido = null;

        // 75% de chance de perseguir o robô.
        if (caminho && caminho.length > 0 && Math.random() < 0.75) {
            const [dl, dc] = caminho[0];

            escolhido = opcoes.find(
                p => p.dl === dl && p.dc === dc
            );
        }

        // 25% de chance de andar aleatoriamente.
        if (!escolhido) {
            escolhido = opcoes[
                Math.floor(Math.random() * opcoes.length)
            ];
        }

        dronePos = {
            linha: escolhido.linha,
            coluna: escolhido.coluna
        };

        atualizarPosicaoVisual(droneEl, dronePos.linha, dronePos.coluna);

        if (
            dronePos.linha === roboPos.linha &&
            dronePos.coluna === roboPos.coluna
        ) {
            perderJogo();
        }
    }

    // ==========================================
    // 12. PILOTO AUTOMÁTICO
    // ==========================================

    function executarPilotoAutomatico() {
        if (!emExecucao || !modoAutomatico || missaoConcluida) return;

        const rota = buscarCaminho(roboPos, destinoPos, true);

        if (rota === null) {
            atualizarStatus('Procurando uma rota livre...');
            return;
        }

        if (rota.length === 0) {
            concluirMissao();
            return;
        }

        const [dl, dc] = rota[0];
        moverRobo(dl, dc);
    }

    // ==========================================
    // 13. INICIAR
    // ==========================================

    function iniciarSimulacao() {
        if (emExecucao || missaoConcluida) return;

        emExecucao = true;

        atualizarStatus(
            modoAutomatico
                ? 'Piloto automático em execução!'
                : 'Em execução! Use as setas.'
        );

        intervaloDrone = setInterval(atualizarDrone, 650);

        if (modoAutomatico) {
            intervaloAuto = setInterval(executarPilotoAutomatico, 400);
        }
    }

    // ==========================================
    // 14. PAUSAR
    // ==========================================

    function pausarSimulacao() {
        if (missaoConcluida) return;

        emExecucao = false;
        pararIntervalos();

        atualizarStatus('Simulação pausada.');
    }

    // ==========================================
    // 15. REINICIAR
    // ==========================================

    function reiniciarSimulacao() {
        pararIntervalos();

        document.getElementById('tela-game-over')?.remove();

        emExecucao = false;
        modoAutomatico = false;
        missaoConcluida = false;

        passos = 0;
        colisoes = 0;

        roboPos = { linha: 0, coluna: 0 };
        dronePos = { linha: 4, coluna: 6 };

        atualizarContadores();
        atualizarModo('Manual');
        atualizarStatus('Pronto para iniciar.');

        if (msgVitoria) {
            msgVitoria.classList.add('oculto');
        }

        construirCenario();
    }

    // ==========================================
    // 16. PILOTO AUTOMÁTICO
    // ==========================================

    function alternarPilotoAutomatico() {
        if (missaoConcluida) return;

        modoAutomatico = !modoAutomatico;

        clearInterval(intervaloAuto);
        intervaloAuto = null;

        if (modoAutomatico) {
            atualizarModo('Automático (IA)');
            atualizarStatus('Calculando rota...');

            if (!emExecucao) {
                iniciarSimulacao();
            } else {
                intervaloAuto = setInterval(executarPilotoAutomatico, 400);
            }
        } else {
            atualizarModo('Manual');
            atualizarStatus('Modo manual ativado.');
        }
    }

    // ==========================================
    // 17. TECLADO
    // ==========================================

    document.addEventListener('keydown', evento => {
        if (!emExecucao || modoAutomatico || missaoConcluida) return;

        const movimentos = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1]
        };

        if (movimentos[evento.key]) {
            evento.preventDefault();

            const [dl, dc] = movimentos[evento.key];
            moverRobo(dl, dc);
        }
    });

    // ==========================================
    // 18. BOTÕES
    // ==========================================

    function ligarBotao(id, funcao) {
        const botao = document.getElementById(id);

        if (botao) {
            botao.addEventListener('click', funcao);
        }
    }

    ligarBotao('btn-iniciar', iniciarSimulacao);
    ligarBotao('btn-pausar', pausarSimulacao);
    ligarBotao('btn-reiniciar', reiniciarSimulacao);
    ligarBotao('btn-auto', alternarPilotoAutomatico);
    ligarBotao('btn-jogar-novamente', reiniciarSimulacao);

    // ==========================================
    // 19. COMEÇAR JOGO
    // ==========================================

    roboPos = { linha: 0, coluna: 0 };
    dronePos = { linha: 4, coluna: 6 };

    construirCenario();
    atualizarContadores();
    atualizarModo('Manual');
    atualizarStatus('Pronto para iniciar.');
}
