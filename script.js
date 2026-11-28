
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// 1. CONFIGURAÇÕES
// =====================================

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

let mapa = [];

let robo = { linha: 0, coluna: 0 };
let drone = { linha: 4, coluna: 6 };
let destino = { linha: 9, coluna: 9 };

let emExecucao = false;
let modoAutomatico = false;
let missaoConcluida = false;

let passos = 0;
let colisoes = 0;

let intervaloDrone = null;
let intervaloAuto = null;
let temporizadorAuto = null;

let roboEl = null;
let droneEl = null;

const DIRECOES = [
    { linha: -1, coluna: 0 },
    { linha: 1, coluna: 0 },
    { linha: 0, coluna: -1 },
    { linha: 0, coluna: 1 }
];

// =====================================
// 2. MAPA
// =====================================

function criarMapa() {
    mapa = [
        [2,0,0,1,0,0,0,0,0,0],
        [0,1,0,1,0,1,1,1,0,0],
        [0,1,0,0,0,0,0,1,0,1],
        [0,1,1,1,1,1,0,1,0,1],
        [0,0,0,0,0,1,0,0,0,1],
        [1,1,1,1,0,1,1,1,0,0],
        [0,0,0,1,0,0,0,0,0,1],
        [0,1,0,1,1,1,1,1,0,1],
        [0,1,0,0,0,0,0,0,0,0],
        [0,0,0,1,1,1,1,1,0,3]
    ];
}

// =====================================
// 3. INICIAR O JOGO
// =====================================

function iniciarJogo() {
    const cenario = document.getElementById("cenario");

    if (!cenario) {
        console.error("Elemento #cenario não encontrado.");
        return;
    }

    criarMapa();

    cenario.innerHTML = "";

    cenario.style.display = "grid";
    cenario.style.gridTemplateColumns = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;
    cenario.style.gridTemplateRows = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;
    cenario.style.width = `${TAMANHO * TAMANHO_CELULA}px`;
    cenario.style.height = `${TAMANHO * TAMANHO_CELULA}px`;
    cenario.style.position = "relative";

    desenharMapa();
    criarRobo();
    criarDrone();

    atualizarContadores();
    atualizarModo("Manual");
    atualizarStatus("Pronto para explorar!");

    configurarBotoes();
    configurarTeclado();
}

// =====================================
// 4. DESENHAR O MAPA
// =====================================

function desenharMapa() {
    const cenario = document.getElementById("cenario");

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.classList.add("celula");

            const valor = mapa[linha][coluna];

            if (valor === 1) {
                celula.classList.add("obstaculo");
            }

            if (valor === 2) {
                celula.classList.add("partida");
            }

            if (valor === 3) {
                celula.classList.add("destino");
            }

            celula.style.width = `${TAMANHO_CELULA}px`;
            celula.style.height = `${TAMANHO_CELULA}px`;

            cenario.appendChild(celula);
        }
    }
}

// =====================================
// 5. CRIAR O ROBÔ
// =====================================

function criarRobo() {
    const cenario = document.getElementById("cenario");

    roboEl = document.createElement("div");
    roboEl.id = "robo";

    roboEl.innerHTML = `
        <div class="visor-robo">
            <div class="olho"></div>
            <div class="olho"></div>
        </div>
    `;

    cenario.appendChild(roboEl);

    atualizarPosicaoRobo();
}

function atualizarPosicaoRobo() {
    if (!roboEl) return;

    roboEl.style.position = "absolute";
    roboEl.style.left = `${robo.coluna * TAMANHO_CELULA}px`;
    roboEl.style.top = `${robo.linha * TAMANHO_CELULA}px`;
    roboEl.style.zIndex = "10";
}

// =====================================
// 6. CRIAR O DRONE
// =====================================

function criarDrone() {
    const cenario = document.getElementById("cenario");

    droneEl = document.createElement("div");
    droneEl.classList.add("drone");
    droneEl.textContent = "🚁";

    droneEl.style.position = "absolute";
    droneEl.style.width = `${TAMANHO_CELULA}px`;
    droneEl.style.height = `${TAMANHO_CELULA}px`;
    droneEl.style.display = "flex";
    droneEl.style.alignItems = "center";
    droneEl.style.justifyContent = "center";
    droneEl.style.fontSize = "30px";
    droneEl.style.zIndex = "11";

    cenario.appendChild(droneEl);

    atualizarPosicaoDrone();
}

function atualizarPosicaoDrone() {
    if (!droneEl) return;

    droneEl.style.left = `${drone.coluna * TAMANHO_CELULA}px`;
    droneEl.style.top = `${drone.linha * TAMANHO_CELULA}px`;
}

// =====================================
// 7. VERIFICAR POSIÇÕES
// =====================================

function posicaoValida(linha, coluna) {
    if (
        linha < 0 ||
        coluna < 0 ||
        linha >= TAMANHO ||
        coluna >= TAMANHO
    ) {
        return false;
    }

    return mapa[linha][coluna] !== 1;
}

function mesmaPosicao(a, b) {
    return a.linha === b.linha &&
           a.coluna === b.coluna;
}

// =====================================
// 8. MOVIMENTAR O ROBÔ
// =====================================

function moverRobo(dLinha, dColuna) {
    if (!emExecucao || missaoConcluida) return;

    const novaLinha = robo.linha + dLinha;
    const novaColuna = robo.coluna + dColuna;

    if (!posicaoValida(novaLinha, novaColuna)) {
        colisoes++;
        atualizarContadores();
        atualizarStatus("Caminho bloqueado!");
        return;
    }

    if (
        novaLinha === drone.linha &&
        novaColuna === drone.coluna
    ) {
        colisoes++;
        atualizarContadores();
        perderJogo();
        return;
    }

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();

    verificarVitoria();
}

// =====================================
// 9. CAMINHO MAIS CURTO (BFS)
// =====================================

function encontrarCaminho(inicio, objetivo, evitarDrone = false) {
    const fila = [{
        linha: inicio.linha,
        coluna: inicio.coluna,
        caminho: []
    }];

    const visitados = new Set();

    visitados.add(`${inicio.linha},${inicio.coluna}`);

    while (fila.length > 0) {
        const atual = fila.shift();

        if (
            atual.linha === objetivo.linha &&
            atual.coluna === objetivo.coluna
        ) {
            return atual.caminho;
        }

        for (const direcao of DIRECOES) {
            const novaLinha = atual.linha + direcao.linha;
            const novaColuna = atual.coluna + direcao.coluna;

            const chave = `${novaLinha},${novaColuna}`;

            if (visitados.has(chave)) continue;

            if (!posicaoValida(novaLinha, novaColuna)) continue;

            if (
                evitarDrone &&
                novaLinha === drone.linha &&
                novaColuna === drone.coluna
            ) {
                continue;
            }

            visitados.add(chave);

            fila.push({
                linha: novaLinha,
                coluna: novaColuna,
                caminho: [
                    ...atual.caminho,
                    {
                        linha: novaLinha,
                        coluna: novaColuna
                    }
                ]
            });
        }
    }

    return [];
}

// =====================================
// 10. MOVIMENTAÇÃO DO DRONE
// =====================================

function moverDrone() {
    if (!emExecucao || missaoConcluida) return;

    let movimentos = [];

    for (const direcao of DIRECOES) {
        const linha = drone.linha + direcao.linha;
        const coluna = drone.coluna + direcao.coluna;

        if (!posicaoValida(linha, coluna)) continue;

        movimentos.push({ linha, coluna });
    }

    if (movimentos.length === 0) return;

    // Na maioria das vezes, o drone tenta perseguir o robô.
    if (Math.random() < 0.75) {
        const caminho = encontrarCaminho(drone, robo);

        if (caminho.length > 0) {
            const proximo = caminho[0];

            drone.linha = proximo.linha;
            drone.coluna = proximo.coluna;
        } else {
            movimentoAleatorio(movimentos);
        }
    } else {
        movimentoAleatorio(movimentos);
    }

    atualizarPosicaoDrone();

    // Verifica se o drone capturou o robô.
    if (mesmaPosicao(robo, drone)) {
        perderJogo();
    }
}

function movimentoAleatorio(movimentos) {
    const escolha = movimentos[
        Math.floor(Math.random() * movimentos.length)
    ];

    drone.linha = escolha.linha;
    drone.coluna = escolha.coluna;
}

// =====================================
// 11. PILOTO AUTOMÁTICO
// =====================================

function executarPilotoAutomatico() {
    if (!emExecucao || missaoConcluida || !modoAutomatico) {
        return;
    }

    const caminho = encontrarCaminho(robo, destino, true);

    if (caminho.length === 0) {
        atualizarStatus("Procurando outro caminho...");
        return;
    }

    const proximo = caminho[0];

    if (mesmaPosicao(proximo, drone)) {
        return;
    }

    robo.linha = proximo.linha;
    robo.coluna = proximo.coluna;

    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();

    verificarVitoria();
}

// =====================================
// 12. ATIVAR PILOTO AUTOMÁTICO
// =====================================

function alternarPilotoAutomatico() {
    if (missaoConcluida) return;

    clearTimeout(temporizadorAuto);
    clearInterval(intervaloAuto);

    modoAutomatico = true;

    atualizarModo("Automático (IA)");
    atualizarStatus("Robô explorando automaticamente...");

    if (!emExecucao) {
        iniciarSimulacao();
    }

    intervaloAuto = setInterval(() => {
        executarPilotoAutomatico();
    }, 400);

    // Volta para o manual depois de 2 segundos.
    temporizadorAuto = setTimeout(() => {
        if (missaoConcluida) return;

        modoAutomatico = false;

        clearInterval(intervaloAuto);
        intervaloAuto = null;
        temporizadorAuto = null;

        atualizarModo("Manual");
        atualizarStatus("Piloto automático finalizado!");
    }, 2000);
}

// =====================================
// 13. INICIAR SIMULAÇÃO
// =====================================

function iniciarSimulacao() {
    if (emExecucao || missaoConcluida) return;

    emExecucao = true;

    atualizarStatus("Exploração iniciada!");

    intervaloDrone = setInterval(() => {
        moverDrone();
    }, 650);

    if (modoAutomatico) {
        intervaloAuto = setInterval(() => {
            executarPilotoAutomatico();
        }, 400);
    }
}

// =====================================
// 14. PAUSAR SIMULAÇÃO
// =====================================

function pausarSimulacao() {
    emExecucao = false;

    pararIntervalos();

    modoAutomatico = false;

    atualizarModo("Manual");
    atualizarStatus("Simulação pausada.");
}

// =====================================
// 15. PARAR INTERVALOS
// =====================================

function pararIntervalos() {
    clearInterval(intervaloDrone);
    clearInterval(intervaloAuto);
    clearTimeout(temporizadorAuto);

    intervaloDrone = null;
    intervaloAuto = null;
    temporizadorAuto = null;
}

// =====================================
// 16. REINICIAR SIMULAÇÃO
// =====================================

function reiniciarSimulacao() {
    pararIntervalos();

    emExecucao = false;
    modoAutomatico = false;
    missaoConcluida = false;

    passos = 0;
    colisoes = 0;

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 4, coluna: 6 };

    const telaGameOver = document.getElementById("tela-game-over");

    if (telaGameOver) {
        telaGameOver.remove();
    }

    const mensagemVitoria = document.getElementById("mensagem-vitoria");

    if (mensagemVitoria) {
        mensagemVitoria.classList.add("oculto");
    }

    const cenario = document.getElementById("cenario");

    cenario.innerHTML = "";

    desenharMapa();
    criarRobo();
    criarDrone();

    atualizarContadores();
    atualizarModo("Manual");
    atualizarStatus("Simulação reiniciada!");

    iniciarSimulacao();
}

// =====================================
// 17. TELA DE DERROTA
// =====================================

function perderJogo() {
    if (missaoConcluida) return;

    missaoConcluida = true;
    emExecucao = false;

    pararIntervalos();

    modoAutomatico = false;

    atualizarModo("Manual");
    atualizarStatus("O drone capturou o robô!");

    let tela = document.getElementById("tela-game-over");

    if (!tela) {
        tela = document.createElement("div");
        tela.id = "tela-game-over";

        tela.innerHTML = `
            <div class="game-over-conteudo">
                <h1>VOCÊ PERDEU!</h1>
                <p>O drone capturou o robô.</p>
                <button id="tentar-novamente">
                    Tentar novamente
                </button>
            </div>
        `;

        document.body.appendChild(tela);
    }

    tela.style.display = "flex";

    const botao = document.getElementById("tentar-novamente");

    botao.onclick = () => {
        reiniciarSimulacao();
    };
}

// =====================================
// 18. VERIFICAR VITÓRIA
// =====================================

function verificarVitoria() {
    if (!mesmaPosicao(robo, destino)) return;

    missaoConcluida = true;
    emExecucao = false;

    pararIntervalos();

    modoAutomatico = false;

    atualizarModo("Missão concluída!");
    atualizarStatus("O robô chegou à saída!");

    const mensagem = document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.classList.remove("oculto");
    }
}

// =====================================
// 19. ATUALIZAR INFORMAÇÕES
// =====================================

function atualizarStatus(texto) {
    const elemento = document.getElementById("status-texto");

    if (elemento) {
        elemento.textContent = texto;
    }
}

function atualizarModo(texto) {
    const elemento = document.getElementById("modo-texto");

    if (elemento) {
        elemento.textContent = texto;
    }
}

function atualizarContadores() {
    const elementoPassos = document.getElementById("contador-passos");
    const elementoColisoes = document.getElementById("contador-colisoes");

    if (elementoPassos) {
        elementoPassos.textContent = passos;
    }

    if (elementoColisoes) {
        elementoColisoes.textContent = colisoes;
    }
}

// =====================================
// 20. CONTROLES DO TECLADO
// =====================================

function configurarTeclado() {
    document.addEventListener("keydown", (evento) => {
        const teclas = [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight"
        ];

        if (!teclas.includes(evento.key)) return;

        evento.preventDefault();

        if (!emExecucao || missaoConcluida || modoAutomatico) {
            return;
        }

        switch (evento.key) {
            case "ArrowUp":
                moverRobo(-1, 0);
                break;

            case "ArrowDown":
                moverRobo(1, 0);
                break;

            case "ArrowLeft":
                moverRobo(0, -1);
                break;

            case "ArrowRight":
                moverRobo(0, 1);
                break;
        }
    });
}

// =====================================
// 21. BOTÕES
// =====================================

function configurarBotoes() {
    const iniciar = document.getElementById("btn-iniciar");
    const pausar = document.getElementById("btn-pausar");
    const reiniciar = document.getElementById("btn-reiniciar");
    const automatico = document.getElementById("btn-auto");
    const jogarNovamente = document.getElementById("btn-jogar-novamente");

    if (iniciar) {
        iniciar.onclick = iniciarSimulacao;
    }

    if (pausar) {
        pausar.onclick = pausarSimulacao;
    }

    if (reiniciar) {
        reiniciar.onclick = reiniciarSimulacao;
    }

    if (automatico) {
        automatico.onclick = alternarPilotoAutomatico;
    }

    if (jogarNovamente) {
        jogarNovamente.onclick = reiniciarSimulacao;
    }
}
