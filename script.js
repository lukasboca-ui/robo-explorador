
document.addEventListener("DOMContentLoaded", iniciarJogo);

// ======================================
// 1. CONFIGURAÇÕES
// ======================================

const TAMANHO = 10;
const TAMANHO_CELULA = 50;

const mapaOriginal = [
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

let robo = {
    linha: 0,
    coluna: 0
};

let drone = {
    linha: 4,
    coluna: 6
};

let destino = {
    linha: 9,
    coluna: 9
};

let passos = 0;
let colisoes = 0;

let intervaloDrone = null;
let intervaloRobo = null;
let reinicioAutomatico = null;

let jogoAtivo = false;
let modoAutomatico = false;
let jogoTerminou = false;

let elementoRobo = null;
let elementoDrone = null;

// ======================================
// 2. INICIAR
// ======================================

function iniciarJogo() {
    const cenario = document.getElementById("cenario");

    if (!cenario) {
        console.error("Não encontrei o elemento #cenario no HTML.");
        return;
    }

    mapa = mapaOriginal.map(linha => [...linha]);

    prepararCenario();
    criarInterfaceDerrota();
    criarMensagemVitoria();
    desenharMapa();
    criarRobo();
    criarDrone();
    atualizarPainel();
    configurarBotoes();
    configurarTeclado();

    atualizarStatus("Pronto para explorar!");
}

// ======================================
// 3. PREPARAR CENÁRIO
// ======================================

function prepararCenario() {
    const cenario = document.getElementById("cenario");

    cenario.style.position = "relative";
    cenario.style.width = "500px";
    cenario.style.height = "500px";
    cenario.style.overflow = "hidden";
    cenario.style.boxSizing = "content-box";
}

// ======================================
// 4. DESENHAR MAPA
// ======================================

function desenharMapa() {
    const cenario = document.getElementById("cenario");

    cenario.innerHTML = "";

    for (let linha = 0; linha < TAMANHO; linha++) {
        for (let coluna = 0; coluna < TAMANHO; coluna++) {
            const celula = document.createElement("div");

            celula.classList.add("celula");

            celula.style.left =
                (coluna * TAMANHO_CELULA) + "px";

            celula.style.top =
                (linha * TAMANHO_CELULA) + "px";

            if (mapa[linha][coluna] === 1) {
                celula.classList.add("obstaculo");
            }

            if (linha === 0 && coluna === 0) {
                celula.classList.add("partida");
            }

            if (linha === destino.linha &&
                coluna === destino.coluna) {
                celula.classList.add("destino");
                celula.textContent = "🏁";
            }

            cenario.appendChild(celula);
        }
    }
}

// ======================================
// 5. CRIAR ROBÔ
// ======================================

function criarRobo() {
    const cenario = document.getElementById("cenario");

    elementoRobo = document.createElement("div");
    elementoRobo.id = "robo";
    elementoRobo.textContent = "🤖";

    cenario.appendChild(elementoRobo);

    posicionarRobo();
}

function posicionarRobo() {
    if (!elementoRobo) return;

    elementoRobo.style.left =
        (robo.coluna * TAMANHO_CELULA) + "px";

    elementoRobo.style.top =
        (robo.linha * TAMANHO_CELULA) + "px";
}

// ======================================
// 6. CRIAR DRONE
// ======================================

function criarDrone() {
    const cenario = document.getElementById("cenario");

    elementoDrone = document.createElement("div");
    elementoDrone.className = "drone";
    elementoDrone.textContent = "🚁";

    cenario.appendChild(elementoDrone);

    posicionarDrone();
}

function posicionarDrone() {
    if (!elementoDrone) return;

    elementoDrone.style.left =
        (drone.coluna * TAMANHO_CELULA) + "px";

    elementoDrone.style.top =
        (drone.linha * TAMANHO_CELULA) + "px";
}

// ======================================
// 7. VERIFICAR POSIÇÃO
// ======================================

function posicaoValida(linha, coluna) {
    if (linha < 0 || linha >= TAMANHO) return false;
    if (coluna < 0 || coluna >= TAMANHO) return false;

    return mapa[linha][coluna] !== 1;
}

// ======================================
// 8. ENCONTRAR CAMINHO COM BFS
// ======================================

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

// ======================================
// 9. MOVIMENTAR ROBÔ
// ======================================

function moverRobo(direcaoLinha, direcaoColuna) {
    if (!jogoAtivo || jogoTerminou) return;

    const novaLinha = robo.linha + direcaoLinha;
    const novaColuna = robo.coluna + direcaoColuna;

    if (!posicaoValida(novaLinha, novaColuna)) {
        atualizarStatus("Existe um muro nesse caminho!");
        return;
    }

    robo.linha = novaLinha;
    robo.coluna = novaColuna;

    passos++;

    posicionarRobo();
    atualizarPainel();

    verificarColisao();
    verificarVitoria();
}

// ======================================
// 10. MOVIMENTO AUTOMÁTICO DO ROBÔ
// ======================================

function moverRoboAutomatico() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(robo, destino);

    if (caminho.length === 0) {
        atualizarStatus("Não encontrei um caminho!");
        pausarJogo();
        return;
    }

    const proximo = caminho[0];

    moverRobo(
        proximo.linha - robo.linha,
        proximo.coluna - robo.coluna
    );
}

// ======================================
// 11. MOVIMENTO DO DRONE
// ======================================

function moverDrone() {
    if (!jogoAtivo || jogoTerminou) return;

    const caminho = encontrarCaminho(drone, robo);

    if (caminho.length === 0) return;

    const proximo = caminho[0];

    drone.linha = proximo.linha;
    drone.coluna = proximo.coluna;

    posicionarDrone();

    verificarColisao();
}

// ======================================
// 12. VERIFICAR COLISÃO
// ======================================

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

// ======================================
// 13. VERIFICAR VITÓRIA
// ======================================

function verificarVitoria() {
    if (
        robo.linha === destino.linha &&
        robo.coluna === destino.coluna
    ) {
        vencerJogo();
    }
}

// ======================================
// 14. COMEÇAR SIMULAÇÃO
// ======================================

function iniciarSimulacao(automatico = false) {
    if (jogoTerminou) return;

    limparIntervalos();

    jogoAtivo = true;
    modoAutomatico = automatico;

    atualizarStatus(
        automatico
            ? "Piloto automático ativado!"
            : "Simulação iniciada!"
    );

    if (automatico) {
        intervaloRobo = setInterval(
            moverRoboAutomatico,
            450
        );
    }

    // Drone mais lento: um movimento a cada 600 ms.
    intervaloDrone = setInterval(
        moverDrone,
        600
    );
}

// ======================================
// 15. PAUSAR
// ======================================

function pausarJogo() {
    jogoAtivo = false;
    limparIntervalos();

    atualizarStatus("Simulação pausada.");
}

// ======================================
// 16. LIMPAR INTERVALOS
// ======================================

function limparIntervalos() {
    if (intervaloDrone) {
        clearInterval(intervaloDrone);
        intervaloDrone = null;
    }

    if (intervaloRobo) {
        clearInterval(intervaloRobo);
        intervaloRobo = null;
    }

    if (reinicioAutomatico) {
        clearTimeout(reinicioAutomatico);
        reinicioAutomatico = null;
    }
}

// ======================================
// 17. TELA DE DERROTA
// ======================================

function criarInterfaceDerrota() {
    let tela = document.getElementById("tela-game-over");

    if (!tela) {
        tela = document.createElement("div");
        tela.id = "tela-game-over";

        tela.innerHTML = `
            <div class="game-over-conteudo">
                <h2>🚨 VOCÊ FOI CAPTURADO!</h2>
                <p>O drone encontrou o robô!</p>
                <p>Não desista. Tente novamente!</p>
                <button id="btn-tentar-novamente">
                    Tentar novamente
                </button>
            </div>
        `;

        document.body.appendChild(tela);
    }

    const botao = document.getElementById(
        "btn-tentar-novamente"
    );

    if (botao) {
        botao.addEventListener("click", reiniciarJogo);
    }
}

function perderJogo() {
    if (jogoTerminou) return;

    jogoTerminou = true;
    jogoAtivo = false;
    colisoes++;

    limparIntervalos();

    const tela = document.getElementById("tela-game-over");

    if (tela) {
        tela.style.display = "flex";
    }

    atualizarPainel();
    atualizarStatus("O robô foi capturado!");

    if (modoAutomatico) {
        reinicioAutomatico = setTimeout(() => {
            reiniciarJogo();
            iniciarSimulacao(true);
        }, 2000);
    }
}

// ======================================
// 18. MENSAGEM DE VITÓRIA
// ======================================

function criarMensagemVitoria() {
    let mensagem = document.getElementById(
        "mensagem-vitoria"
    );

    if (!mensagem) {
        mensagem = document.createElement("div");
        mensagem.id = "mensagem-vitoria";
        mensagem.className = "oculto";

        mensagem.innerHTML = `
            <h2>🎉 MISSÃO CONCLUÍDA!</h2>
            <p>O robô chegou à saída com sucesso!</p>
            <button id="btn-jogar-novamente">
                Jogar novamente
            </button>
        `;

        document.body.appendChild(mensagem);
    }

    const botao = document.getElementById(
        "btn-jogar-novamente"
    );

    if (botao) {
        botao.addEventListener("click", reiniciarJogo);
    }
}

function vencerJogo() {
    if (jogoTerminou) return;

    jogoTerminou = true;
    jogoAtivo = false;

    limparIntervalos();

    const mensagem = document.getElementById(
        "mensagem-vitoria"
    );

    if (mensagem) {
        mensagem.classList.remove("oculto");
    }

    atualizarStatus("Missão concluída!");
}

// ======================================
// 19. REINICIAR JOGO
// ======================================

function reiniciarJogo() {
    limparIntervalos();

    jogoAtivo = false;
    jogoTerminou = false;
    modoAutomatico = false;

    robo = {
        linha: 0,
        coluna: 0
    };

    drone = {
        linha: 4,
        coluna: 6
    };

    passos = 0;

    mapa = mapaOriginal.map(linha => [...linha]);

    const tela = document.getElementById("tela-game-over");
    const mensagem = document.getElementById("mensagem-vitoria");

    if (tela) {
        tela.style.display = "none";
    }

    if (mensagem) {
        mensagem.classList.add("oculto");
    }

    desenharMapa();
    criarRobo();
    criarDrone();

    atualizarPainel();
    atualizarStatus("Jogo reiniciado. Pronto para explorar!");
}

// ======================================
// 20. ATUALIZAR PAINEL
// ======================================

function atualizarPainel() {
    const contadorPassos = document.getElementById(
        "contador-passos"
    );

    const contadorColisoes = document.getElementById(
        "contador-colisoes"
    );

    const modoTexto = document.getElementById(
        "modo-texto"
    );

    if (contadorPassos) {
        contadorPassos.textContent = passos;
    }

    if (contadorColisoes) {
        contadorColisoes.textContent = colisoes;
    }

    if (modoTexto) {
        modoTexto.textContent = modoAutomatico
            ? "Piloto automático"
            : "Manual";
    }
}

function atualizarStatus(mensagem) {
    const status = document.getElementById("status-texto");

    if (status) {
        status.textContent = mensagem;
    }
}

// ======================================
// 21. BOTÕES
// ======================================

function configurarBotoes() {
    const iniciar = document.getElementById("btn-iniciar");
    const pausar = document.getElementById("btn-pausar");
    const reiniciar = document.getElementById("btn-reiniciar");
    const automatico = document.getElementById("btn-auto");

    if (iniciar) {
        iniciar.addEventListener("click", () => {
            iniciarSimulacao(false);
        });
    }

    if (pausar) {
        pausar.addEventListener("click", pausarJogo);
    }

    if (reiniciar) {
        reiniciar.addEventListener("click", reiniciarJogo);
    }

    if (automatico) {
        automatico.addEventListener("click", () => {
            reiniciarJogo();
            iniciarSimulacao(true);
        });
    }
}

// ======================================
// 22. TECLADO
// ======================================

function configurarTeclado() {
    document.addEventListener("keydown", (evento) => {
        const tecla = evento.key;

        const teclasPermitidas = [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight"
        ];

        if (!teclasPermitidas.includes(tecla)) return;

        evento.preventDefault();

        if (!jogoAtivo) {
            iniciarSimulacao(false);
        }

        if (tecla === "ArrowUp") {
            moverRobo(-1, 0);
        }

        if (tecla === "ArrowDown") {
            moverRobo(1, 0);
        }

        if (tecla === "ArrowLeft") {
            moverRobo(0, -1);
        }

        if (tecla === "ArrowRight") {
            moverRobo(0, 1);
        }
    });
}
