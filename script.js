
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// CONFIGURAÇÕES
// =====================================

const TAMANHO_MANUAL = 10;
const CELULA_MANUAL = 50;

const TAMANHO_AUTO = 17;
const CELULA_AUTO = 30;

const VELOCIDADE_ROBO = 550;
const VELOCIDADE_DRONE_MANUAL = 600;
const VELOCIDADE_DRONE_CACADOR = 150;
const VELOCIDADE_DRONE_FUGA = 800;

const TEMPO_REINICIO = 2000;
const CHANCE_ROBO_BATER = 0.30;
const CHANCE_ROBO_VENCER = 0.50;

// =====================================
// MAPA MANUAL ORIGINAL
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
let batidasRobo = 0;
let rodada = 0;
let movimentosRobo = 0;

let jogoAtivo = false;
let jogoTerminou = false;
let modoAutomatico = false;

let roboVaiVencer = true;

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

        document.getElementById("btn-iniciar")
            .addEventListener("click", iniciarManual);

        document.getElementById("btn-pausar")
            .addEventListener("click", pausarJogo);

        document.getElementById("btn-reiniciar")
            .addEventListener("click", () => reiniciarJogo());

        document.getElementById("btn-auto")
            .addEventListener("click", iniciarAutomatico);

        const botaoVitoria =
            document.getElementById("btn-jogar-novamente");

        if (botaoVitoria) {
            botaoVitoria.addEventListener(
                "click",
                () => reiniciarJogo()
            );
        }

        const botaoDerrota =
            document.getElementById("btn-tentar-novamente");

        if (botaoDerrota) {
            botaoDerrota.addEventListener(
                "click",
                () => reiniciarJogo()
            );
        }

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
// FUNÇÃO PARA ATUALIZAR ELEMENTOS
// =====================================

function atualizarTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }
}

// =====================================
// CRIAR LABIRINTO AUTOMÁTICO
// =====================================

function gerarLabirinto() {
    const n = TAMANHO_AUTO;

    // Começa com todas as células como paredes.
    const novoMapa = Array.from(
        { length: n },
        () => Array(n).fill(1)
    );

    const inicio = { linha: 1, coluna: 1 };

    novoMapa[1][1] = 0;

    const visitados = new Set(["1,1"]);

    function abrirCaminho(linha, coluna) {
        const direcoes = embaralhar([
            [-2, 0],
            [2, 0],
            [0, -2],
            [0, 2]
        ]);

        for (const [dl, dc] of direcoes) {
            const novaLinha = linha + dl;
            const novaColuna = coluna + dc;

            if (
                novaLinha <= 0 ||
                novaLinha >= n - 1 ||
                novaColuna <= 0 ||
                novaColuna >= n - 1
            ) {
                continue;
            }

            const chave = `${novaLinha},${novaColuna}`;

            if (visitados.has(chave)) continue;

            visitados.add(chave);

            // Abre a passagem entre as duas posições.
            novoMapa[linha + dl / 2][coluna + dc / 2] = 0;
            novoMapa[novaLinha][novaColuna] = 0;

            abrirCaminho(novaLinha, novaColuna);
        }
    }

    abrirCaminho(inicio.linha, inicio.coluna);

    // Abre algumas paredes para criar caminhos alternativos.
    for (let linha = 1; linha < n - 1; linha++) {
        for (let coluna = 1; coluna < n - 1; coluna++) {
            if (novoMapa[linha][coluna] !== 1) continue;

            const horizontal =
                novoMapa[linha][coluna - 1] === 0 &&
                novoMapa[linha][coluna + 1] === 0;

            const vertical =
                novoMapa[linha - 1][coluna] === 0 &&
                novoMapa[linha + 1][coluna] === 0;

            if (
                (horizontal || vertical) &&
                Math.random() < 0.15
            ) {
                novoMapa[linha][coluna] = 0;
            }
        }
    }

    // Marca partida e destino.
    novoMapa[1][1] = 2;
    novoMapa[n - 2][n - 2] = 3;

    return novoMapa;
}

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
    elementoRobo.style.fontSize = `${tamanhoCelula * 0.65}px`;

    elementoDrone.style.width = `${tamanhoCelula}px`;
    elementoDrone.style.height = `${tamanhoCelula}px`;
    elementoDrone.style.fontSize = `${tamanhoCelula * 0.65}px`;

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
// PAINEL E PLACAR
// =====================================

function atualizarPainel() {
    atualizarTexto("contador-passos", passos);
    atualizarTexto("contador-colisoes", colisoes);

    atualizarTexto(
        "modo-texto",
        modoAutomatico ? "Piloto Automático" : "Manual"
    );

    atualizarTexto("contador-vitorias", vitorias);
    atualizarTexto("contador-derrotas", derrotas);
    atualizarTexto("contador-batidas", batidasRobo);
    atualizarTexto("contador-rodada", rodada);

    // Corrige o texto antigo que dizia batidas do drone.
    const contadorBatidas =
        document.getElementById("contador-batidas");

    if (contadorBatidas && contadorBatidas.parentElement) {
        contadorBatidas.parentElement.firstChild.textContent =
            "🤖 Batidas do robô: ";
    }
}

function atualizarStatus(mensagem) {
    atualizarTexto("status-texto", mensagem);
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

            const novaChave =
                `${novaLinha},${novaColuna}`;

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

    for (let tentativa = 0; tentativa < 100; tentativa++) {
        const caminho = encontrarCaminho(robo, destino);

        if (caminho.length === 0) continue;

        const assinatura = caminho
            .map(p => `${p.linha},${p.coluna}`)
            .join("|");

        if (!rotasConhecidas.has(assinatura)) {
            rotasConhecidas.add(assinatura);
            rotas.push(caminho);
        }

        if (rotas.length >= 20) break;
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
// ROBÔ BATE NA PAREDE
// =====================================

function roboBateuNaParede() {
    batidasRobo++;
    colisoes++;

    atualizarPainel();
    atualizarStatus("💥 O robô bateu em uma parede!");

    elementoRobo.classList.remove("bateu-parede");

    void elementoRobo.offsetWidth;

    elementoRobo.classList.add("bateu-parede");

    setTimeout(() => {
        if (elementoRobo) {
            elementoRobo.classList.remove("bateu-parede");
        }
    }, 400);
}

// =====================================
// MOVIMENTAR ROBÔ
// =====================================

function moverRobo(novaLinha, novaColuna) {
    if (!jogoAtivo || jogoTerminou) return;

    // Conta o movimento tentado.
    movimentosRobo++;

    // A cada quatro movimentos, sorteia 30% de chance
    // de o robô bater em uma parede.
    if (
        modoAutomatico &&
        movimentosRobo % 4 === 0 &&
        Math.random() < CHANCE_ROBO_BATER
    ) {
        roboBateuNaParede();

        verificarColisao();

        return;
    }

    // O robô não atravessa paredes.
    if (!movimentoValido(novaLinha, novaColuna)) {
        if (modoAutomatico) {
            roboBateuNaParede();
        }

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
// POSIÇÃO DO DRONE NO LABIRINTO
// =====================================

function encontrarPosicaoDrone() {
    const posicoes = [];

    for (let linha = 1; linha < tamanho - 1; linha++) {
        for (let coluna = 1; coluna < tamanho - 1; coluna++) {
            if (mapa[linha][coluna] !== 0) continue;

            const distancia =
                Math.abs(linha - robo.linha) +
                Math.abs(coluna - robo.coluna);

            if (distancia >= 2 && distancia <= 5) {
                posicoes.push({ linha, coluna });
            }
        }
    }

    if (posicoes.length === 0) {
        return { linha: 1, coluna: 2 };
    }

    return posicoes[
        Math.floor(Math.random() * posicoes.length)
    ];
}

// =====================================
// DRONE PERSEGUE O ROBÔ
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    let proximo = caminho[0];

    // Nas rodadas de vitória, o drone não captura o robô.
    if (modoAutomatico && roboVaiVencer) {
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

            return distanciaB - distanciaA;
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

    const mensagem =
        document.getElementById("mensagem-vitoria");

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
// VERIFICAR COLISÃO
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

    const tela = document.getElementById("tela-game-over");

    if (tela) {
        tela.style.display = "flex";
    }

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
    movimentosRobo = 0;

    rotaRobo = [];
    indiceRota = 0;

    criarTabuleiro();
    criarPersonagens();

    atualizarPainel();
}

// =====================================
// PREPARAR LABIRINTO AUTOMÁTICO
// =====================================

function prepararMapaAutomatico() {
    tamanho = TAMANHO_AUTO;
    tamanhoCelula = CELULA_AUTO;

    mapa = gerarLabirinto();

    robo = { linha: 1, coluna: 1 };
    destino = {
        linha: TAMANHO_AUTO - 2,
        coluna: TAMANHO_AUTO - 2
    };

    drone = encontrarPosicaoDrone();

    passos = 0;
    movimentosRobo = 0;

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
            return;
        }

        const indiceEscolhido = Math.floor(
            Math.random() * rotas.length
        );

        rotaRobo = rotas[indiceEscolhido];
        indiceRota = 0;

        // 50% de chance de vitória e 50% de derrota.
        roboVaiVencer = Math.random() < CHANCE_ROBO_VENCER;

        movimentosRobo = 0;
        rodada++;

        atualizarPainel();

        atualizarStatus(
            `Rodada ${rodada}: labirinto sorteado!`
        );

        if (roboVaiVencer) {
            elementoDrone.style.transition =
                "top 0.8s linear, left 0.8s linear";
        } else {
            elementoDrone.style.transition =
                "top 0.15s linear, left 0.15s linear";
        }

        intervaloRobo = setInterval(
            moverRoboAutomatico,
            VELOCIDADE_ROBO
        );

        intervaloDrone = setInterval(
            moverDrone,
            roboVaiVencer
                ? VELOCIDADE_DRONE_FUGA
                : VELOCIDADE_DRONE_CACADOR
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

    vitorias = 0;
    derrotas = 0;
    colisoes = 0;
    batidasRobo = 0;
    rodada = 0;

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
    const telaDerrota =
        document.getElementById("tela-game-over");

    if (telaDerrota) {
        telaDerrota.style.display = "none";
    }

    const mensagem =
        document.getElementById("mensagem-vitoria");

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
        batidasRobo = 0;
        rodada = 0;

        prepararMapaManual();

        atualizarPainel();
        atualizarStatus("Jogo reiniciado!");
    }
}
