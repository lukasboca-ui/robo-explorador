
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// CONFIGURAÇÕES
// =====================================

// MAPA MANUAL: 10 x 10
const TAMANHO_MANUAL = 10;
const CELULA_MANUAL = 50;

// MAPA AUTOMÁTICO: 12 x 12
const TAMANHO_AUTO = 12;
const CELULA_AUTO = 42;

// VELOCIDADES
const VELOCIDADE_ROBO = 550;
const VELOCIDADE_DRONE_VITORIA = 1800;
const VELOCIDADE_DRONE_DERROTA = 350;

const TEMPO_REINICIO = 2000;

// =====================================
// MAPA ORIGINAL DO MODO MANUAL
// =====================================

const MAPA_MANUAL = [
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

// =====================================
// MAPA MAIOR DO PILOTO AUTOMÁTICO
// =====================================

const MAPA_AUTOMATICO = [
    [2,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,1,1,0,0,0,0],
    [0,0,1,1,1,0,0,0,0,1,1,0],
    [0,0,0,0,1,0,1,1,0,0,0,0],
    [0,1,1,0,0,0,0,0,0,1,0,0],
    [0,1,0,0,0,1,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,1,1,0,0],
    [0,1,1,0,1,0,0,0,0,0,0,0],
    [0,0,0,0,1,0,1,1,0,1,0,0],
    [0,1,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,1,1,0,1,0,0,0,1,0],
    [0,0,0,0,0,0,0,0,0,0,0,3]
];

// =====================================
// QUATRO CAMINHOS DO PILOTO AUTOMÁTICO
// =====================================

// Caminho 1: vitória
// Caminho 2: derrota
// Caminho 3: vitória
// Caminho 4: derrota

const CAMINHOS = [
    {
        nome: "1 de 4 - Vitória",
        resultado: "vitoria",
        pontos: [
            { linha: 0, coluna: 11 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "2 de 4 - Derrota",
        resultado: "derrota",
        pontos: [
            { linha: 0, coluna: 11 },
            { linha: 11, coluna: 0 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "3 de 4 - Vitória",
        resultado: "vitoria",
        pontos: [
            { linha: 11, coluna: 0 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "4 de 4 - Derrota",
        resultado: "derrota",
        pontos: [
            { linha: 11, coluna: 0 },
            { linha: 0, coluna: 11 },
            { linha: 11, coluna: 11 }
        ]
    }
];

// =====================================
// VARIÁVEIS
// =====================================

let mapa = [];

let tamanho = TAMANHO_MANUAL;
let tamanhoCelula = CELULA_MANUAL;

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

let sequenciaCaminhos = 0;
let caminhoAtual = -1;

let rotaRobo = [];
let indiceRota = 0;

// =====================================
// ERROS
// =====================================

function mostrarErro(mensagem) {
    let aviso = document.getElementById("aviso-teste");

    if (!aviso) {
        aviso = document.createElement("div");
        aviso.id = "aviso-teste";
        aviso.style.position = "fixed";
        aviso.style.bottom = "10px";
        aviso.style.left = "10px";
        aviso.style.right = "10px";
        aviso.style.padding = "15px";
        aviso.style.background = "#7f1d1d";
        aviso.style.color = "white";
        aviso.style.zIndex = "100000";
        aviso.style.borderRadius = "8px";
        aviso.style.fontWeight = "bold";
        document.body.appendChild(aviso);
    }

    aviso.textContent = mensagem;
}

window.addEventListener("error", function(evento) {
    mostrarErro("ERRO NO JAVASCRIPT: " + evento.message);
});

// =====================================
// INICIAR
// =====================================

function iniciarJogo() {
    try {
        mapa = MAPA_MANUAL.map(linha => [...linha]);

        criarTabuleiro();
        criarPersonagens();
        atualizarPainel();

        document.getElementById("btn-iniciar").addEventListener("click", iniciarManual);
        document.getElementById("btn-pausar").addEventListener("click", pausarJogo);
        document.getElementById("btn-reiniciar").addEventListener("click", () => reiniciarJogo());
        document.getElementById("btn-auto").addEventListener("click", iniciarAutomatico);
        document.getElementById("btn-jogar-novamente").addEventListener("click", () => reiniciarJogo());
        document.getElementById("btn-tentar-novamente").addEventListener("click", () => reiniciarJogo());

        document.addEventListener("keydown", controlarTeclado);

        atualizarStatus("Aguardando início...");

    } catch (erro) {
        mostrarErro("ERRO AO INICIAR: " + erro.message);
        console.error(erro);
    }
}

// =====================================
// CRIAR TABULEIRO
// =====================================

function criarTabuleiro() {
    const cenario = document.getElementById("cenario");

    if (!cenario) {
        throw new Error("Elemento #cenario não encontrado!");
    }

    cenario.innerHTML = "";

    cenario.style.position = "relative";
    cenario.style.display = "grid";
    cenario.style.gridTemplateColumns =
        `repeat(${tamanho}, ${tamanhoCelula}px)`;

    cenario.style.gridTemplateRows =
        `repeat(${tamanho}, ${tamanhoCelula}px)`;

    cenario.style.width =
        `${tamanho * tamanhoCelula + 8}px`;

    cenario.style.height =
        `${tamanho * tamanhoCelula + 8}px`;

    for (let linha = 0; linha < tamanho; linha++) {
        for (let coluna = 0; coluna < tamanho; coluna++) {
            const celula = document.createElement("div");

            celula.className = "celula";

            celula.style.width = `${tamanhoCelula}px`;
            celula.style.height = `${tamanhoCelula}px`;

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
// PERSONAGENS
// =====================================

function criarPersonagens() {
    const cenario = document.getElementById("cenario");

    elementoRobo = document.createElement("div");
    elementoRobo.id = "robo";
    elementoRobo.textContent = "🤖";

    elementoDrone = document.createElement("div");
    elementoDrone.className = "drone";
    elementoDrone.textContent = "🚁";

    elementoRobo.style.width = `${tamanhoCelula}px`;
    elementoRobo.style.height = `${tamanhoCelula}px`;

    elementoDrone.style.width = `${tamanhoCelula}px`;
    elementoDrone.style.height = `${tamanhoCelula}px`;

    cenario.appendChild(elementoRobo);
    cenario.appendChild(elementoDrone);

    atualizarPosicoes();
}

// =====================================
// POSIÇÕES
// =====================================

function atualizarPosicoes() {
    elementoRobo.style.top =
        `${robo.linha * tamanhoCelula}px`;

    elementoRobo.style.left =
        `${robo.coluna * tamanhoCelula}px`;

    elementoDrone.style.top =
        `${drone.linha * tamanhoCelula}px`;

    elementoDrone.style.left =
        `${drone.coluna * tamanhoCelula}px`;
}

// =====================================
// PAINEL
// =====================================

function atualizarPainel() {
    document.getElementById("contador-passos").textContent = passos;
    document.getElementById("contador-colisoes").textContent = colisoes;

    document.getElementById("modo-texto").textContent =
        modoAutomatico ? "Piloto Automático" : "Manual";

    if (modoAutomatico && caminhoAtual >= 0) {
        document.getElementById("caminho-texto").textContent =
            CAMINHOS[caminhoAtual].nome;
    } else {
        document.getElementById("caminho-texto").textContent = "Nenhum";
    }
}

function atualizarStatus(mensagem) {
    document.getElementById("status-texto").textContent = mensagem;
}

// =====================================
// MOVIMENTO VÁLIDO
// =====================================

function movimentoValido(linha, coluna) {
    if (linha < 0 || linha >= tamanho) return false;
    if (coluna < 0 || coluna >= tamanho) return false;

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
        const [linha, coluna, caminho] = fila.shift();

        const chave = `${linha},${coluna}`;

        if (visitados.has(chave)) continue;

        visitados.add(chave);

        if (
            linha === objetivo.linha &&
            coluna === objetivo.coluna
        ) {
            return caminho;
        }

        for (const [dl, dc] of direcoes) {
            const novaLinha = linha + dl;
            const novaColuna = coluna + dc;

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
// MONTAR ROTA COMPLETA
// =====================================

function montarRota(pontos) {
    let rotaCompleta = [];

    let posicaoAtual = {
        linha: robo.linha,
        coluna: robo.coluna
    };

    for (const ponto of pontos) {
        const trecho = encontrarCaminho(posicaoAtual, ponto);

        if (
            trecho.length === 0 &&
            (
                posicaoAtual.linha !== ponto.linha ||
                posicaoAtual.coluna !== ponto.coluna
            )
        ) {
            return [];
        }

        rotaCompleta.push(...trecho);

        posicaoAtual = {
            linha: ponto.linha,
            coluna: ponto.coluna
        };
    }

    return rotaCompleta;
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
// ROBÔ AUTOMÁTICO
// =====================================

function moverRoboAutomatico() {
    if (!jogoAtivo || jogoTerminou) return;

    if (indiceRota >= rotaRobo.length) {
        if (!verificarVitoria()) {
            atualizarStatus("O robô não encontrou o destino!");
            pausarJogo();
        }

        return;
    }

    const proximo = rotaRobo[indiceRota];

    indiceRota++;

    moverRobo(proximo.linha, proximo.coluna);
}

// =====================================
// DRONE PERSEGUE O ROBÔ
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    drone.linha = caminho[0].linha;
    drone.coluna = caminho[0].coluna;

    atualizarPosicoes();

    verificarColisao();
}

// =====================================
// VITÓRIA
// =====================================

function verificarVitoria() {
    if (
        robo.linha !== destino.linha ||
        robo.coluna !== destino.coluna
    ) {
        return false;
    }

    if (jogoTerminou) return true;

    jogoTerminou = true;
    jogoAtivo = false;

    limparIntervalos();

    atualizarStatus("🏆 MISSÃO CONCLUÍDA!");

    const mensagem = document.getElementById("mensagem-vitoria");

    if (!mensagem) {
        mostrarErro("Não encontrei a mensagem de vitória no HTML!");
        return true;
    }

    mensagem.classList.remove("oculto");

    mensagem.style.setProperty("position", "fixed", "important");
    mensagem.style.setProperty("top", "0", "important");
    mensagem.style.setProperty("right", "0", "important");
    mensagem.style.setProperty("bottom", "0", "important");
    mensagem.style.setProperty("left", "0", "important");
    mensagem.style.setProperty("width", "100vw", "important");
    mensagem.style.setProperty("height", "100vh", "important");
    mensagem.style.setProperty("z-index", "1000000", "important");
    mensagem.style.setProperty("display", "flex", "important");
    mensagem.style.setProperty("flex-direction", "column", "important");
    mensagem.style.setProperty("justify-content", "center", "important");
    mensagem.style.setProperty("align-items", "center", "important");
    mensagem.style.setProperty("background", "rgba(0, 0, 0, 0.96)", "important");
    mensagem.style.setProperty("color", "white", "important");
    mensagem.style.setProperty("text-align", "center", "important");
    mensagem.style.setProperty("padding", "20px", "important");

    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo(true);
        }, TEMPO_REINICIO);
    }

    return true;
}

// =====================================
// COLISÃO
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
// DERROTA
// =====================================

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
// PREPARAR MAPA MANUAL
// =====================================

function prepararMapaManual() {
    tamanho = TAMANHO_MANUAL;
    tamanhoCelula = CELULA_MANUAL;

    mapa = MAPA_MANUAL.map(linha => [...linha]);

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 4, coluna: 6 };
    destino = { linha: 9, coluna: 9 };

    passos = 0;
    colisoes = 0;

    caminhoAtual = -1;
    rotaRobo = [];
    indiceRota = 0;

    criarTabuleiro();
    criarPersonagens();
    atualizarPainel();
}

// =====================================
// PREPARAR MAPA AUTOMÁTICO
// =====================================

function prepararMapaAutomatico() {
    tamanho = TAMANHO_AUTO;
    tamanhoCelula = CELULA_AUTO;

    mapa = MAPA_AUTOMATICO.map(linha => [...linha]);

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 6, coluna: 6 };
    destino = { linha: 11, coluna: 11 };

    passos = 0;
    colisoes = 0;

    criarTabuleiro();
    criarPersonagens();
    atualizarPainel();
}

// =====================================
// INICIAR SIMULAÇÃO
// =====================================

function iniciarSimulacao(automatico = false) {
    limparIntervalos();

    jogoAtivo = true;
    jogoTerminou = false;
    modoAutomatico = automatico;

    atualizarPainel();

    if (automatico) {
        caminhoAtual = sequenciaCaminhos % CAMINHOS.length;

        const caminhoEscolhido = CAMINHOS[caminhoAtual];

        sequenciaCaminhos++;

        rotaRobo = montarRota(caminhoEscolhido.pontos);
        indiceRota = 0;

        if (rotaRobo.length === 0) {
            jogoAtivo = false;
            atualizarStatus("Erro: não foi possível montar a rota!");
            mostrarErro("Não foi possível montar um dos quatro caminhos.");
            return;
        }

        atualizarPainel();
        atualizarStatus(caminhoEscolhido.nome);

        intervaloRobo = setInterval(
            moverRoboAutomatico,
            VELOCIDADE_ROBO
        );

        const velocidadeDrone =
            caminhoEscolhido.resultado === "vitoria"
                ? VELOCIDADE_DRONE_VITORIA
                : VELOCIDADE_DRONE_DERROTA;

        intervaloDrone = setInterval(
            moverDrone,
            velocidadeDrone
        );

    } else {
        caminhoAtual = -1;

        atualizarPainel();
        atualizarStatus("Simulação iniciada!");

        intervaloDrone = setInterval(
            moverDrone,
            600
        );
    }
}

// =====================================
// MODO MANUAL
// =====================================

function iniciarManual() {
    limparIntervalos();

    reinicioAutomatico = null;

    sequenciaCaminhos = 0;

    esconderTelas();

    prepararMapaManual();

    iniciarSimulacao(false);
}

// =====================================
// PILOTO AUTOMÁTICO
// =====================================

function iniciarAutomatico() {
    limparIntervalos();

    sequenciaCaminhos = 0;

    esconderTelas();

    prepararMapaAutomatico();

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
// TEMPORIZADORES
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
// ESCONDER TELAS
// =====================================

function esconderTelas() {
    document.getElementById("tela-game-over").style.display = "none";

    const mensagem = document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.classList.add("oculto");
        mensagem.style.removeProperty("display");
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

    esconderTelas();

    if (continuarAutomatico) {
        prepararMapaAutomatico();
        iniciarSimulacao(true);
    } else {
        sequenciaCaminhos = 0;
        prepararMapaManual();
        atualizarStatus("Jogo reiniciado!");
    }
}
