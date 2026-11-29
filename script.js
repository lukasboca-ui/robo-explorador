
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
const VELOCIDADE_DRONE_CACADOR = 500;
const VELOCIDADE_DRONE_FUGA = 850;

const TEMPO_REINICIO = 2000;
const TEMPO_ANIMACAO_BATIDA = 400;

const CHANCE_ROBO_BATER = 0.20;
const CHANCE_ROBO_VENCER = 0.50;

const MOVIMENTOS_PARA_SORTEAR_BATIDA = 5;

const AUMENTO_VELOCIDADE_DRONE = 0.15;
const AUMENTO_MAXIMO_DRONE = 0.60;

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
let batidasNestaRodada = 0;
let rodada = 0;
let movimentosRobo = 0;

let jogoAtivo = false;
let jogoTerminou = false;
let modoAutomatico = false;
let roboVaiVencer = true;

let roboChegouDestino = false;

let intervaloRobo = null;
let intervaloDrone = null;
let temporizadorRobo = null;
let reinicioAutomatico = null;
let temporizadorBatida = null;
let temporizadorLiberarRobo = null;

let elementoRobo;
let elementoDrone;

let rotaRobo = [];
let indiceRota = 0;

let movimentoPendente = false;
let droneAnterior = null;

let caminhoRoboPercorrido = [];
let indiceCaminhoDrone = 0;

let rotaInicialDrone = [];
let indiceRotaInicialDrone = 0;

let roboInicial = { linha: 1, coluna: 1 };

// =====================================
// SEGREDO TECLA P
// =====================================

const TITULO_ORIGINAL = "Robô Explorador";
let segredoPAtivo = false;

function mostrarSegredoP() {
    if (!segredoPAtivo) return;

    if (!modoAutomatico || rodada === 0) {
        document.title = "⏳ Aguardando rodada automática";
        return;
    }

    document.title = roboVaiVencer
        ? "🟢 SEGREDO: ROBÔ VAI VENCER"
        : "🔴 SEGREDO: ROBÔ VAI PERDER";
}

function esconderSegredoP() {
    segredoPAtivo = false;
    document.title = TITULO_ORIGINAL;
}

window.addEventListener("keydown", function(evento) {
    if (evento.code !== "KeyP") return;

    evento.preventDefault();
    evento.stopPropagation();

    if (evento.repeat) return;

    segredoPAtivo = !segredoPAtivo;

    if (segredoPAtivo) {
        mostrarSegredoP();
    } else {
        esconderSegredoP();
    }
}, true);

window.addEventListener("blur", function() {
    esconderSegredoP();
});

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
// ATUALIZAR TEXTO
// =====================================

function atualizarTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }
}

function atualizarStatus(mensagem) {
    atualizarTexto("status-texto", mensagem);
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
// CRIAR LABIRINTO
// =====================================

function gerarLabirinto() {
    const n = TAMANHO_AUTO;

    const novoMapa = Array.from(
        { length: n },
        () => Array(n).fill(1)
    );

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

            novoMapa[linha + dl / 2][coluna + dc / 2] = 0;
            novoMapa[novaLinha][novaColuna] = 0;

            abrirCaminho(novaLinha, novaColuna);
        }
    }

    abrirCaminho(1, 1);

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

    novoMapa[1][1] = 2;
    novoMapa[n - 2][n - 2] = 3;

    return novoMapa;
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
// CALCULAR CAMINHO COM BFS
// =====================================

function encontrarCaminho(origem, objetivo) {
    const fila = [
        { linha: origem.linha, coluna: origem.coluna }
    ];

    const visitados = new Set();
    const anteriores = new Map();

    const chaveOrigem =
        `${origem.linha},${origem.coluna}`;

    const chaveObjetivo =
        `${objetivo.linha},${objetivo.coluna}`;

    if (
        origem.linha === objetivo.linha &&
        origem.coluna === objetivo.coluna
    ) {
        return [];
    }

    if (!movimentoValido(objetivo.linha, objetivo.coluna)) {
        return [];
    }

    visitados.add(chaveOrigem);

    const direcoes = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    let indice = 0;

    while (indice < fila.length) {
        const atual = fila[indice++];

        if (
            atual.linha === objetivo.linha &&
            atual.coluna === objetivo.coluna
        ) {
            break;
        }

        for (const [dl, dc] of embaralhar(direcoes)) {
            const novaLinha = atual.linha + dl;
            const novaColuna = atual.coluna + dc;

            if (!movimentoValido(novaLinha, novaColuna)) {
                continue;
            }

            const chave = `${novaLinha},${novaColuna}`;

            if (visitados.has(chave)) continue;

            visitados.add(chave);

            anteriores.set(
                chave,
                `${atual.linha},${atual.coluna}`
            );

            fila.push({
                linha: novaLinha,
                coluna: novaColuna
            });
        }
    }

    if (!visitados.has(chaveObjetivo)) return [];

    const caminho = [];

    let chaveAtual = chaveObjetivo;

    while (chaveAtual !== chaveOrigem) {
        const [linha, coluna] =
            chaveAtual.split(",").map(Number);

        caminho.unshift({ linha, coluna });

        chaveAtual = anteriores.get(chaveAtual);

        if (!chaveAtual) return [];
    }

    return caminho;
}

// =====================================
// GERAR ROTAS DIFERENTES PARA O ROBÔ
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
// ATUALIZAR POSIÇÕES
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

    const contadorBatidas =
        document.getElementById("contador-batidas");

    if (contadorBatidas && contadorBatidas.parentElement) {
        contadorBatidas.parentElement.firstChild.textContent =
            "🤖 Batidas do robô: ";
    }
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
// VELOCIDADE PROGRESSIVA DO DRONE
// =====================================

function atualizarVelocidadeDroneAutomatico() {
    if (!modoAutomatico || !jogoAtivo || jogoTerminou) {
        return;
    }

    const aumento = Math.min(
        batidasNestaRodada * AUMENTO_VELOCIDADE_DRONE,
        AUMENTO_MAXIMO_DRONE
    );

    const multiplicador = 1 + aumento;

    const velocidadeBase = roboVaiVencer
        ? VELOCIDADE_DRONE_FUGA
        : VELOCIDADE_DRONE_CACADOR;

    const novaVelocidade = velocidadeBase / multiplicador;

    const duracaoAnimacao = Math.max(
        100,
        novaVelocidade * 0.8
    );

    elementoDrone.style.transition =
        `top ${duracaoAnimacao}ms linear, left ${duracaoAnimacao}ms linear`;

    if (intervaloDrone !== null) {
        clearInterval(intervaloDrone);
    }

    intervaloDrone = setInterval(
        moverDrone,
        novaVelocidade
    );
}

// =====================================
// AGENDAR PRÓXIMO MOVIMENTO DO ROBÔ
// =====================================

function agendarProximoMovimentoRobo(tempo = VELOCIDADE_ROBO) {
    if (!jogoAtivo || jogoTerminou || !modoAutomatico) return;

    if (temporizadorRobo !== null) {
        clearTimeout(temporizadorRobo);
    }

    temporizadorRobo = setTimeout(() => {
        temporizadorRobo = null;
        moverRoboAutomatico();
    }, tempo);
}

// =====================================
// ANIMAÇÃO DA BATIDA
// =====================================

function roboBateuNaParede(novaLinha, novaColuna, aoConcluir) {
    batidasRobo++;
    batidasNestaRodada++;
    colisoes++;

    atualizarPainel();

    const aumentoAtual = Math.min(
        batidasNestaRodada * AUMENTO_VELOCIDADE_DRONE,
        AUMENTO_MAXIMO_DRONE
    );

    const porcentagem = Math.round(aumentoAtual * 100);

    atualizarStatus(
        `💥 O robô bateu! Drone ${porcentagem}% mais rápido!`
    );

    atualizarVelocidadeDroneAutomatico();

    movimentoPendente = true;

    elementoRobo.classList.remove("bateu-parede");
    void elementoRobo.offsetWidth;
    elementoRobo.classList.add("bateu-parede");

    temporizadorBatida = setTimeout(() => {
        temporizadorBatida = null;

        if (!jogoAtivo || jogoTerminou) {
            movimentoPendente = false;
            return;
        }

        elementoRobo.classList.remove("bateu-parede");

        const moveu = executarMovimentoRobo(
            novaLinha,
            novaColuna
        );

        if (moveu && typeof aoConcluir === "function") {
            temporizadorLiberarRobo = setTimeout(() => {
                temporizadorLiberarRobo = null;
                movimentoPendente = false;

                aoConcluir();

                agendarProximoMovimentoRobo();

            }, VELOCIDADE_ROBO);

        } else {
            movimentoPendente = false;
        }

    }, TEMPO_ANIMACAO_BATIDA);
}

// =====================================
// EXECUTAR MOVIMENTO DO ROBÔ
// =====================================

function executarMovimentoRobo(novaLinha, novaColuna) {
    if (!jogoAtivo || jogoTerminou) return false;

    if (!movimentoValido(novaLinha, novaColuna)) {
        return false;
    }

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    if (modoAutomatico && roboVaiVencer) {
        caminhoRoboPercorrido.push({
            linha: robo.linha,
            coluna: robo.coluna
        });
    }

    passos++;

    atualizarPosicoes();
    atualizarPainel();

    verificarColisao();

    if (jogoTerminou) return true;

    verificarVitoria();

    return true;
}

// =====================================
// MOVIMENTAR ROBÔ
// =====================================

function moverRobo(novaLinha, novaColuna, aoConcluir = null) {
    if (!jogoAtivo || jogoTerminou || movimentoPendente) {
        return false;
    }

    if (!movimentoValido(novaLinha, novaColuna)) {
        return false;
    }

    movimentosRobo++;

    if (
        modoAutomatico &&
        movimentosRobo % MOVIMENTOS_PARA_SORTEAR_BATIDA === 0 &&
        Math.random() < CHANCE_ROBO_BATER
    ) {
        roboBateuNaParede(
            novaLinha,
            novaColuna,
            aoConcluir
        );

        return "pendente";
    }

    return executarMovimentoRobo(novaLinha, novaColuna);
}

// =====================================
// ROBÔ AUTOMÁTICO
// =====================================

function moverRoboAutomatico() {
    if (!jogoAtivo || jogoTerminou || movimentoPendente) return;

    if (roboChegouDestino) return;

    if (indiceRota >= rotaRobo.length) {
        verificarVitoria();
        return;
    }

    const proximo = rotaRobo[indiceRota];
    const indiceAtual = indiceRota;

    if (!movimentoValido(proximo.linha, proximo.coluna)) {
        rotaRobo = encontrarCaminho(robo, destino);
        indiceRota = 0;

        agendarProximoMovimentoRobo();
        return;
    }

    const aoConcluir = () => {
        if (indiceRota === indiceAtual) {
            indiceRota++;
        }
    };

    const resultado = moverRobo(
        proximo.linha,
        proximo.coluna,
        aoConcluir
    );

    if (resultado === true) {
        indiceRota++;

        if (!jogoTerminou && !roboChegouDestino) {
            agendarProximoMovimentoRobo();
        }
    }
}

// =====================================
// NASCER DRONE LONGE DO ROBÔ
// =====================================

function encontrarPosicaoDrone() {
    const posicoes = [];

    for (let linha = 1; linha < tamanho - 1; linha++) {
        for (let coluna = 1; coluna < tamanho - 1; coluna++) {
            if (mapa[linha][coluna] !== 0) continue;

            if (
                linha === robo.linha &&
                coluna === robo.coluna
            ) {
                continue;
            }

            const caminho = encontrarCaminho(
                robo,
                { linha, coluna }
            );

            if (caminho.length > 0) {
                posicoes.push({
                    linha,
                    coluna,
                    distancia: caminho.length
                });
            }
        }
    }

    if (posicoes.length === 0) {
        return { linha: 1, coluna: 1 };
    }

    posicoes.sort((a, b) => b.distancia - a.distancia);

    const maiorDistancia = posicoes[0].distancia;

    const maisDistantes = posicoes.filter(
        p => p.distancia === maiorDistancia
    );

    const escolhido = maisDistantes[
        Math.floor(Math.random() * maisDistantes.length)
    ];

    return {
        linha: escolhido.linha,
        coluna: escolhido.coluna
    };
}

// =====================================
// DRONE SEGUE O CAMINHO DO ROBÔ
// =====================================

function moverDroneAtrasDoRobo() {
    if (!jogoAtivo || jogoTerminou) return;

    if (caminhoRoboPercorrido.length === 0) return;

    if (indiceRotaInicialDrone < rotaInicialDrone.length) {
        const proximo =
            rotaInicialDrone[indiceRotaInicialDrone];

        droneAnterior = {
            linha: drone.linha,
            coluna: drone.coluna
        };

        drone.linha = proximo.linha;
        drone.coluna = proximo.coluna;

        indiceRotaInicialDrone++;

        atualizarPosicoes();
        verificarColisao();

        if (jogoTerminou) return;

        if (
            drone.linha === roboInicial.linha &&
            drone.coluna === roboInicial.coluna
        ) {
            indiceCaminhoDrone = 1;
        }

        return;
    }

    if (indiceCaminhoDrone >= caminhoRoboPercorrido.length) {
        return;
    }

    const proximo =
        caminhoRoboPercorrido[indiceCaminhoDrone];

    if (!movimentoValido(proximo.linha, proximo.coluna)) {
        return;
    }

    droneAnterior = {
        linha: drone.linha,
        coluna: drone.coluna
    };

    drone.linha = proximo.linha;
    drone.coluna = proximo.coluna;

    indiceCaminhoDrone++;

    atualizarPosicoes();

    verificarColisao();
}

// =====================================
// DRONE PERSEGUE O ROBÔ DE FRENTE
// =====================================

function moverDronePerseguindo() {
    const rotaAteRobo = encontrarCaminho(drone, robo);

    if (rotaAteRobo.length === 0) {
        const alternativas = embaralhar([
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1]
        ]);

        for (const [dl, dc] of alternativas) {
            const linha = drone.linha + dl;
            const coluna = drone.coluna + dc;

            if (!movimentoValido(linha, coluna)) continue;

            const caminhoAlternativo = encontrarCaminho(
                { linha, coluna },
                robo
            );

            if (
                caminhoAlternativo.length > 0 ||
                (linha === robo.linha && coluna === robo.coluna)
            ) {
                droneAnterior = {
                    linha: drone.linha,
                    coluna: drone.coluna
                };

                drone.linha = linha;
                drone.coluna = coluna;

                atualizarPosicoes();
                verificarColisao();
                return;
            }
        }

        return;
    }

    const proximo = rotaAteRobo[0];

    if (!movimentoValido(proximo.linha, proximo.coluna)) {
        return;
    }

    droneAnterior = {
        linha: drone.linha,
        coluna: drone.coluna
    };

    drone.linha = proximo.linha;
    drone.coluna = proximo.coluna;

    atualizarPosicoes();
    verificarColisao();
}

// =====================================
// MOVIMENTO DO DRONE
// =====================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    moverDronePerseguindo();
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

    if (jogoTerminou || roboChegouDestino) return true;

    // Se o robô chegou à saída na rodada de vitória,
    // o drone continua perseguindo enquanto ele está parado.
    if (modoAutomatico && roboVaiVencer) {
        roboChegouDestino = true;

        if (temporizadorRobo !== null) {
            clearTimeout(temporizadorRobo);
            temporizadorRobo = null;
        }

        if (temporizadorLiberarRobo !== null) {
            clearTimeout(temporizadorLiberarRobo);
            temporizadorLiberarRobo = null;
        }

        movimentoPendente = false;

        atualizarStatus(
            "🚁 O drone está tentando alcançar o robô!"
        );

        return true;
    }

    // Vitória normal quando o robô chega primeiro.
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
    roboInicial = { ...robo };

    drone = { linha: 4, coluna: 6 };
    destino = { linha: 9, coluna: 9 };

    passos = 0;
    movimentosRobo = 0;

    batidasNestaRodada = 0;
    roboChegouDestino = false;

    movimentoPendente = false;
    droneAnterior = null;

    caminhoRoboPercorrido = [];
    indiceCaminhoDrone = 0;

    rotaInicialDrone = [];
    indiceRotaInicialDrone = 0;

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

    mapa = gerarLabirinto();

    robo = { linha: 1, coluna: 1 };
    roboInicial = { ...robo };

    destino = {
        linha: TAMANHO_AUTO - 2,
        coluna: TAMANHO_AUTO - 2
    };

    drone = encontrarPosicaoDrone();

    passos = 0;
    movimentosRobo = 0;

    colisoes = 0;
    batidasNestaRodada = 0;
    roboChegouDestino = false;

    movimentoPendente = false;
    droneAnterior = null;

    caminhoRoboPercorrido = [];
    indiceCaminhoDrone = 0;

    rotaInicialDrone = [];
    indiceRotaInicialDrone = 0;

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
    roboChegouDestino = false;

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

        roboVaiVencer = Math.random() < CHANCE_ROBO_VENCER;

        movimentosRobo = 0;
        batidasNestaRodada = 0;
        rodada++;

        mostrarSegredoP();

        roboInicial = { ...robo };

        caminhoRoboPercorrido = [{
            linha: robo.linha,
            coluna: robo.coluna
        }];

        indiceCaminhoDrone = 0;

        if (roboVaiVencer) {
            rotaInicialDrone = encontrarCaminho(
                drone,
                roboInicial
            );
        } else {
            rotaInicialDrone = [];
        }

        indiceRotaInicialDrone = 0;

        if (
            drone.linha === roboInicial.linha &&
            drone.coluna === roboInicial.coluna
        ) {
            indiceCaminhoDrone = 1;
        }

        atualizarPainel();

        atualizarStatus(`Rodada ${rodada}: labirinto sorteado!`);

        elementoRobo.style.transition =
            "top 0.45s linear, left 0.45s linear";

        elementoDrone.style.transition =
            "top 0.76s linear, left 0.76s linear";

        agendarProximoMovimentoRobo(100);

        atualizarVelocidadeDroneAutomatico();

    } else {
        atualizarStatus("Simulação iniciada!");

        elementoRobo.style.transition =
            "top 0.3s linear, left 0.3s linear";

        elementoDrone.style.transition =
            "top 0.4s linear, left 0.4s linear";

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
    batidasNestaRodada = 0;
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

    if (temporizadorRobo !== null) {
        clearTimeout(temporizadorRobo);
        temporizadorRobo = null;
    }

    if (intervaloDrone !== null) {
        clearInterval(intervaloDrone);
        intervaloDrone = null;
    }

    if (reinicioAutomatico !== null) {
        clearTimeout(reinicioAutomatico);
        reinicioAutomatico = null;
    }

    if (temporizadorBatida !== null) {
        clearTimeout(temporizadorBatida);
        temporizadorBatida = null;
    }

    if (temporizadorLiberarRobo !== null) {
        clearTimeout(temporizadorLiberarRobo);
        temporizadorLiberarRobo = null;
    }

    movimentoPendente = false;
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
    roboChegouDestino = false;

    esconderTelas();

    if (continuarAutomatico) {
        prepararMapaAutomatico();
        iniciarSimulacao(true);

    } else {
        vitorias = 0;
        derrotas = 0;
        colisoes = 0;
        batidasRobo = 0;
        batidasNestaRodada = 0;
        rodada = 0;

        prepararMapaManual();

        atualizarPainel();
        atualizarStatus("Jogo reiniciado!");
    }
}
