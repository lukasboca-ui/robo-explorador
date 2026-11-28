
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// 1. CONFIGURAÇÕES
// =====================================

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

let mapa = [];

let robo = { linha: 0, coluna: 0 };
let drone = { linha: 4, coluna: 6 };
const destino = { linha: 9, coluna: 9 };

let emExecucao = false;
let modoAutomatico = false;
let missaoConcluida = false;

let passos = 0;
let colisoes = 0;

let intervaloDrone = null;
let intervaloAuto = null;
let temporizadorReinicio = null;

let roboEl = null;
let droneEl = null;

// Movimentos possíveis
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
// 3. INICIAR
// =====================================

function iniciarJogo() {
    const cenario = document.getElementById("cenario");

    if (!cenario) {
        console.error("Não encontrei o elemento #cenario no HTML.");
        return;
    }

    criarMapa();
    prepararCenario();
    desenharMapa();
    criarRobo();
    criarDrone();
    prepararTelaDerrota();

    atualizarContadores();
    atualizarStatus("Pronto para explorar!");
    atualizarModo("Manual");

    configurarBotoes();
    configurarTeclado();
}

function prepararCenario() {
    const cenario = document.getElementById("cenario");

    cenario.style.position = "relative";
    cenario.style.width = "500px";
    cenario.style.height = "500px";
    cenario.style.boxSizing = "content-box";
    cenario.style.overflow = "hidden";
}

// =====================================
// 4. DESENHAR MAPA
// =====================================

function desenharMapa() {
    const cenario = document.getElementById("cenario");
    cenario.innerHTML = "";

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");
            const valor = mapa[linha][coluna];

            celula.classList.add("celula");

            celula.style.position = "absolute";
            celula.style.width = TAMANHO_CELULA + "px";
            celula.style.height = TAMANHO_CELULA + "px";
            celula.style.left = coluna * TAMANHO_CELULA + "px";
            celula.style.top = linha * TAMANHO_CELULA + "px";

            if (valor === 1) {
                celula.classList.add("obstaculo");
            }

            if (valor === 2) {
                celula.classList.add("partida");
                celula.textContent = "🚩";
            }

            if (valor === 3) {
                celula.classList.add("destino");
                celula.textContent = "🔋";
            }

            cenario.appendChild(celula);
        }
    }
}

// =====================================
// 5. ROBÔ
// =====================================

function criarRobo() {
    const cenario = document.getElementById("cenario");

    roboEl = document.createElement("div");
    roboEl.id = "robo";

    roboEl.style.position = "absolute";
    roboEl.style.width = TAMANHO_CELULA + "px";
    roboEl.style.height = TAMANHO_CELULA + "px";
    roboEl.style.zIndex = "5";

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

    roboEl.style.left = robo.coluna * TAMANHO_CELULA + "px";
    roboEl.style.top = robo.linha * TAMANHO_CELULA + "px";
}

// =====================================
// 6. DRONE
// =====================================

function criarDrone() {
    const cenario = document.getElementById("cenario");

    droneEl = document.createElement("div");
    droneEl.classList.add("drone");
    droneEl.textContent = "🚁";

    droneEl.style.position = "absolute";
    droneEl.style.width = TAMANHO_CELULA + "px";
    droneEl.style.height = TAMANHO_CELULA + "px";
    droneEl.style.display = "flex";
    droneEl.style.alignItems = "center";
    droneEl.style.justifyContent = "center";
    droneEl.style.fontSize = "30px";
    droneEl.style.zIndex = "6";

    cenario.appendChild(droneEl);
    atualizarPosicaoDrone();
}

function atualizarPosicaoDrone() {
    if (!droneEl) return;

    droneEl.style.left = drone.coluna * TAMANHO_CELULA + "px";
    droneEl.style.top = drone.linha * TAMANHO_CELULA + "px";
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
// 8. BUSCAR CAMINHO (BFS)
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

        if (mesmaPosicao(atual, objetivo)) {
            return atual.caminho;
        }

        for (const direcao of DIRECOES) {
            const novaLinha = atual.linha + direcao.linha;
            const novaColuna = atual.coluna + direcao.coluna;

            const chave = `${novaLinha},${novaColuna}`;

            if (visitados.has(chave)) continue;

            if (!posicaoValida(novaLinha, novaColuna)) {
                continue;
            }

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
// 9. MOVIMENTO MANUAL
// =====================================

function moverRobo(dLinha, dColuna) {
    if (!emExecucao || missaoConcluida || modoAutomatico) {
        return;
    }

    const novaLinha = robo.linha + dLinha;
    const novaColuna = robo.coluna + dColuna;

    if (!posicaoValida(novaLinha, novaColuna)) {
        colisoes++;
        atualizarContadores();
        atualizarStatus("O robô encontrou um muro!");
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
// 10. PILOTO AUTOMÁTICO
// =====================================

function executarPilotoAutomatico() {
    if (!emExecucao || !modoAutomatico || missaoConcluida) {
        return;
    }

    const caminho = encontrarCaminho(robo, destino, true);

    if (caminho.length === 0) {
        atualizarStatus("Procurando outro caminho...");
        return;
    }

    const proximo = caminho[0];

    // Não deixa o robô entrar na posição do drone
    if (mesmaPosicao(proximo, drone)) {
        atualizarStatus("Desviando do drone...");
        return;
    }

    robo.linha = proximo.linha;
    robo.coluna = proximo.coluna;
    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();
    atualizarStatus("Robô explorando o labirinto...");

    verificarVitoria();
}

// =====================================
// 11. MOVIMENTO DO DRONE
// =====================================

function moverDrone() {
    if (!emExecucao || missaoConcluida) return;

    const movimentos = [];

    for (const direcao of DIRECOES) {
        const linha = drone.linha + direcao.linha;
        const coluna = drone.coluna + direcao.coluna;

        if (posicaoValida(linha, coluna)) {
            movimentos.push({ linha, coluna });
        }
    }

    if (movimentos.length === 0) return;

    let proximo = null;

    // 75% de chance de seguir o robô
    if (Math.random() < 0.75) {
        const caminho = encontrarCaminho(drone, robo);

        if (caminho.length > 0) {
            proximo = caminho[0];
        }
    }

    // Se não encontrar caminho, patrulha aleatoriamente
    if (!proximo) {
        proximo = movimentos[
            Math.floor(Math.random() * movimentos.length)
        ];
    }

    drone.linha = proximo.linha;
    drone.coluna = proximo.coluna;

    atualizarPosicaoDrone();

    if (mesmaPosicao(robo, drone)) {
        colisoes++;
        atualizarContadores();
        perderJogo();
    }
}

// =====================================
// 12. INICIAR SIMULAÇÃO
// =====================================

function iniciarSimulacao() {
    if (emExecucao || missaoConcluida) return;

    emExecucao = true;

    atualizarStatus("Exploração iniciada!");

    intervaloDrone = setInterval(moverDrone, 1800);

    if (modoAutomatico) {
        iniciarIntervaloAutomatico();
    }
}

function iniciarIntervaloAutomatico() {
    if (intervaloAuto || !emExecucao) return;

    // Primeiro movimento acontece imediatamente
    executarPilotoAutomatico();

    if (!emExecucao || missaoConcluida) return;

    intervaloAuto = setInterval(() => {
        executarPilotoAutomatico();
    }, 450);
}

// =====================================
// 13. ATIVAR PILOTO AUTOMÁTICO
// =====================================

function alternarPilotoAutomatico() {
    if (missaoConcluida) return;

    modoAutomatico = true;

    atualizarModo("Automático (IA)");
    atualizarStatus("Piloto automático ativado!");

    if (!emExecucao) {
        iniciarSimulacao();
    } else {
        iniciarIntervaloAutomatico();
    }
}

// =====================================
// 14. PAUSAR
// =====================================

function pausarSimulacao() {
    emExecucao = false;
    modoAutomatico = false;

    pararIntervalos();

    atualizarModo("Manual");
    atualizarStatus("Simulação pausada.");
}

// =====================================
// 15. PARAR INTERVALOS
// =====================================

function pararIntervalos() {
    if (intervaloDrone !== null) {
        clearInterval(intervaloDrone);
        intervaloDrone = null;
    }

    if (intervaloAuto !== null) {
        clearInterval(intervaloAuto);
        intervaloAuto = null;
    }

    if (temporizadorReinicio !== null) {
        clearTimeout(temporizadorReinicio);
        temporizadorReinicio = null;
    }
}

// =====================================
// 16. TELA DE DERROTA
// =====================================

function prepararTelaDerrota() {
    let tela = document.getElementById("tela-game-over");

    // Cria a tela se ela não existir no HTML
    if (!tela) {
        tela = document.createElement("div");
        tela.id = "tela-game-over";

        tela.innerHTML = `
            <div class="game-over-conteudo">
                <h2>🚨 ROBÔ CAPTURADO!</h2>
                <p>O drone encontrou o robô.</p>
                <button id="btn-tentar-novamente">
                    Tentar novamente
                </button>
            </div>
        `;

        document.body.appendChild(tela);
    }

    tela.style.display = "none";
}

// =====================================
// 17. REINICIAR
// =====================================

function reiniciarSimulacao(continuarAutomatico = false) {
    pararIntervalos();

    emExecucao = false;
    modoAutomatico = continuarAutomatico;
    missaoConcluida = false;

    passos = 0;
    colisoes = 0;

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 4, coluna: 6 };

    const tela = document.getElementById("tela-game-over");
    if (tela) tela.style.display = "none";

    const vitoria = document.getElementById("mensagem-vitoria");
    if (vitoria) vitoria.classList.add("oculto");

    desenharMapa();
    criarRobo();
    criarDrone();

    atualizarContadores();

    if (continuarAutomatico) {
        atualizarModo("Automático (IA)");
        atualizarStatus("Nova exploração iniciada!");

        iniciarSimulacao();
    } else {
        atualizarModo("Manual");
        atualizarStatus("Jogo reiniciado!");
    }
}

// =====================================
// 18. DERROTA
// =====================================

function perderJogo() {
    if (missaoConcluida) return;

    const repetir = modoAutomatico;

    missaoConcluida = true;
    emExecucao = false;
    modoAutomatico = false;

    pararIntervalos();

    atualizarStatus("O drone capturou o robô!");
    atualizarModo("Missão interrompida");

    const tela = document.getElementById("tela-game-over");

    if (tela) {
        tela.style.display = "flex";
    }

    if (repetir) {
        temporizadorReinicio = setTimeout(() => {
            reiniciarSimulacao(true);
        }, 2000);
    }
}

// =====================================
// 19. VITÓRIA
// =====================================

function verificarVitoria() {
    if (!mesmaPosicao(robo, destino)) return;

    const repetir = modoAutomatico;

    missaoConcluida = true;
    emExecucao = false;
    modoAutomatico = false;

    pararIntervalos();

    atualizarStatus("Missão concluída!");
    atualizarModo("Destino alcançado!");

    const mensagem = document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.classList.remove("oculto");
    }

    if (repetir) {
        temporizadorReinicio = setTimeout(() => {
            reiniciarSimulacao(true);
        }, 2000);
    }
}

// =====================================
// 20. CONTADORES E STATUS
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
    const contadorPassos = document.getElementById("contador-passos");
    const contadorColisoes = document.getElementById("contador-colisoes");

    if (contadorPassos) {
        contadorPassos.textContent = passos;
    }

    if (contadorColisoes) {
        contadorColisoes.textContent = colisoes;
    }
}

// =====================================
// 21. TECLADO
// =====================================

function configurarTeclado() {
    document.addEventListener("keydown", evento => {
        if (!emExecucao || missaoConcluida || modoAutomatico) {
            return;
        }

        switch (evento.key) {
            case "ArrowUp":
                evento.preventDefault();
                moverRobo(-1, 0);
                break;

            case "ArrowDown":
                evento.preventDefault();
                moverRobo(1, 0);
                break;

            case "ArrowLeft":
                evento.preventDefault();
                moverRobo(0, -1);
                break;

            case "ArrowRight":
                evento.preventDefault();
                moverRobo(0, 1);
                break;
        }
    });
}

// =====================================
// 22. BOTÕES
// =====================================

function configurarBotoes() {
    const iniciar = document.getElementById("btn-iniciar");
    const pausar = document.getElementById("btn-pausar");
    const reiniciar = document.getElementById("btn-reiniciar");
    const auto = document.getElementById("btn-auto");
    const jogarNovamente = document.getElementById("btn-jogar-novamente");
    const tentarNovamente = document.getElementById("btn-tentar-novamente");

    if (iniciar) {
        iniciar.onclick = iniciarSimulacao;
    }

    if (pausar) {
        pausar.onclick = pausarSimulacao;
    }

    if (reiniciar) {
        reiniciar.onclick = () => reiniciarSimulacao(false);
    }

    if (auto) {
        auto.onclick = alternarPilotoAutomatico;
    }

    if (jogarNovamente) {
        jogarNovamente.onclick = () => reiniciarSimulacao(false);
    }

    if (tentarNovamente) {
        tentarNovamente.onclick = () => reiniciarSimulacao(false);
    }
}
