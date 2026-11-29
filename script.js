
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// CONFIGURAÇÕES
// =====================================

const TAMANHO_MANUAL = 10;
const CELULA_MANUAL = 50;

const TAMANHO_AUTO = 12;
const CELULA_AUTO = 42;

const VELOCIDADE_ROBO = 550;
const VELOCIDADE_DRONE_MANUAL = 600;
const VELOCIDADE_DRONE_CACADOR = 250;
const VELOCIDADE_DRONE_FUGA = 650;

const TEMPO_REINICIO = 2000;
const CHANCE_DRONE_BATER = 0.30;

// =====================================
// MAPA MANUAL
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
let vitorias = 0;
let derrotas = 0;
let batidasDrone = 0;
let rodada = 0;
let movimentosDrone = 0;

let jogoAtivo = false;
let jogoTerminou = false;
let modoAutomatico = false;
let droneVaiPegar = false;

let intervaloRobo = null;
let intervaloDrone = null;
let reinicioAutomatico = null;

let elementoRobo;
let elementoDrone;

let rotaRobo = [];
let indiceRota = 0;

// =====================================
// INICIAR
// =====================================

function iniciarJogo() {
    try {
        prepararMapaManual();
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
// MOSTRAR ERRO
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
        document.body.appendChild(aviso);
    }

    aviso.textContent = mensagem;
}

window.addEventListener("error", function(evento) {
    mostrarErro("ERRO NO JAVASCRIPT: " + evento.message);
});

// =====================================
// CRIAR TABULEIRO
// =====================================

function criarTabuleiro() {
    const cenario = document.getElementById("cenario");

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
            celula.style.fontSize = `${tamanhoCelula * 0.48}px`;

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
// CRIAR PERSONAGENS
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
    elementoRobo.style.top = `${robo.linha * tamanhoCelula}px`;
    elementoRobo.style.left = `${robo.coluna * tamanhoCelula}px`;

    elementoDrone.style.top = `${drone.linha * tamanhoCelula}px`;
    elementoDrone.style.left = `${drone.coluna * tamanhoCelula}px`;
}

// =====================================
// PAINEL E PLACAR
// =====================================

function atualizarPainel() {
    document.getElementById("contador-passos").textContent = passos;
    document.getElementById("contador-colisoes").textContent = colisoes;

    document.getElementById("modo-texto").textContent =
        modoAutomatico ? "Piloto Automático" : "Manual";

    document.getElementById("contador-vitorias").textContent = vitorias;
    document.getElementById("contador-derrotas").textContent = derrotas;
    document.getElementById("contador-batidas").textContent = batidasDrone;
    document.getElementById("contador-rodada").textContent = rodada;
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
// EMBARALHAR
// =====================================

function embaralhar(array) {
    const resultado = [...array];

    for (let i = resultado.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [resultado[i], resultado[j]] =
            [resultado[j], resultado[i]];
    }

    return resultado;
}

// =====================================
// ENCONTRAR CAMINHO
// =====================================

function encontrarCaminho(origem, objetivo) {
    const fila = [
        [origem.linha, origem.coluna, []]
    ];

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

        for (const [dl, dc] of embaralhar(direcoes)) {
            const novaLinha = linha + dl;
            const novaColuna = coluna + dc;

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
// GERAR ROTAS DIFERENTES
// =====================================

function gerarRotasAleatorias() {
    const rotas = [];
    const rotasConhecidas = new Set();

    for (let tentativa = 0; tentativa < 50; tentativa++) {
        const caminho = encontrarCaminho(robo, destino);

        if (caminho.length === 0) continue;

        const assinatura = caminho
            .map(p => `${p.linha},${p.coluna}`)
            .join("|");

        if (!rotasConhecidas.has(assinatura)) {
            rotasConhecidas.add(assinatura);
            rotas.push(caminho);
        }

        if (rotas.length >= 8) break;
    }

    return rotas;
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

    verificarColisao();

    if (jogoTerminou) return;

    verificarVitoria();
}

// =====================================
// ROBÔ AUTOMÁTICO
// =====================================

function moverRoboAutomatico() {
    if (!jogoAtivo || jogoTerminou) return;

    if (indiceRota >= rotaRobo.length) {
        verificarVitoria();
        return;
    }

    const proximo = rotaRobo[indiceRota];

    indiceRota++;

    moverRobo(proximo.linha, proximo.coluna);
}

// =====================================
// DRONE BATE NA PAREDE
// =====================================

function droneBateuNaParede() {
    batidasDrone++;
    colisoes++;

    atualizarPainel();
    atualizarStatus("💥 O drone bateu em uma parede!");

    elementoDrone.classList.remove("bateu-parede");

    // Reinicia a animação visual da batida.
    void elementoDrone.offsetWidth;

    elementoDrone.classList.add("bateu-parede");

    setTimeout(() => {
        if (elementoDrone) {
            elementoDrone.classList.remove("bateu-parede");
        }
    }, 400);
}

// =====================================
// DRONE PERSEGUE O ROBÔ
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    movimentosDrone++;

    // A cada quatro movimentos, existe 30% de chance
    // de o drone bater em uma parede.
    if (
        modoAutomatico &&
        movimentosDrone % 4 === 0 &&
        Math.random() < CHANCE_DRONE_BATER
    ) {
        droneBateuNaParede();
        return;
    }

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    let proximo = caminho[0];

    // Na rodada de fuga, o drone não pode capturar o robô.
    if (
        modoAutomatico &&
        !droneVaiPegar &&
        proximo.linha === robo.linha &&
        proximo.coluna === robo.coluna
    ) {
        const alternativas = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1]
        ];

        const movimentos = alternativas
            .map(([dl, dc]) => ({
                linha: drone.linha + dl,
                coluna: drone.coluna + dc
            }))
            .filter(p =>
                movimentoValido(p.linha, p.coluna) &&
                !(p.linha === robo.linha && p.coluna === robo.coluna)
            );

        if (movimentos.length === 0) return;

        movimentos.sort((a, b) => {
            const distanciaA =
                Math.abs(a.linha - robo.linha) +
                Math.abs(a.coluna - robo.coluna);

            const distanciaB =
                Math.abs(b.linha - robo.linha) +
                Math.abs(b.coluna - robo.coluna);

            return distanciaA - distanciaB;
        });

        proximo = movimentos[0];
    }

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
        robo.linha !== destino.linha ||
        robo.coluna !== destino.coluna
    ) {
        return false;
    }

    if (jogoTerminou) return true;

    jogoTerminou = true;
    jogoAtivo = false;

    vitorias++;

    limparIntervalos();

    atualizarPainel();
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

    atualizarPainel();

    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo(true);
        }, TEMPO_REINICIO);
    }

    return true;
}

// =====================================
// COLISÃO COM O ROBÔ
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

    derrotas++;

    limparIntervalos();

    atualizarPainel();
    atualizarStatus("🚨 O drone capturou o robô!");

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
    movimentosDrone = 0;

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
    movimentosDrone = 0;

    rotaRobo = [];
    indiceRota = 0;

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
        const rotas = gerarRotasAleatorias();

        if (rotas.length === 0) {
            jogoAtivo = false;
            atualizarStatus("Não foi possível encontrar uma rota!");
            mostrarErro("Não foi possível encontrar um caminho até a base.");
            return;
        }

        // Sorteia um caminho entre os caminhos encontrados.
        const indiceEscolhido = Math.floor(
            Math.random() * rotas.length
        );

        rotaRobo = rotas[indiceEscolhido];
        indiceRota = 0;

        // 50% de chance de o drone conseguir capturar.
        droneVaiPegar = Math.random() < 0.5;

        movimentosDrone = 0;
        rodada++;

        atualizarPainel();

        atualizarStatus(
            `Rodada ${rodada}: novo caminho sorteado!`
        );

        if (droneVaiPegar) {
            elementoDrone.style.transition =
                "top 0.2s linear, left 0.2s linear";
        } else {
            elementoDrone.style.transition =
                "top 0.5s linear, left 0.5s linear";
        }

        intervaloRobo = setInterval(
            moverRoboAutomatico,
            VELOCIDADE_ROBO
        );

        intervaloDrone = setInterval(
            moverDrone,
            droneVaiPegar
                ? VELOCIDADE_DRONE_CACADOR
                : VELOCIDADE_DRONE_FUGA
        );

    } else {
        atualizarStatus("Simulação iniciada!");

        elementoDrone.style.transition =
            "top 0.35s linear, left 0.35s linear";

        intervaloDrone = setInterval(
            moverDrone,
            VELOCIDADE_DRONE_MANUAL
        );
    }
}

// =====================================
// MODO MANUAL
// =====================================

function iniciarManual() {
    limparIntervalos();
    esconderTelas();

    prepararMapaManual();

    iniciarSimulacao(false);
}

// =====================================
// PILOTO AUTOMÁTICO
// =====================================

function iniciarAutomatico() {
    limparIntervalos();
    esconderTelas();

    // Começa uma nova sequência de partidas.
    vitorias = 0;
    derrotas = 0;
    colisoes = 0;
    batidasDrone = 0;
    rodada = 0;

    prepararMapaAutomatico();
    atualizarPainel();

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
        vitorias = 0;
        derrotas = 0;
        colisoes = 0;
        batidasDrone = 0;
        rodada = 0;

        prepararMapaManual();

        atualizarPainel();
        atualizarStatus("Jogo reiniciado!");
    }
}
