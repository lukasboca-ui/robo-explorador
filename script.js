document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// 1. CONFIGURAÇÕES
// =====================================

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

// 0 = caminho
// 1 = muro
// 2 = partida
// 3 = destino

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
// 2. INICIAR JOGO
// =====================================

function iniciarJogo() {
    mapa = MAPA_INICIAL.map(linha => [...linha]);

    criarTabuleiro();
    criarPersonagens();
    atualizarPainel();

    document.getElementById("btn-iniciar")
        .addEventListener("click", iniciarManual);

    document.getElementById("btn-pausar")
        .addEventListener("click", pausarJogo);

    document.getElementById("btn-reiniciar")
        .addEventListener("click", reiniciarJogo);

    document.getElementById("btn-auto")
        .addEventListener("click", iniciarAutomatico);

    document.getElementById("btn-jogar-novamente")
        .addEventListener("click", reiniciarJogo);

    document.getElementById("btn-tentar-novamente")
        .addEventListener("click", reiniciarJogo);

    document.addEventListener("keydown", controlarTeclado);

    atualizarStatus("Aguardando início...");
}

// =====================================
// 3. CRIAR TABULEIRO
// =====================================

function criarTabuleiro() {
    const cenario = document.getElementById("cenario");

    cenario.innerHTML = "";

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.classList.add("celula");

            celula.style.top = `${linha * TAMANHO_CELULA}px`;
            celula.style.left = `${coluna * TAMANHO_CELULA}px`;

            if (mapa[linha][coluna] === 1) {
                celula.classList.add("obstaculo");
            }

            if (mapa[linha][coluna] === 2) {
                celula.classList.add("partida");
            }

            if (mapa[linha][coluna] === 3) {
                celula.classList.add("destino");
            }

            cenario.appendChild(celula);
        }
    }
}

// =====================================
// 4. CRIAR ROBÔ E DRONE
// =====================================

function criarPersonagens() {
    const cenario = document.getElementById("cenario");

    elementoRobo = document.createElement("div");
    elementoRobo.id = "robo";
    elementoRobo.textContent = "🤖";

    elementoDrone = document.createElement("div");
    elementoDrone.classList.add("drone");
    elementoDrone.textContent = "🚁";

    cenario.appendChild(elementoRobo);
    cenario.appendChild(elementoDrone);

    atualizarPosicoes();
}

function atualizarPosicoes() {
    elementoRobo.style.top =
        `${robo.linha * TAMANHO_CELULA}px`;

    elementoRobo.style.left =
        `${robo.coluna * TAMANHO_CELULA}px`;

    elementoDrone.style.top =
        `${drone.linha * TAMANHO_CELULA}px`;

    elementoDrone.style.left =
        `${drone.coluna * TAMANHO_CELULA}px`;
}

// =====================================
// 5. PAINEL DE INFORMAÇÕES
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
// 6. VERIFICAR MOVIMENTO
// =====================================

function movimentoValido(linha, coluna) {
    if (linha < 0 || linha >= TAMANHO) return false;
    if (coluna < 0 || coluna >= TAMANHO) return false;

    if (mapa[linha][coluna] === 1) return false;

    return true;
}

// =====================================
// 7. ENCONTRAR CAMINHO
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

        if (
            linha === objetivo.linha &&
            coluna === objetivo.coluna
        ) {
            return caminho;
        }

        for (const direcao of direcoes) {
            const novaLinha = linha + direcao[0];
            const novaColuna = coluna + direcao[1];

            if (!movimentoValido(novaLinha, novaColuna)) {
                continue;
            }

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
// 8. MOVIMENTAR ROBÔ MANUALMENTE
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

    if (!jogoAtivo || jogoTerminou || modoAutomatico) {
        return;
    }

    let novaLinha = robo.linha;
    let novaColuna = robo.coluna;

    if (evento.key === "ArrowUp") novaLinha--;
    if (evento.key === "ArrowDown") novaLinha++;
    if (evento.key === "ArrowLeft") novaColuna--;
    if (evento.key === "ArrowRight") novaColuna++;

    moverRobo(novaLinha, novaColuna);
}

// =====================================
// 9. MOVIMENTAR ROBÔ
// =====================================

function moverRobo(novaLinha, novaColuna) {
    if (jogoTerminou || !jogoAtivo) return;

    if (!movimentoValido(novaLinha, novaColuna)) {
        return;
    }

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    passos++;

    atualizarPosicoes();
    atualizarPainel();

    verificarColisao();

    if (jogoTerminou) return;

    verificarVitoria();
}

// =====================================
// 10. PILOTO AUTOMÁTICO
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
// 11. MOVIMENTAR DRONE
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
// 12. VERIFICAR COLISÃO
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

// =====================================
// 13. VERIFICAR VITÓRIA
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

        document.getElementById("mensagem-vitoria")
            .classList.remove("oculto");
    }
}

// =====================================
// 14. TELA DE DERROTA
// =====================================

function terminarJogo() {
    if (jogoTerminou) return;

    jogoTerminou = true;
    jogoAtivo = false;

    limparIntervalos();

    atualizarStatus("O drone capturou o robô!");

    document.getElementById("tela-game-over").style.display = "flex";

    // No piloto automático, reinicia depois de 2 segundos.
    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo(true);
        }, 2000);
    }
}

// =====================================
// 15. INICIAR SIMULAÇÃO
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
        // Robô anda a cada 900 milissegundos.
        intervaloRobo = setInterval(
            moverRoboAutomatico,
            900
        );
    }

    // Drone anda somente a cada 2,5 segundos.
    intervaloDrone = setInterval(
        moverDrone,
        2500
    );
}

// =====================================
// 16. BOTÕES
// =====================================

function iniciarManual() {
    iniciarSimulacao(false);
}

function iniciarAutomatico() {
    iniciarSimulacao(true);
}

function pausarJogo() {
    jogoAtivo = false;

    limparIntervalos();

    atualizarStatus("Simulação pausada.");
}

// =====================================
// 17. LIMPAR INTERVALOS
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
// 18. REINICIAR JOGO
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

    document.getElementById("mensagem-vitoria")
        .classList.add("oculto");

    criarTabuleiro();
    criarPersonagens();

    atualizarPainel();
    atualizarStatus("Jogo reiniciado!");

    if (continuarAutomatico) {
        iniciarSimulacao(true);
    }
}