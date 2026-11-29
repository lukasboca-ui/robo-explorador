
document.addEventListener("DOMContentLoaded", iniciarJogo);

// CONFIGURAÇÕES

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

const VELOCIDADE_ROBO = 650;
const VELOCIDADE_DRONE = 900;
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

// INICIAR JOGO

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
        console.error(erro);
        alert("Erro ao iniciar o jogo: " + erro.message);
    }
}

// TABULEIRO

function criarTabuleiro() {
    const cenario = document.getElementById("cenario");
    cenario.innerHTML = "";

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

// PERSONAGENS

function criarPersonagens() {
    const cenario = document.getElementById("cenario");

    elementoRobo = document.createElement("div");
    elementoRobo.id = "robo";
    elementoRobo.textContent = "🤖";

    elementoDrone = document.createElement("div");
    elementoDrone.className = "drone";
    elementoDrone.textContent = "🚁";

    elementoRobo.style.transition = "top 0.6s linear, left 0.6s linear";
    elementoDrone.style.transition = "top 0.9s linear, left 0.9s linear";

    cenario.appendChild(elementoRobo);
    cenario.appendChild(elementoDrone);

    atualizarPosicoes();
}

// POSIÇÕES

function atualizarPosicoes() {
    elementoRobo.style.top = `${robo.linha * TAMANHO_CELULA}px`;
    elementoRobo.style.left = `${robo.coluna * TAMANHO_CELULA}px`;

    elementoDrone.style.top = `${drone.linha * TAMANHO_CELULA}px`;
    elementoDrone.style.left = `${drone.coluna * TAMANHO_CELULA}px`;
}

// PAINEL

function atualizarPainel() {
    document.getElementById("contador-passos").textContent = passos;
    document.getElementById("contador-colisoes").textContent = colisoes;
    document.getElementById("modo-texto").textContent =
        modoAutomatico ? "Piloto Automático" : "Manual";
}

function atualizarStatus(mensagem) {
    document.getElementById("status-texto").textContent = mensagem;
}

// MOVIMENTO VÁLIDO

function movimentoValido(linha, coluna) {
    if (linha < 0 || linha >= TAMANHO) return false;
    if (coluna < 0 || coluna >= TAMANHO) return false;

    return mapa[linha][coluna] !== 1;
}

// CAMINHO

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

// TECLADO

function controlarTeclado(evento) {
    const teclas = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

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

// ROBÔ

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

    const caminho = encontrarCaminho(robo, destino);

    if (caminho.length === 0) {
        atualizarStatus("Não foi possível encontrar o caminho!");
        pausarJogo();
        return;
    }

    moverRobo(caminho[0].linha, caminho[0].coluna);
}

// DRONE

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    if (verificarVitoria()) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    drone.linha = caminho[0].linha;
    drone.coluna = caminho[0].coluna;

    atualizarPosicoes();
    verificarColisao();
}

// TELA DE VITÓRIA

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

    let mensagem = document.getElementById("mensagem-vitoria");

    if (!mensagem) {
        mensagem = document.createElement("div");
        mensagem.id = "mensagem-vitoria";
        mensagem.innerHTML = `
            <h2>🎉 MISSÃO CONCLUÍDA!</h2>
            <p>O robô chegou à base de recarga!</p>
            <button id="btn-jogar-novamente">Jogar novamente</button>
        `;
        document.body.appendChild(mensagem);

        mensagem.querySelector("button").addEventListener("click", reiniciarJogo);
    } else {
        document.body.appendChild(mensagem);
    }

    mensagem.classList.remove("oculto");

    Object.assign(mensagem.style, {
        position: "fixed",
        inset: "0",
        zIndex: "1000000",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "rgba(0, 0, 0, 0.95)",
        color: "white",
        textAlign: "center",
        padding: "20px",
        borderRadius: "0"
    });

    mensagem.querySelector("h2").style.cssText =
        "color:#4ade80;font-size:38px;margin-bottom:15px;";

    mensagem.querySelector("p").style.cssText =
        "font-size:20px;margin-bottom:25px;";

    mensagem.querySelector("button").style.cssText =
        "background:#16a34a;padding:15px 25px;font-size:17px;border:0;border-radius:8px;color:white;font-weight:bold;cursor:pointer;";

    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo(true);
        }, TEMPO_REINICIO);
    }

    return true;
}

// COLISÃO

function verificarColisao() {
    if (robo.linha === destino.linha && robo.coluna === destino.coluna) {
        verificarVitoria();
        return;
    }

    if (robo.linha === drone.linha && robo.coluna === drone.coluna) {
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

// SIMULAÇÃO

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

// PAUSAR

function pausarJogo() {
    jogoAtivo = false;
    limparIntervalos();
    atualizarStatus("Simulação pausada.");
}

// TEMPORIZADORES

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

// REINICIAR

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

    if (mensagem) {
        mensagem.classList.add("oculto");
        mensagem.style.display = "none";
    }

    criarTabuleiro();
    criarPersonagens();

    atualizarPainel();
    atualizarStatus("Jogo reiniciado!");

    if (continuarAutomatico) {
        iniciarSimulacao(true);
    }
}
