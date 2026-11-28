
document.addEventListener("DOMContentLoaded", iniciarJogo);

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

let mapa = [];

let robo = { linha: 0, coluna: 0 };
let drone = { linha: 4, coluna: 6 };
let destino = { linha: 9, coluna: 9 };

let roboElemento = null;
let droneElemento = null;

let intervaloRobo = null;
let intervaloDrone = null;
let temporizadorReinicio = null;

let jogoAtivo = false;
let modoAutomatico = false;
let passos = 0;
let colisoes = 0;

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

function iniciarJogo() {
    criarMapa();
    prepararCenario();
    desenharMapa();
    criarRobo();
    criarDrone();
    prepararTelaDerrota();
    configurarBotoes();
    atualizarStatus();
    document.addEventListener("keydown", controlarTeclado);
}

function prepararCenario() {
    const cenario = document.getElementById("cenario");
    if (!cenario) return;

    cenario.innerHTML = "";
    cenario.style.position = "relative";
    cenario.style.width = "500px";
    cenario.style.height = "500px";
    cenario.style.boxSizing = "content-box";
    cenario.style.overflow = "hidden";
}

function desenharMapa() {
    const cenario = document.getElementById("cenario");

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");
            celula.classList.add("celula");

            celula.style.position = "absolute";
            celula.style.width = "50px";
            celula.style.height = "50px";
            celula.style.left = (coluna * 50) + "px";
            celula.style.top = (linha * 50) + "px";
            celula.style.boxSizing = "border-box";

            if (mapa[linha][coluna] === 1) {
                celula.classList.add("obstaculo");
            } else if (mapa[linha][coluna] === 2) {
                celula.classList.add("partida");
            } else if (mapa[linha][coluna] === 3) {
                celula.classList.add("destino");
            }

            cenario.appendChild(celula);
        }
    }
}

function criarRobo() {
    const cenario = document.getElementById("cenario");

    roboElemento = document.createElement("div");
    roboElemento.id = "robo";
    roboElemento.textContent = "🤖";

    roboElemento.style.position = "absolute";
    roboElemento.style.width = "50px";
    roboElemento.style.height = "50px";
    roboElemento.style.display = "flex";
    roboElemento.style.alignItems = "center";
    roboElemento.style.justifyContent = "center";
    roboElemento.style.fontSize = "32px";
    roboElemento.style.zIndex = "20";
    roboElemento.style.transition = "left 0.15s linear, top 0.15s linear";

    cenario.appendChild(roboElemento);
    atualizarPosicaoRobo();
}

function criarDrone() {
    const cenario = document.getElementById("cenario");

    droneElemento = document.createElement("div");
    droneElemento.classList.add("drone");
    droneElemento.textContent = "🚁";

    droneElemento.style.position = "absolute";
    droneElemento.style.width = "50px";
    droneElemento.style.height = "50px";
    droneElemento.style.display = "flex";
    droneElemento.style.alignItems = "center";
    droneElemento.style.justifyContent = "center";
    droneElemento.style.fontSize = "30px";
    droneElemento.style.zIndex = "21";

    droneElemento.style.transition =
        "left 0.15s linear, top 0.15s linear";

    cenario.appendChild(droneElemento);
    atualizarPosicaoDrone();
}

function atualizarPosicaoRobo() {
    if (!roboElemento) return;

    roboElemento.style.left = (robo.coluna * 50) + "px";
    roboElemento.style.top = (robo.linha * 50) + "px";
}

function atualizarPosicaoDrone() {
    if (!droneElemento) return;

    droneElemento.style.left = (drone.coluna * 50) + "px";
    droneElemento.style.top = (drone.linha * 50) + "px";
}

function posicaoValida(linha, coluna) {
    return (
        linha >= 0 &&
        linha < TAMANHO &&
        coluna >= 0 &&
        coluna < TAMANHO &&
        mapa[linha][coluna] !== 1
    );
}

function encontrarCaminho(inicio, objetivo) {
    const fila = [{
        linha: inicio.linha,
        coluna: inicio.coluna,
        caminho: []
    }];

    const visitados = new Set();

    const direcoes = [
        { linha: -1, coluna: 0 },
        { linha: 1, coluna: 0 },
        { linha: 0, coluna: -1 },
        { linha: 0, coluna: 1 }
    ];

    while (fila.length > 0) {
        const atual = fila.shift();
        const chave = atual.linha + "," + atual.coluna;

        if (visitados.has(chave)) continue;
        visitados.add(chave);

        if (
            atual.linha === objetivo.linha &&
            atual.coluna === objetivo.coluna
        ) {
            return atual.caminho;
        }

        for (const direcao of direcoes) {
            const novaLinha = atual.linha + direcao.linha;
            const novaColuna = atual.coluna + direcao.coluna;
            const novaChave = novaLinha + "," + novaColuna;

            if (
                posicaoValida(novaLinha, novaColuna) &&
                !visitados.has(novaChave)
            ) {
                fila.push({
                    linha: novaLinha,
                    coluna: novaColuna,
                    caminho: [
                        ...atual.caminho,
                        { linha: novaLinha, coluna: novaColuna }
                    ]
                });
            }
        }
    }

    return [];
}

function moverRoboManual(dLinha, dColuna) {
    if (!jogoAtivo) return;

    const novaLinha = robo.linha + dLinha;
    const novaColuna = robo.coluna + dColuna;

    if (!posicaoValida(novaLinha, novaColuna)) return;

    robo.linha = novaLinha;
    robo.coluna = novaColuna;
    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();
    verificarColisao();
    verificarVitoria();
}

function moverRoboAutomatico() {
    if (!jogoAtivo) return;

    const caminho = encontrarCaminho(robo, destino);

    if (caminho.length === 0) {
        pararSimulacao();
        atualizarTexto("Não foi possível encontrar a saída.");
        return;
    }

    const proximo = caminho[0];

    robo.linha = proximo.linha;
    robo.coluna = proximo.coluna;
    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();
    verificarColisao();
    verificarVitoria();
}

function moverDrone() {
    if (!jogoAtivo) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length > 0) {
        const proximo = caminho[0];
        drone.linha = proximo.linha;
        drone.coluna = proximo.coluna;
    } else {
        const direcoes = [
            { linha: -1, coluna: 0 },
            { linha: 1, coluna: 0 },
            { linha: 0, coluna: -1 },
            { linha: 0, coluna: 1 }
        ];

        const opcoes = direcoes.filter(d =>
            posicaoValida(
                drone.linha + d.linha,
                drone.coluna + d.coluna
            )
        );

        if (opcoes.length > 0) {
            const escolha = opcoes[
                Math.floor(Math.random() * opcoes.length)
            ];

            drone.linha += escolha.linha;
            drone.coluna += escolha.coluna;
        }
    }

    atualizarPosicaoDrone();
    verificarColisao();
}

function verificarColisao() {
    if (
        robo.linha === drone.linha &&
        robo.coluna === drone.coluna
    ) {
        perderJogo();
        return true;
    }

    return false;
}

function verificarVitoria() {
    if (
        robo.linha === destino.linha &&
        robo.coluna === destino.coluna
    ) {
        pararSimulacao();
        jogoAtivo = false;
        atualizarTexto("Você chegou à saída! Vitória!");

        const mensagem = document.getElementById("mensagem-vitoria");
        if (mensagem) mensagem.style.display = "block";

        return true;
    }

    return false;
}

function prepararTelaDerrota() {
    let tela = document.getElementById("tela-game-over");

    if (!tela) {
        tela = document.createElement("div");
        tela.id = "tela-game-over";

        tela.style.position = "fixed";
        tela.style.inset = "0";
        tela.style.zIndex = "99999";
        tela.style.display = "none";
        tela.style.justifyContent = "center";
        tela.style.alignItems = "center";
        tela.style.background = "rgba(0, 0, 0, 0.9)";
        tela.style.padding = "20px";

        const conteudo = document.createElement("div");
        conteudo.style.background = "#1e293b";
        conteudo.style.color = "white";
        conteudo.style.padding = "35px";
        conteudo.style.borderRadius = "15px";
        conteudo.style.textAlign = "center";

        const titulo = document.createElement("h1");
        titulo.textContent = "Você perdeu!";

        const texto = document.createElement("p");
        texto.textContent = "O drone capturou o robô!";

        const botao = document.createElement("button");
        botao.id = "btn-tentar-novamente";
        botao.textContent = "Tentar novamente";

        conteudo.appendChild(titulo);
        conteudo.appendChild(texto);
        conteudo.appendChild(botao);
        tela.appendChild(conteudo);
        document.body.appendChild(tela);
    }

    const tentarNovamente =
        document.getElementById("btn-tentar-novamente");

    if (tentarNovamente) {
        tentarNovamente.onclick = reiniciarSimulacao;
    }
}

function perderJogo() {
    if (!jogoAtivo) return;

    pararSimulacao();
    jogoAtivo = false;
    colisoes++;

    atualizarContadores();
    atualizarTexto("O drone capturou o robô!");

    const tela = document.getElementById("tela-game-over");
    if (tela) tela.style.display = "flex";

    if (modoAutomatico) {
        temporizadorReinicio = setTimeout(() => {
            reiniciarSimulacao();
        }, 2000);
    }
}

function iniciarSimulacao(automatico = false) {
    if (jogoAtivo) return;

    clearTimeout(temporizadorReinicio);

    modoAutomatico = automatico;
    jogoAtivo = true;

    const tela = document.getElementById("tela-game-over");
    if (tela) tela.style.display = "none";

    const mensagem = document.getElementById("mensagem-vitoria");
    if (mensagem) mensagem.style.display = "none";

    atualizarTexto(
        automatico ? "Piloto automático ligado" : "Jogo iniciado"
    );

    if (modoAutomatico) {
        intervaloRobo = setInterval(moverRoboAutomatico, 450);
    }

    // VELOCIDADE EQUILIBRADA DO DRONE
    intervaloDrone = setInterval(moverDrone, 250);
}

function pararSimulacao() {
    clearInterval(intervaloRobo);
    clearInterval(intervaloDrone);

    intervaloRobo = null;
    intervaloDrone = null;
}

function reiniciarSimulacao() {
    pararSimulacao();
    clearTimeout(temporizadorReinicio);

    jogoAtivo = false;

    robo = { linha: 0, coluna: 0 };
    drone = { linha: 4, coluna: 6 };
    passos = 0;

    atualizarPosicaoRobo();
    atualizarPosicaoDrone();
    atualizarContadores();

    const tela = document.getElementById("tela-game-over");
    if (tela) tela.style.display = "none";

    const mensagem = document.getElementById("mensagem-vitoria");
    if (mensagem) mensagem.style.display = "none";

    atualizarTexto("Jogo reiniciado");

    if (modoAutomatico) {
        iniciarSimulacao(true);
    }
}

function controlarTeclado(evento) {
    if (!jogoAtivo || modoAutomatico) return;

    let dLinha = 0;
    let dColuna = 0;

    switch (evento.key) {
        case "ArrowUp":
            dLinha = -1;
            break;
        case "ArrowDown":
            dLinha = 1;
            break;
        case "ArrowLeft":
            dColuna = -1;
            break;
        case "ArrowRight":
            dColuna = 1;
            break;
        default:
            return;
    }

    evento.preventDefault();
    moverRoboManual(dLinha, dColuna);
}

function configurarBotoes() {
    const iniciar = document.getElementById("btn-iniciar");
    const pausar = document.getElementById("btn-pausar");
    const reiniciar = document.getElementById("btn-reiniciar");
    const automatico = document.getElementById("btn-auto");
    const jogarNovamente =
        document.getElementById("btn-jogar-novamente");

    if (iniciar) {
        iniciar.onclick = () => iniciarSimulacao(false);
    }

    if (pausar) {
        pausar.onclick = () => {
            pararSimulacao();
            jogoAtivo = false;
            atualizarTexto("Jogo pausado");
        };
    }

    if (reiniciar) {
        reiniciar.onclick = () => {
            modoAutomatico = false;
            reiniciarSimulacao();
        };
    }

    if (automatico) {
        automatico.onclick = () => {
            modoAutomatico = false;
            reiniciarSimulacao();
            iniciarSimulacao(true);
        };
    }

    if (jogarNovamente) {
        jogarNovamente.onclick = reiniciarSimulacao;
    }
}

function atualizarTexto(texto) {
    const elemento = document.getElementById("status-texto");
    if (elemento) elemento.textContent = texto;
}

function atualizarContadores() {
    const contadorPassos =
        document.getElementById("contador-passos");

    const contadorColisoes =
        document.getElementById("contador-colisoes");

    if (contadorPassos) contadorPassos.textContent = passos;
    if (contadorColisoes) contadorColisoes.textContent = colisoes;
}

function atualizarStatus() {
    atualizarTexto("Pronto para começar");

    const modo = document.getElementById("modo-texto");
    if (modo) modo.textContent = "Manual";

    atualizarContadores();
}
