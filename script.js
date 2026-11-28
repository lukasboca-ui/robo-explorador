
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// CONFIGURAÇÕES
// =====================================

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

const VELOCIDADE_ROBO = 900;
const VELOCIDADE_DRONE = 250;
const TEMPO_REINICIO = 2000;

const MAPA_INICIAL = [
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

let mapa = [];

let robo = { linha: 0, coluna: 0 };
let drone = { linha: 4, coluna: 6 };
let destino = { linha: 9, coluna: 9 };

let passos = 0;
let colisoes = 0;

let jogoAtivo = false;
let jogoTerminou = false;
let modoAutomatico = false;

let intervaloRobo = null;
let intervaloDrone = null;
let reinicioAutomatico = null;

let elementoRobo;
let elementoDrone;

// =====================================
// INICIAR
// =====================================

function iniciarJogo() {
    mapa = MAPA_INICIAL.map(linha => [...linha]);

    criarTabuleiro();
    criarPersonagens();
    atualizarPainel();

    document.getElementById("btn-iniciar").addEventListener("click", iniciarManual);
    document.getElementById("btn-pausar").addEventListener("click", pausarJogo);
    document.getElementById("btn-reiniciar").addEventListener("click", reiniciarJogo);
    document.getElementById("btn-auto").addEventListener("click", iniciarAutomatico);
    document.getElementById("btn-jogar-novamente").addEventListener("click", reiniciarJogo);
    document.getElementById("btn-tentar-novamente").addEventListener("click", reiniciarJogo);

    document.addEventListener("keydown", controlarTeclado);

    atualizarStatus("Aguardando início...");
}

// =====================================
// CRIAR TABULEIRO
// =====================================

function criarTabuleiro() {
    const cenario = document.getElementById("cenario");
    cenario.innerHTML = "";

    // Garante que o cenário seja a referência dos personagens
    cenario.style.position = "relative";
    cenario.style.display = "grid";
    cenario.style.gridTemplateColumns = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;
    cenario.style.gridTemplateRows = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.classList.add("celula");

            celula.style.width = `${TAMANHO_CELULA}px`;
            celula.style.height = `${TAMANHO_CELULA}px`;
            celula.style.gridRow = linha + 1;
            celula.style.gridColumn = coluna + 1;
            celula.style.border = "1px solid #475569";
            celula.style.display = "flex";

            if (mapa[linha][coluna] === 1) {
                celula.classList.add("obstaculo");
                celula.style.backgroundColor = "#64748b";
                celula.style.border = "2px solid #94a3b8";
            }

            if (mapa[linha][coluna] === 2) {
                celula.classList.add("partida");
                celula.style.backgroundColor = "#0284c7";
            }

            if (mapa[linha][coluna] === 3) {
                celula.classList.add("destino");
                celula.style.backgroundColor = "#16a34a";
            }

            cenario.appendChild(celula);
        }
    }
}

// =====================================
// CRIAR PERSONAGENS
// =====================================

function criarPersonagens() {
    const cenario = document.getElementById("cenario");

    elementoRobo = document.createElement("div");
    elementoRobo.id = "robo";
    elementoRobo.textContent = "🤖";

    // Força a aparência e a posição do robô
    elementoRobo.style.position = "absolute";
    elementoRobo.style.width = "50px";
    elementoRobo.style.height = "50px";
    elementoRobo.style.display = "flex";
    elementoRobo.style.alignItems = "center";
    elementoRobo.style.justifyContent = "center";
    elementoRobo.style.fontSize = "32px";
    elementoRobo.style.zIndex = "20";
    elementoRobo.style.pointerEvents = "none";

    elementoDrone = document.createElement("div");
    elementoDrone.classList.add("drone");
    elementoDrone.textContent = "🚁";

    elementoDrone.style.position = "absolute";
    elementoDrone.style.width = "50px";
    elementoDrone.style.height = "50px";
    elementoDrone.style.display = "flex";
    elementoDrone.style.alignItems = "center";
    elementoDrone.style.justifyContent = "center";
    elementoDrone.style.fontSize = "30px";
    elementoDrone.style.zIndex = "21";
    elementoDrone.style.pointerEvents = "none";

    cenario.appendChild(elementoRobo);
    cenario.appendChild(elementoDrone);

    atualizarPosicoes();
}

// =====================================
// ATUALIZAR POSIÇÕES
// =====================================

function atualizarPosicoes() {
    elementoRobo.style.top = `${robo.linha * TAMANHO_CELULA}px`;
    elementoRobo.style.left = `${robo.coluna * TAMANHO_CELULA}px`;

    elementoDrone.style.top = `${drone.linha * TAMANHO_CELULA}px`;
    elementoDrone.style.left = `${drone.coluna * TAMANHO_CELULA}px`;
}

// =====================================
// PAINEL
// =====================================

function atualizarPainel() {
    document.getElementById("contador-passos").textContent = passos;
    document.getElementById("contador-colisoes").textContent = colisoes;

    document.getElementById("modo-texto").textContent =
        modoAutomatico ? "Piloto Automático" : "Manual";
}

function atualizarStatus(mensagem) {
    document.getElementById("status-texto").textContent = mensagem;
}

// =====================================
// MOVIMENTO VÁLIDO
// =====================================

function movimentoValido(linha, coluna) {
    if (linha < 0 || linha >= TAMANHO) return false;
    if (coluna < 0 || coluna >= TAMANHO) return false;

    return mapa[linha][coluna] !== 1;
}

// =====================================
// ENCONTRAR CAMINHO
// =====================================

function encontrarCaminho(origem, objetivo) {
    const fila = [[origem.linha, origem.coluna, []]];
    const visitados = new Set();

    const direcoes = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    while (fila.length > 0) {
        const atual = fila.shift();

        const linha = atual[0];
        const coluna = atual[1];
        const caminho = atual[2];

        const chave = `${linha},${coluna}`;

        if (visitados.has(chave)) continue;
        visitados.add(chave);

        if (linha === objetivo.linha && coluna === objetivo.coluna) {
            return caminho;
        }

        for (const direcao of direcoes) {
            const novaLinha = linha + direcao[0];
            const novaColuna = coluna + direcao[1];

            if (!movimentoValido(novaLinha, novaColuna)) continue;

            const novaChave = `${novaLinha},${novaColuna}`;

            if (!visitados.has(novaChave)) {
                fila.push([
                    novaLinha,
                    novaColuna,
                    [
                        ...caminho,
                        {
                            linha: novaLinha,
                            coluna: novaColuna
                        }
                    ]
                ]);
            }
        }
    }

    return [];
}

// =====================================
// TECLADO
// =====================================

function controlarTeclado(evento) {
    const teclas = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ];

    if (!teclas.includes(evento.key)) return;

    evento.preventDefault();

    if (!jogoAtivo || jogoTerminou || modoAutomatico) return;

    let linha = robo.linha;
    let coluna = robo.coluna;

    if (evento.key === "ArrowUp") linha--;
    if (evento.key === "ArrowDown") linha++;
    if (evento.key === "ArrowLeft") coluna--;
    if (evento.key === "ArrowRight") coluna++;

    moverRobo(linha, coluna);
}

// =====================================
// MOVIMENTAR ROBÔ
// =====================================

function moverRobo(novaLinha, novaColuna) {
    if (!jogoAtivo || jogoTerminou) return;
    if (!movimentoValido(novaLinha, novaColuna)) return;

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    passos++;

    atualizarPosicoes();
    atualizarPainel();

    if (verificarVitoria()) return;

    verificarColisao();
}

// =====================================
// PILOTO AUTOMÁTICO
// =====================================

function moverRoboAutomatico() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(robo, destino);

    if (caminho.length === 0) {
        atualizarStatus("Não foi possível encontrar o caminho!");
        pausarJogo();
        return;
    }

    const proximo = caminho[0];

    moverRobo(proximo.linha, proximo.coluna);
}

// =====================================
// MOVIMENTAR DRONE
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    const proximo = caminho[0];

    drone.linha = proximo.linha;
    drone.coluna = proximo.coluna;

    atualizarPosicoes();
    verificarColisao();
}

// =====================================
// VITÓRIA
// =====================================

function verificarVitoria() {
    if (
        robo.linha === destino.linha &&
        robo.coluna === destino.coluna
    ) {
        jogoTerminou = true;
        jogoAtivo = false;

        limparIntervalos();

        atualizarStatus("Missão concluída!");

        const mensagem = document.getElementById("mensagem-vitoria");
        mensagem.classList.remove("oculto");
        mensagem.style.display = "block";

        if (modoAutomatico) {
            reinicioAutomatico = setTimeout(() => {
                reiniciarJogo(true);
            }, TEMPO_REINICIO);
        }

        return true;
    }

    return false;
}

// =====================================
// COLISÃO E DERROTA
// =====================================

function verificarColisao() {
    if (
        robo.linha === drone.linha &&
        robo.coluna === drone.coluna
    ) {
        colisoes++;
        atualizarPainel();
        terminarJogo();
    }
}

function terminarJogo() {
    if (jogoTerminou) return;

    jogoTerminou = true;
    jogoAtivo = false;

    limparIntervalos();

    atualizarStatus("O drone capturou o robô!");

    document.getElementById("tela-game-over").style.display = "flex";

    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo(true);
        }, TEMPO_REINICIO);
    }
}

// =====================================
// SIMULAÇÃO
// =====================================

function iniciarSimulacao(automatico = false) {
    if (jogoTerminou) return;

    limparIntervalos();

    jogoAtivo = true;
    modoAutomatico = automatico;

    atualizarPainel();

    atualizarStatus(
        automatico
            ? "Piloto automático ativado!"
            : "Simulação iniciada!"
    );

    if (automatico) {
        intervaloRobo = setInterval(
            moverRoboAutomatico,
            VELOCIDADE_ROBO
        );
    }

    intervaloDrone = setInterval(
        moverDrone,
        VELOCIDADE_DRONE
    );
}

function iniciarManual() {
    iniciarSimulacao(false);
}

function iniciarAutomatico() {
    iniciarSimulacao(true);
}

// =====================================
// PAUSAR
// =====================================

function pausarJogo() {
    jogoAtivo = false;
    limparIntervalos();
    atualizarStatus("Simulação pausada.");
}

// =====================================
// LIMPAR TEMPORIZADORES
// =====================================

function limparIntervalos() {
    if (intervaloRobo !== null) {
        clearInterval(intervaloRobo);
        intervaloRobo = null;
    }

    if (intervaloDrone !== null) {
        clearInterval(intervaloDrone);
        intervaloDrone = null;
    }

    if (reinicioAutomatico !== null) {
        clearTimeout(reinicioAutomatico);
        reinicioAutomatico = null;
    }
}

// =====================================
// REINICIAR
// =====================================

function reiniciarJogo(continuarAutomatico = false) {
    limparIntervalos();

    jogoAtivo = false;
    jogoTerminou = false;
    modoAutomatico = false;

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 4, coluna: 6 };
    destino = { linha: 9, coluna: 9 };

    passos = 0;
    colisoes = 0;

    mapa = MAPA_INICIAL.map(linha => [...linha]);

    document.getElementById("tela-game-over").style.display = "none";

    const mensagem = document.getElementById("mensagem-vitoria");
    mensagem.classList.add("oculto");
    mensagem.style.display = "";

    criarTabuleiro();
    criarPersonagens();

    atualizarPainel();
    atualizarStatus("Jogo reiniciado!");

    if (continuarAutomatico) {
        iniciarSimulacao(true);
    }
}
