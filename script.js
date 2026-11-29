
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// CONFIGURAÇÕES
// =====================================

const TAMANHO = 12;
const TAMANHO_CELULA = 42;

const VELOCIDADE_ROBO = 550;
const VELOCIDADE_DRONE_VITORIA = 1000;
const VELOCIDADE_DRONE_DERROTA = 450;

const TEMPO_REINICIO = 2000;

// Mapa maior: 12 x 12

const MAPA_INICIAL = [
    [2,0,0,0,0,0,0,0,0,0,0,0],
    [0,1,1,0,0,0,1,1,0,0,0,0],
    [0,0,0,0,1,0,0,0,0,1,1,0],
    [0,1,1,0,1,0,1,1,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,1,0,0],
    [0,1,0,1,1,0,1,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,1,1,0,0],
    [0,1,1,0,1,0,0,0,0,0,0,0],
    [0,0,0,0,1,0,1,1,0,1,0,0],
    [0,1,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,1,1,0,1,0,0,0,1,0],
    [0,0,0,0,0,0,0,0,0,0,0,3]
];

let mapa = [];

let robo = { linha: 0, coluna: 0 };
let drone = { linha: 5, coluna: 5 };
let destino = { linha: 11, coluna: 11 };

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
let caminhoAtual = 0;

let rotaRobo = [];
let indiceRota = 0;

// =====================================
// CAMINHOS DO PILOTO AUTOMÁTICO
// =====================================

// 1 = vitória
// 2 = derrota
// 3 = vitória
// 4 = derrota

const CAMINHOS = [
    {
        nome: "Caminho 1 - Vitória",
        resultado: "vitoria",
        pontos: [
            { linha: 0, coluna: 11 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "Caminho 2 - Derrota",
        resultado: "derrota",
        pontos: [
            { linha: 6, coluna: 0 },
            { linha: 6, coluna: 11 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "Caminho 3 - Vitória",
        resultado: "vitoria",
        pontos: [
            { linha: 11, coluna: 0 },
            { linha: 11, coluna: 11 }
        ]
    },
    {
        nome: "Caminho 4 - Derrota",
        resultado: "derrota",
        pontos: [
            { linha: 0, coluna: 6 },
            { linha: 11, coluna: 6 },
            { linha: 11, coluna: 11 }
        ]
    }
];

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
    cenario.style.gridTemplateColumns = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;
    cenario.style.gridTemplateRows = `repeat(${TAMANHO}, ${TAMANHO_CELULA}px)`;
    cenario.style.width = `${TAMANHO * TAMANHO_CELULA + 8}px`;
    cenario.style.height = `${TAMANHO * TAMANHO_CELULA + 8}px`;

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.className = "celula";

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

    cenario.appendChild(elementoRobo);
    cenario.appendChild(elementoDrone);

    atualizarPosicoes();
}

// =====================================
// POSIÇÕES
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

    if (modoAutomatico && CAMINHOS[caminhoAtual]) {
        document.getElementById("caminho-texto").textContent =
            CAMINHOS[caminhoAtual].nome;
    } else {
        document.getElementById("caminho-texto").textContent = "Manual";
    }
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
        const [linha, coluna, caminho] = fila.shift();
        const chave = `${linha},${coluna}`;

        if (visitados.has(chave)) continue;

        visitados.add(chave);

        if (linha === objetivo.linha && coluna === objetivo.coluna) {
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
                    [...caminho, {
                        linha: novaLinha,
                        coluna: novaColuna
                    }]
                ]);
            }
        }
    }

    return [];
}

// =====================================
// MONTAR ROTA COM PONTOS
// =====================================

function montarRota(pontos) {
    let rotaCompleta = [];

    let posicaoAtual = {
        linha: robo.linha,
        coluna: robo.coluna
    };

    for (const ponto of pontos) {
        const trecho = encontrarCaminho(posicaoAtual, ponto);

        if (trecho.length === 0 && (
            posicaoAtual.linha !== ponto.linha ||
            posicaoAtual.coluna !== ponto.coluna
        )) {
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
// ROBÔ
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
// DRONE
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminhoEscolhido = CAMINHOS[caminhoAtual];

    // Nos caminhos de vitória, o drone fica patrulhando
    // longe do robô para permitir que ele complete a missão.

    if (
        modoAutomatico &&
        caminhoEscolhido &&
        caminhoEscolhido.resultado === "vitoria"
    ) {
        return;
    }

    // Nos caminhos de derrota, o drone persegue o robô.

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
        mostrarErro("Não encontrei o elemento mensagem-vitoria no HTML!");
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
    if (robo.linha === destino.linha && robo.coluna === destino.coluna) {
        verificarVitoria();
        return;
    }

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
// SIMULAÇÃO
// =====================================

function iniciarSimulacao(automatico = false) {
    if (jogoTerminou) return;

    limparIntervalos();

    jogoAtivo = true;
    modoAutomatico = automatico;

    if (automatico) {
        caminhoAtual = sequenciaCaminhos % CAMINHOS.length;

        sequenciaCaminhos++;

        const caminhoEscolhido = CAMINHOS[caminhoAtual];

        rotaRobo = montarRota(caminhoEscolhido.pontos);
        indiceRota = 0;

        if (rotaRobo.length === 0) {
            atualizarStatus("Não foi possível montar esse caminho!");
            jogoAtivo = false;
            return;
        }

        atualizarStatus(caminhoEscolhido.nome);

        intervaloRobo = setInterval(
            moverRoboAutomatico,
            VELOCIDADE_ROBO
        );

        const velocidadeDrone =
            caminhoEscolhido.resultado === "derrota"
                ? VELOCIDADE_DRONE_DERROTA
                : VELOCIDADE_DRONE_VITORIA;

        intervaloDrone = setInterval(
            moverDrone,
            velocidadeDrone
        );

    } else {
        caminhoAtual = -1;

        atualizarStatus("Simulação iniciada!");

        intervaloDrone = setInterval(
            moverDrone,
            VELOCIDADE_DRONE_VITORIA
        );
    }

    atualizarPainel();
}

function iniciarManual() {
    iniciarSimulacao(false);
}

function iniciarAutomatico() {
    reiniciarJogo(false);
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
// REINICIAR
// =====================================

function reiniciarJogo(continuarAutomatico = false) {
    limparIntervalos();

    jogoAtivo = false;
    jogoTerminou = false;
    modoAutomatico = false;

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 5, coluna: 5 };
    destino = { linha: 11, coluna: 11 };

    passos = 0;
    colisoes = 0;

    mapa = MAPA_INICIAL.map(linha => [...linha]);

    document.getElementById("tela-game-over").style.display = "none";

    const mensagem = document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.classList.add("oculto");
        mensagem.style.removeProperty("display");
    }

    criarTabuleiro();
    criarPersonagens();

    atualizarPainel();
    atualizarStatus("Jogo reiniciado!");

    if (continuarAutomatico) {
        iniciarSimulacao(true);
    }
}
