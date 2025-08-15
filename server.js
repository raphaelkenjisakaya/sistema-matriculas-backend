// server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve arquivos estáticos da pasta 'public'

const DATA_FILE = path.join(__dirname, 'data.json');

// Função para carregar dados do arquivo
async function loadData() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // Se o arquivo não existir ou estiver corrompido, retorna dados padrão
        const defaultData = {
            representantesData: {
                comercial1: [],
                comercial2: []
            },
            contadorId: 0
        };
        await saveData(defaultData); // Salva os dados padrão
        return defaultData;
    }
}

// Função para salvar dados no arquivo
async function saveData(data) {
    try {
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Erro ao salvar dados:', error);
    }
}

// Carregar dados iniciais ao iniciar o servidor
let appData = {};
loadData().then(data => {
    appData = data;
    console.log('Dados iniciais carregados:', appData);
});

// Socket.IO para sincronização em tempo real
io.on('connection', (socket) => {
    console.log('Cliente conectado:', socket.id);
    
    // Enviar dados atuais para o novo cliente assim que ele se conecta
    socket.emit('dataUpdated', appData);
    
    // Escutar atualizações de dados vindas dos clientes
    socket.on('updateData', async (newData) => {
        appData = newData; // Atualiza os dados no servidor
        await saveData(appData); // Salva os dados no arquivo
        
        // Emite os dados atualizados para TODOS os clientes conectados (incluindo o que enviou)
        io.emit('dataUpdated', appData); 
    });
    
    socket.on('disconnect', () => {
        console.log('Cliente desconectado:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
