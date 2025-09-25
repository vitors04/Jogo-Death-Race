// Importa o Three.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// --- Variáveis de Estado do Jogo ---
let gameState = 'welcome'; // 'welcome', 'playing', 'paused', 'gameOver'
let animationFrameId = null; // Para controlar o loop de animação

// --- Referências aos Elementos HTML dos Menus ---
const startMenu = document.getElementById('startMenu');
const startButton = document.getElementById('startButton');
const pauseMenu = document.getElementById('pauseMenu');
const resumeButton = document.getElementById('resumeButton');
const restartFromPauseButton = document.getElementById('restartFromPauseButton');
const endMenu = document.getElementById('endMenu');
const finalScoreDisplay = document.getElementById('finalScoreDisplay');
const restartButton = document.getElementById('restartButton');
const scoreDisplay = document.getElementById('scoreDisplay'); // Já existe

// --- Funções para Gerenciar a Visibilidade dos Menus e do Canvas ---
function showMenu(menuElement) {
    // Esconde todos os menus primeiro
    startMenu.style.display = 'none';
    pauseMenu.style.display = 'none';
    endMenu.style.display = 'none';
    // Mostra o menu desejado
    menuElement.style.display = 'block';
    // Oculta o canvas Three.js quando um menu está ativo
    renderer.domElement.style.display = 'none';
    scoreDisplay.style.display = 'none'; // Esconde a pontuação durante o menu
}

function hideMenus() {
    startMenu.style.display = 'none';
    pauseMenu.style.display = 'none';
    endMenu.style.display = 'none';
    // Mostra o canvas Three.js quando não há menus
    renderer.domElement.style.display = 'block';
    scoreDisplay.style.display = 'block'; // Mostra a pontuação durante o jogo
}

function setupGame() {
    // Limpar elementos existentes na cena (se houver)
    obstacles.forEach(obs => scene.remove(obs));
    coins.forEach(coin => scene.remove(coin));
    buildings.forEach(building => scene.remove(building));
    obstacles.length = 0; // Esvazia o array
    coins.length = 0;
    buildings.length = 0;

    // Resetar o jogador para a posição inicial
    if (player) {
        player.position.set(0, -0.5, 0);
    }

    // Resetar pontuação
    score = 0;
    updateScoreDisplay();

    // Resetar contadores de spawn
    obstacleSpawnCounter = 0;
    coinSpawnCounter = 0;
    buildingSpawnCounter = 0;

    // Popula a cena com elementos iniciais novamente
    populateInitialElements();
}

function startGame() {
    gameState = 'playing';
    hideMenus();
    setupGame(); // Configura o jogo para um novo início/reinício
    // Se o animate não estiver rodando (primeira vez), inicie.
    // Se já estiver rodando (depois de pause/restart), ele continuará.
    if (!animationFrameId) {
        animate();
    }
}

function pauseGame() {
    if (gameState === 'playing') {
        gameState = 'paused';
        showMenu(pauseMenu);
    }
}

function resumeGame() {
    if (gameState === 'paused') {
        gameState = 'playing';
        hideMenus();
    }
}

function endGame() {
    gameState = 'gameOver';
    finalScoreDisplay.textContent = `Sua pontuação final: ${score}`;
    showMenu(endMenu);
}

// --- Event Listeners para os Botões dos Menus ---
startButton.addEventListener('click', startGame);
resumeButton.addEventListener('click', resumeGame);
restartFromPauseButton.addEventListener('click', startGame); // Reinicia o jogo
restartButton.addEventListener('click', startGame); // Reinicia o jogo

// Listener para a tecla de pausa (ex: 'Escape' ou 'P')
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
        if (gameState === 'playing') {
            pauseGame();
        } else if (gameState === 'paused') {
            resumeGame();
        }
    }
});

// --- Configuração da Cena, Câmera e Renderizador ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });

renderer.setSize(window.innerWidth, window.innerHeight);
// Adiciona o renderizador ao corpo do documento
document.body.appendChild(renderer.domElement);

// --- Tratamento de Redimensionamento da Janela ---
window.addEventListener('resize', () => {
    // Atualiza o aspecto da câmera
    camera.aspect = window.innerWidth / window.innerHeight;
    // Atualiza a matriz de projeção da câmera para aplicar o novo aspecto
    camera.updateProjectionMatrix();
    // Atualiza o tamanho do renderizador para preencher a nova janela
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Configuração da Iluminação e Sombras ---
const skyTextureLoader = new THREE.TextureLoader();
const skyTexture = skyTextureLoader.load('/assets/céu.jpg');
scene.background = skyTexture;

const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0xaaaaaa, 0.7);
scene.add(hemisphereLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(0, 50, 50);
directionalLight.castShadow = true;
scene.add(directionalLight);

directionalLight.shadow.mapSize.width = 1024;
directionalLight.shadow.mapSize.height = 1024;
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 200;
directionalLight.shadow.camera.left = -50;
directionalLight.shadow.camera.right = 50;
directionalLight.shadow.camera.top = 50;
directionalLight.shadow.camera.bottom = -50;

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- Criar o Terreno (Pista da Rua) ---
const roadMaterial = new THREE.MeshLambertMaterial({ color: 0x888888 });
const laneLineMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFF00 });

const planeGeometry = new THREE.PlaneGeometry(20, 1000);
const plane = new THREE.Mesh(planeGeometry, roadMaterial);
plane.rotation.x = -Math.PI / 2;
plane.position.y = -0.5;
plane.receiveShadow = true;
scene.add(plane);

const laneLines = [];
const numLanes = 3;
const laneLength = 5;
const laneSpacing = 15;
const laneGeometry = new THREE.BoxGeometry(0.2, 0.1, laneLength);
const numLaneSegments = 70;
const totalLaneLineLength = numLaneSegments * laneSpacing;

for (let i = -numLanes + 1; i < numLanes; i += 2) {
    for (let j = 0; j < numLaneSegments; j++) {
        const lane = new THREE.Mesh(laneGeometry, laneLineMaterial);
        lane.position.set(i * (planeGeometry.parameters.width / (numLanes * 2)), -0.45, -totalLaneLineLength / 2 + j * laneSpacing);
        scene.add(lane);
        laneLines.push(lane);
    }
}

// --- Criar o Jogador (Carro GLB) ---
let player;
const gltfLoader = new GLTFLoader();

gltfLoader.load(
    'assets/models/low-poly_white_old_car.glb',
    function (gltf) {
        player = gltf.scene;
        player.scale.set(1.0, 1.0, 1.0);
        player.position.set(0, -0.5, 0);
        player.rotation.y = Math.PI;

        player.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        scene.add(player);
        camera.lookAt(player.position);
    },
    undefined,
    function (err) {
        console.error('Erro ao carregar o modelo GLB do jogador:', err);
        const fallbackGeometry = new THREE.BoxGeometry(1, 1, 1);
        const fallbackMaterial = new THREE.MeshLambertMaterial({ color: 0xFF7755 });
        player = new THREE.Mesh(fallbackGeometry, fallbackMaterial);
        player.position.set(0, -0.5, 0);
        player.castShadow = true;
        player.receiveShadow = true;
        scene.add(player);
        camera.lookAt(player.position);
    }
);

// --- Posicionar a Câmera ---
camera.position.set(0, 5, 10);

// --- Variáveis de Controle do Jogo ---
let gameSpeed = 0.8;
let playerSpeed = 0.5;
let score = 0;
let moveLeft = false;
let moveRight = false;

function updateScoreDisplay() {
    if (scoreDisplay) {
        scoreDisplay.textContent = `Pontos: ${score}`;
    }
}

// --- Obstáculos Dinâmicos (Carros GLB Inimigos) ---
const obstacles = [];
let enemyCarModel;

gltfLoader.load(
    '/assets/models/low-poly_red_old_car.glb',
    function (gltf) {
        enemyCarModel = gltf.scene;
        enemyCarModel.scale.set(1.0, 1.0, 1.0);
        enemyCarModel.rotation.y = Math.PI;
        enemyCarModel.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        console.log('Modelo de carro inimigo carregado com sucesso!');
    },
    undefined,
    function (err) {
        console.error('Erro ao carregar o modelo GLB do carro inimigo:', err);
        enemyCarModel = new THREE.Mesh(
            new THREE.BoxGeometry(2, 1, 4),
            new THREE.MeshLambertMaterial({ color: 0x663399 })
        );
        enemyCarModel.castShadow = true;
        enemyCarModel.receiveShadow = true;
    }
);

const obstacleSpawnInterval = 45; // Aumentado para 45 para reduzir a frequência de carros
let obstacleSpawnCounter = 0;

function createCarObstacle() {
    if (!enemyCarModel) {
        console.warn('Modelo de carro inimigo não carregado, usando fallback.');
        return new THREE.Mesh(
            new THREE.BoxGeometry(2, 1, 4),
            new THREE.MeshLambertMaterial({ color: 0x663399 })
        );
    }
    const car = enemyCarModel.clone();
    car.position.set(
        (Math.random() - 0.5) * (planeGeometry.parameters.width - 2),
        -0.5,
        player.position.z - 100
    );
    scene.add(car);
    obstacles.push(car);
    return car;
}

// --- Chão de Grama e Paredes ---
const grassGeometry = new THREE.PlaneGeometry(200, 1000);
const grassMaterial = new THREE.MeshLambertMaterial({ color: 0x7CFC00 });
const grassPlane = new THREE.Mesh(grassGeometry, grassMaterial);
grassPlane.rotation.x = -Math.PI / 2;
grassPlane.position.y = -0.6;
grassPlane.receiveShadow = true;
scene.add(grassPlane);

const wallThickness = 1;
const wallHeight = 5;
const wallLength = 1000;
const wallMaterial = new THREE.MeshLambertMaterial({ color: 0x888888 });

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, wallLength), wallMaterial);
leftWall.position.set(-(planeGeometry.parameters.width / 2 + wallThickness / 2), wallHeight / 2, 0);
leftWall.castShadow = true;
leftWall.receiveShadow = true;
scene.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, wallLength), wallMaterial);
rightWall.position.set((planeGeometry.parameters.width / 2 + wallThickness / 2), wallHeight / 2, 0);
rightWall.castShadow = true;
rightWall.receiveShadow = true;
scene.add(rightWall);

// --- Moedas ---
const coins = [];
const coinGeometry = new THREE.SphereGeometry(0.5, 32, 32);
const coinTextureLoader = new THREE.TextureLoader();
// Certifique-se de que 'URL_DA_SUA_IMAGEM_DA_MOEDA' está apontando para um caminho válido
const coinTexture = coinTextureLoader.load('URL_DA_SUA_IMAGEM_DA_MOEDA'); 
const coinMaterial = new THREE.MeshPhongMaterial({
    color: 0xFF8C00
});

const coinSpawnInterval = 75;
let coinSpawnCounter = 0;

function createCoin() {
    const coin = new THREE.Mesh(coinGeometry, coinMaterial);
    coin.position.y = 0;
    coin.castShadow = true;
    coin.receiveShadow = true;
    return coin;
}

// --- Prédios e Casas ---
const buildings = [];
const BUILDING_MIN_WIDTH = 5;
const BUILDING_MAX_WIDTH = 10;
const BUILDING_MIN_HEIGHT = 10;
const BUILDING_MAX_HEIGHT = 30;
const BUILDING_MIN_DEPTH = 5;
const BUILDING_MAX_DEPTH = 10;

const buildingMaterials = [
    new THREE.MeshLambertMaterial({ color: 0x888888 }),
    new THREE.MeshLambertMaterial({ color: 0x666666 }),
    new THREE.MeshLambertMaterial({ color: 0xA9A9A9 }),
    new THREE.MeshLambertMaterial({ color: 0xB0C4DE }),
    new THREE.MeshLambertMaterial({ color: 0x8B4513 }),
    new THREE.MeshLambertMaterial({ color: 0x708090 })
];
const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xADD8E6 });

const BUILDING_SPAWN_INTERVAL = 50;
let buildingSpawnCounter = 0;

function createRandomBuilding(side) {
    const buildingGroup = new THREE.Group();
    const width = Math.random() * (BUILDING_MAX_WIDTH - BUILDING_MIN_WIDTH) + BUILDING_MIN_WIDTH;
    const height = Math.random() * (BUILDING_MAX_HEIGHT - BUILDING_MIN_HEIGHT) + BUILDING_MIN_HEIGHT;
    const depth = Math.random() * (BUILDING_MAX_DEPTH - BUILDING_MIN_DEPTH) + BUILDING_MIN_DEPTH;

    const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
    const buildingMaterial = buildingMaterials[Math.floor(Math.random() * buildingMaterials.length)];
    const buildingBody = new THREE.Mesh(buildingGeometry, buildingMaterial);
    buildingBody.position.y = height / 2 - 0.5;
    buildingBody.castShadow = true;
    buildingBody.receiveShadow = true;
    buildingGroup.add(buildingBody);

    const numWindowsX = Math.floor(width / 2);
    const numWindowsY = Math.floor(height / 3);
    const windowWidth = width * 0.15;
    const windowHeight = height * 0.1;
    const windowDepth = 0.1;

    const xFaceOffset = width / 2;

    for (let i = 0; i < numWindowsX; i++) {
        for (let j = 0; j < numWindowsY; j++) {
            const windowGeometry = new THREE.BoxGeometry(windowWidth, windowHeight, windowDepth);
            const window = new THREE.Mesh(windowGeometry, windowMaterial);
            const windowLocalZ = (i - numWindowsX / 2 + 0.5) * (width / numWindowsX);
            const windowLocalY = (j - numWindowsY / 2 + 0.5) * (height / numWindowsY);

            if (side === 'right') {
                window.position.set(-xFaceOffset - windowDepth / 2, windowLocalY, windowLocalZ);
                window.rotation.y = Math.PI / 2;
            } else {
                window.position.set(xFaceOffset + windowDepth / 2, windowLocalY, windowLocalZ);
                window.rotation.y = -Math.PI / 2;
            }
            buildingGroup.add(window);
        }
    }
    return buildingGroup;
}

const initialBuildingSpawnZ = -80;
const buildingRowSpacing = 15;
const ROAD_HALF_WIDTH = planeGeometry.parameters.width / 2;
const WALL_X_POS = ROAD_HALF_WIDTH + wallThickness / 2;
const BUILDING_EDGE_OFFSET_FROM_WALL = 1.0;
const BUILDING_X_LEFT = -(WALL_X_POS + BUILDING_EDGE_OFFSET_FROM_WALL + (BUILDING_MAX_WIDTH / 2));
const BUILDING_X_RIGHT = (WALL_X_POS + BUILDING_EDGE_OFFSET_FROM_WALL + (BUILDING_MAX_WIDTH / 2));

function populateInitialElements() {
    // Populate initial buildings
    for (let i = 0; i < 50; i++) {
        const buildingLeft = createRandomBuilding('left');
        buildingLeft.position.set(
            BUILDING_X_LEFT - Math.random() * (BUILDING_MAX_WIDTH / 4),
            0,
            initialBuildingSpawnZ - i * buildingRowSpacing - Math.random() * 10
        );
        scene.add(buildingLeft);
        buildings.push(buildingLeft);

        const buildingRight = createRandomBuilding('right');
        buildingRight.position.set(
            BUILDING_X_RIGHT + Math.random() * (BUILDING_MAX_WIDTH / 4),
            0,
            initialBuildingSpawnZ - i * buildingRowSpacing - Math.random() * 10
        );
        scene.add(buildingRight);
        buildings.push(buildingRight);
    }

    // Spawn some initial obstacles and coins so the player isn't immediately alone
    for (let i = 0; i < 3; i++) { // Reduzido de 5 para 3 carros iniciais
        const car = createCarObstacle();
        car.position.z = player.position.z - (100 + i * 50) - Math.random() * 50;
    }
    for (let i = 0; i < 5; i++) { // Spawn a few coins
        const coin = createCoin();
        coin.position.set(
            (Math.random() - 0.5) * (planeGeometry.parameters.width - 1),
            0,
            player.position.z - (50 + i * 30) - Math.random() * 20
        );
        scene.add(coin);
        coins.push(coin);
    }
}


// --- Loop de Animação (Game Loop) ---
function animate() {
    animationFrameId = requestAnimationFrame(animate);

    // Renderiza a cena mesmo se o jogo não estiver no estado 'playing'
    // para que os menus apareçam sobre o último frame do jogo ou o fundo.
    renderer.render(scene, camera);

    if (gameState !== 'playing') {
        return; // Pausa a lógica do jogo se não estiver no estado 'playing'
    }

    // Garante que o jogador foi carregado antes de tentar interagir com ele
    if (!player) {
        return;
    }

    // Movimento lateral do jogador com colisão nas paredes laterais da pista
    const playerApproximateWidth = 2;
    const pistaLimiteX = planeGeometry.parameters.width / 2 - playerApproximateWidth / 2;

    if (moveLeft && player.position.x > -pistaLimiteX) {
        player.position.x -= playerSpeed;
        if (player.position.x < -pistaLimiteX) player.position.x = -pistaLimiteX;
    }
    if (moveRight && player.position.x < pistaLimiteX) {
        player.position.x += playerSpeed;
        if (player.position.x > pistaLimiteX) player.position.x = pistaLimiteX;
    }

    // Movimento constante para frente do jogador
    player.position.z -= gameSpeed;

    // Atualizar posição das faixas de pista
    for (let i = 0; i < laneLines.length; i++) {
        const laneLine = laneLines[i];
        if (laneLine.position.z > player.position.z + (totalLaneLineLength / 2)) {
            laneLine.position.z -= totalLaneLineLength;
        } else if (laneLine.position.z < player.position.z - (totalLaneLineLength / 2)) {
            laneLine.position.z += totalLaneLineLength;
        }
    }

    // Avanço automático dos obstáculos (carros)
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        const playerBox = new THREE.Box3().setFromObject(player);
        const obstacleBox = new THREE.Box3().setFromObject(obs);

        if (playerBox.intersectsBox(obstacleBox)) {
            endGame(); // Chama a função para o fim de jogo
            return; // Sai da função animate para parar o loop do jogo
        }

        if (obs.position.z > player.position.z + 5) {
            scene.remove(obs);
            obstacles.splice(i, 1);
        }
    }

    // Gerar novos obstáculos (carros)
    obstacleSpawnCounter++;
    if (obstacleSpawnCounter >= obstacleSpawnInterval) {
        obstacleSpawnCounter = 0;
        createCarObstacle(); // Já adiciona à cena e ao array
    }

    // Movimento e Colisão de Moedas
    for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i];
        const playerBox = new THREE.Box3().setFromObject(player);
        const coinBox = new THREE.Box3().setFromObject(coin);

        if (playerBox.intersectsBox(coinBox)) {
            score += 10;
            updateScoreDisplay();
            scene.remove(coin);
            coins.splice(i, 1);
        }

        if (coin.position.z > player.position.z + 5) {
            scene.remove(coin);
            coins.splice(i, 1);
        }
    }

    // Gerar novas moedas
    coinSpawnCounter++;
    if (coinSpawnCounter >= coinSpawnInterval) {
        coinSpawnCounter = 0;
        const coin = createCoin();
        coin.position.set(
            (Math.random() - 0.5) * (planeGeometry.parameters.width - 1),
            0,
            player.position.z - 50 - Math.random() * 20
        );
        scene.add(coin);
        coins.push(coin);
    }

    // Lógica para Prédios e Casas
    for (let i = buildings.length - 1; i >= 0; i--) {
        const building = buildings[i];
        if (building.position.z > player.position.z + 20) {
            scene.remove(building);
            buildings.splice(i, 1);
        }
    }

    buildingSpawnCounter++;
    if (buildingSpawnCounter >= BUILDING_SPAWN_INTERVAL) {
        buildingSpawnCounter = 0;
        const side = Math.random() < 0.5 ? 'left' : 'right';
        const newBuilding = createRandomBuilding(side);
        const xOffset = side === 'left' ? BUILDING_X_LEFT - Math.random() * (BUILDING_MAX_WIDTH / 4) : BUILDING_X_RIGHT + Math.random() * (BUILDING_MAX_WIDTH / 4);
        newBuilding.position.set(
            xOffset,
            0,
            player.position.z - 150 - Math.random() * 50
        );
        scene.add(newBuilding);
        buildings.push(newBuilding);
    }

    // Atualizar a câmera para seguir o jogador
    camera.position.z = player.position.z + 10;
    camera.lookAt(player.position);

    // Ajustar a posição do plano da estrada para simular o movimento infinito
    if (player.position.z < plane.position.z - planeGeometry.parameters.height / 4) {
        plane.position.z -= planeGeometry.parameters.height / 2;
    } else if (player.position.z > plane.position.z + planeGeometry.parameters.height / 4) {
        plane.position.z += planeGeometry.parameters.height / 2;
    }
    
    // Ajustar a posição do plano da grama e das paredes
    grassPlane.position.z = plane.position.z;
    leftWall.position.z = plane.position.z;
    rightWall.position.z = plane.position.z;
}

// --- Controles do Teclado ---
document.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'ArrowLeft':
        case 'a':
            moveLeft = true;
            break;
        case 'ArrowRight':
        case 'd':
            moveRight = true;
            break;
    }
});

document.addEventListener('keyup', (event) => {
    switch (event.key) {
        case 'ArrowLeft':
        case 'a':
            moveLeft = false;
            break;
        case 'ArrowRight':
        case 'd':
            moveRight = false;
            break;
    }
});

// --- Lógica de Inicialização ---
// Mostra o menu de boas-vindas ao carregar a página
showMenu(startMenu);
// Inicia o loop de animação UMA VEZ. A lógica do jogo só rodará se gameState for 'playing'.
animate();