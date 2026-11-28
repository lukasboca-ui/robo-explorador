
document.addEventListener("DOMContentLoaded", iniciarJogo);

// =====================================
// 1. CONFIGURAÇÕES
// =====================================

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
// 3. INICIAR JOGO
// =====================================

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

// =====================================
// 4. PREPARAR CENÁRIO
// =====================================

function prepararCenario() {
    const cenario = document.getElementById("cenario");

    if (!cenario) {
        console.error("Não encontrei o elemento #cenario.");
        return;
    }

    cenario.innerHTML = "";

    cenario.style.position = "relative";
    cenario.style.width = "500px";
    cenario.style.height = "500px";
    cenario.style.boxSizing = "content-box";
    cenario.style.overflow = "hidden";
}

// =====================================
// 5. DESENHAR MAPA
// =====================================

function desenharMapa() {
    const cenario = document.getElementById("cenario");

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.classList.add("celula");

            celula.style.position = "absolute";
            celula.style.width = TAMANHO_CELULA + "px";
            celula.style.height = TAMANHO_CELULA + "px";
            celula.style.left = (coluna * TAMANHO_CELULA) + "px";
            celula.style.top = (linha * TAMANHO_CELULA) + "px";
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

// =====================================
// 6. CRIAR ROBÔ
// =====================================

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
    roboElemento.style.zIndex = "10";
    roboElemento.style.transition = "left 0.15s linear, top 0.15s linear";

    cenario.appendChild(roboElemento);

    atualizarPosicaoRobo();
}

// =====================================
// 7. CRIAR DRONE
// =====================================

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
    droneElemento.style.zIndex = "20";

    // ANIMAÇÃO MAIS RÁPIDA DO DRONE
    droneElemento.style.transition =
        "left 0.08s linear, top 0.08s linear";

    cenario.appendChild(droneElemento);

    atualizarPosicaoDrone();
}

// =====================================
// 8. ATUALIZAR POSIÇÕES
// =====================================

function atualizarPosicaoRobo() {
    if (!roboElemento) return;

    roboElemento.style.left =
        (robo.coluna * TAMANHO_CELULA) + "px";

    roboElemento.style.top =
        (robo.linha * TAMANHO_CELULA) + "px";
}

function atualizarPosicaoDrone() {
    if (!droneElemento) return;

    droneElemento.style.left =
        (drone.coluna * TAMANHO_CELULA) + "px";

    droneElemento.style.top =
        (drone.linha * TAMANHO_CELULA) + "px";
}

// =====================================
// 9. VERIFICAR POSIÇÃO
// =====================================

function posicaoValida(linha, coluna) {
    return (
        linha >= 0 &&
        linha < TAMANHO &&
        coluna >= 0 &&
        coluna < TAMANHO &&
        mapa[linha][coluna] !== 1
    );
}

// =====================================
// 10. ENCONTRAR CAMINHO
// =====================================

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

        const chave =
            atual.linha + "," + atual.coluna;

        if (visitados.has(chave)) continue;

        visitados.add(chave);

        if (
            atual.linha === objetivo.linha &&
            atual.coluna === objetivo.coluna
        ) {
            return atual.caminho;
        }

        for (const direcao of direcoes) {
            const novaLinha =
                atual.linha + direcao.linha;

            const novaColuna =
                atual.coluna + direcao.coluna;

            const novaChave =
                novaLinha + "," + novaColuna;

            if (
                posicaoValida(novaLinha, novaColuna) &&
                !visitados.has(novaChave)
            ) {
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
    }

    return [];
}

// =====================================
// 11. MOVIMENTAR ROBÔ
// =====================================

function moverRoboManual(dLinha, dColuna) {
    if (!jogoAtivo) return;

    const novaLinha = robo.linha + dLinha;
    const novaColuna = robo.coluna + dColuna;

    if (!posicaoValida(novaLinha, novaColuna)) {
        return;
    }

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    passos++;

    atualizarPosicaoRobo();
    atualizarContadores();
    verificarColisao();
    verificarVitoria();
}

// =====================================
// 12. ROBÔ NO PILOTO AUTOMÁTICO
// =====================================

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

// =====================================
// 13. DRONE PERSEGUE O ROBÔ
// =====================================

function moverDrone() {
    if (!jogoAtivo) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length > 0) {
        // O drone segue o caminho mais curto até o robô.
        const proximo = caminho[0];

        drone.linha = proximo.linha;
        drone.coluna = proximo.coluna;
    } else {
        // Se não encontrar caminho, tenta andar por uma direção livre.
        const direcoes = [
            { linha: -1, coluna: 0 },
            { linha: 1, coluna: 0 },
            { linha: 0, coluna: -1 },
            { linha: 0, coluna: 1 }
        ];

        const opcoes = direcoes.filter(d => {
            return posicaoValida(
                drone.linha + d.linha,
                drone.coluna + d.coluna
            );
        });

        if (opcoes.length > 0) {
            const escolha =
                opcoes[Math.floor(Math.random() * opcoes.length)];

            drone.linha += escolha.linha;
            drone.coluna += escolha.coluna;
        }
    }

    atualizarPosicaoDrone();
    verificarColisao();
}

// =====================================
// 14. VERIFICAR COLISÃO
// =====================================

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

// =====================================
// 15. VERIFICAR VITÓRIA
// =====================================

function verificarVitoria() {
    if (
        robo.linha === destino.linha &&
        robo.coluna === destino.coluna
    ) {
        pararSimulacao();

        jogoAtivo = false;

        atualizarTexto("Você chegou à saída! Vitória!");

        const mensagem =
            document.getElementById("mensagem-vitoria");

        if (mensagem) {
            mensagem.style.display = "block";
        }

        return true;
    }

    return false;
}

// =====================================
// 16. TELA DE DERROTA
// =====================================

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

    if (tela) {
        tela.style.display = "flex";
    }

    // No piloto automático, reinicia depois de 2 segundos.
    if (modoAutomatico) {
        temporizadorReinicio = setTimeout(() => {
            reiniciarSimulacao();
        }, 2000);
    }
}

// =====================================
// 17. INICIAR SIMULAÇÃO
// =====================================

function iniciarSimulacao(automatico = false) {
    if (jogoAtivo) return;

    clearTimeout(temporizadorReinicio);

    modoAutomatico = automatico;
    jogoAtivo = true;

    const tela = document.getElementById("tela-game-over");

    if (tela) {
        tela.style.display = "none";
    }

    const mensagem =
        document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.style.display = "none";
    }

    atualizarTexto(
        automatico ? "Piloto automático ligado" : "Jogo iniciado"
    );

    // ROBÔ
    if (modoAutomatico) {
        intervaloRobo = setInterval(
            moverRoboAutomatico,
            450
        );
    }

    // DRONE MAIS RÁPIDO
    intervaloDrone = setInterval(
        moverDrone,
        150
    );
}

// =====================================
// 18. PAUSAR SIMULAÇÃO
// =====================================

function pararSimulacao() {
    clearInterval(intervaloRobo);
    clearInterval(intervaloDrone);

    intervaloRobo = null;
    intervaloDrone = null;
}

// =====================================
// 19. REINICIAR SIMULAÇÃO
// =====================================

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

    if (tela) {
        tela.style.display = "none";
    }

    const mensagem =
        document.getElementById("mensagem-vitoria");

    if (mensagem) {
        mensagem.style.display = "none";
    }

    atualizarTexto("Jogo reiniciado");

    if (modoAutomatico) {
        iniciarSimulacao(true);
    }
}

// =====================================
// 20. CONTROLES DO TECLADO
// =====================================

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

// =====================================
// 21. BOTÕES
// =====================================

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
            const estavaAutomatico = modoAutomatico;
            modoAutomatico = false;
            reiniciarSimulacao();

            if (estavaAutomatico) {
                modoAutomatico = false;
            }
        };
    }

    if (automatico) {
        automatico.onclick = () => {
            modoAutomatico = true;
            reiniciarSimulacao();
            iniciarSimulacao(true);
        };
    }

    if (jogarNovamente) {
        jogarNovamente.onclick = reiniciarSimulacao;
    }
}

// =====================================
// 22. ATUALIZAR INFORMAÇÕES
// =====================================

function atualizarTexto(texto) {
    const elemento = document.getElementById("status-texto");

    if (elemento) {
        elemento.textContent = texto;
    }
}

function atualizarContadores() {
    const contadorPassos =
        document.getElementById("contador-passos");

    const contadorColisoes =
        document.getElementById("contador-colisoes");

    if (contadorPassos) {
        contadorPassos.textContent = passos;
    }

    if (contadorColisoes) {
        contadorColisoes.textContent = colisoes;
    }
}

function atualizarStatus() {
    atualizarTexto("Pronto para começar");

    const modo = document.getElementById("modo-texto");

    if (modo) {
        modo.textContent = "Manual";
    }

    atualizarContadores();
}
