// ==================== Pathbuilder Visualizer - COMPLETE ====================

class PathFinder {
    constructor() {
        // DOM Elements
        this.gridContainer = document.getElementById('grid-container');
        this.btnVisualize = document.getElementById('btn-visualize');
        this.btnRandom = document.getElementById('btn-random');
        this.btnClearPath = document.getElementById('btn-clear-path');
        this.btnReset = document.getElementById('btn-reset');
        this.algoSelect = document.getElementById('algo-select');
        this.gridSizeSelect = document.getElementById('grid-size');
        this.speedSlider = document.getElementById('speed-slider');
        this.speedValue = document.getElementById('speed-value');
        
        // Stats Elements
        this.statVisited = document.getElementById('stat-visited');
        this.statPath = document.getElementById('stat-path');
        this.statTime = document.getElementById('stat-time');
        this.statStatus = document.getElementById('stat-status');
        
        // State Variables
        this.grid = [];
        this.gridSize = 20;
        this.startNode = null;
        this.endNode = null;
        this.isDrawing = false;
        this.isVisualizing = false;
        this.visitedCount = 0;
        
        // Initialize
        this.init();
    }
    
    init() {
        this.createGrid();
        this.addEventListeners();
        this.updateSpeedLabel();
    }
    
    createGrid() {
        this.gridContainer.innerHTML = '';
        this.grid = [];
        this.startNode = null;
        this.endNode = null;
        this.visitedCount = 0;
        
        // Set grid columns based on size
        this.gridContainer.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
        
        for (let row = 0; row < this.gridSize; row++) {
            const rowArray = [];
            for (let col = 0; col < this.gridSize; col++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                const node = {
                    element: cell,
                    row: row,
                    col: col,
                    isWall: false,
                    isStart: false,
                    isEnd: false,
                    isWeight: false,
                    isVisited: false,
                    isPath: false,
                    weight: 1,
                    distance: Infinity,
                    parent: null
                };
                
                cell.addEventListener('click', () => this.handleCellClick(node));
                cell.addEventListener('mouseenter', () => this.handleMouseEnter(node));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.handleRightClick(node);
                });
                
                this.gridContainer.appendChild(cell);
                rowArray.push(node);
            }
            this.grid.push(rowArray);
        }
        
        this.updateStats();
    }
    
    addEventListeners() {
        // Button Clicks
        this.btnVisualize.addEventListener('click', () => this.visualize());
        this.btnRandom.addEventListener('click', () => this.generateRandomMaze());
        this.btnClearPath.addEventListener('click', () => this.clearPath());
        this.btnReset.addEventListener('click', () => this.reset());
        
        // Grid Size Change
        this.gridSizeSelect.addEventListener('change', (e) => {
            this.gridSize = parseInt(e.target.value);
            this.createGrid();
        });
        
        // Speed Slider
        this.speedSlider.addEventListener('input', () => this.updateSpeedLabel());
        
        // Mouse Events for Drawing
        document.addEventListener('mousedown', () => this.isDrawing = true);
        document.addEventListener('mouseup', () => this.isDrawing = false);
        
        // Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.isVisualizing) {
                e.preventDefault();
                this.visualize();
            } else if (e.key === 'r' || e.key === 'R') {
                this.generateRandomMaze();
            } else if (e.key === 'c' || e.key === 'C') {
                this.clearPath();
            } else if (e.key === 'Escape') {
                this.reset();
            }
        });
    }
    
    updateSpeedLabel() {
        const speed = parseInt(this.speedSlider.value);
        let label = 'Fast';
        if (speed < 15) label = 'Slow';
        else if (speed < 30) label = 'Medium';
        else if (speed < 45) label = 'Fast';
        else label = 'Instant';
        
        this.speedValue.textContent = label;
    }
    
    getDelay() {
        const speed = parseInt(this.speedSlider.value);
        return Math.max(1, 51 - speed); // Invert: higher speed = lower delay
    }
    
    handleCellClick(node) {
        if (this.isVisualizing) return;
        
        // Clear path first if clicking new nodes
        if (!this.startNode) {
            this.startNode = node;
            node.isStart = true;
            node.element.classList.add('start');
        } else if (!this.endNode && node !== this.startNode) {
            this.endNode = node;
            node.isEnd = true;
            node.element.classList.add('end');
        } else if (node !== this.startNode && node !== this.endNode) {
            node.isWall = !node.isWall;
            node.element.classList.toggle('wall');
        }
    }
    
    handleMouseEnter(node) {
        if (this.isDrawing && !this.isVisualizing && node !== this.startNode && node !== this.endNode) {
            node.isWall = true;
            node.element.classList.add('wall');
        }
    }
    
    handleRightClick(node) {
        if (this.isVisualizing) return;
        if (node !== this.startNode && node !== this.endNode) {
            node.isWeight = !node.isWeight;
            node.element.classList.toggle('weight');
        }
    }
    
    clearPath() {
        if (this.isVisualizing) return;
        
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const node = this.grid[row][col];
                node.isVisited = false;
                node.isPath = false;
                node.distance = Infinity;
                node.parent = null;
                node.weight = node.isWeight ? 5 : 1;
                
                node.element.classList.remove('visited', 'path');
            }
        }
        
        this.visitedCount = 0;
        this.updateStats();
    }
    
    reset() {
        if (this.isVisualizing) return;
        this.createGrid();
        this.updateStats('Ready');
    }
    
    async visualize() {
        if (!this.startNode || !this.endNode) {
            alert('Please select Start and End nodes first!');
            return;
        }
        
        if (this.isVisualizing) return;
        
        this.isVisualizing = true;
        this.btnVisualize.disabled = true;
        this.btnRandom.disabled = true;
        this.btnClearPath.disabled = true;
        this.btnReset.disabled = true;
        
        // Clear previous path
        this.clearPath();
        
        this.updateStats('Running', 'running');
        
        const algorithm = this.algoSelect.value;
        const startTime = performance.now();
        let pathFound = false;
        
        if (algorithm === 'bfs') {
            pathFound = await this.bfs();
        } else if (algorithm === 'dfs') {
            pathFound = await this.dfs();
        } else if (algorithm === 'dijkstra') {
            pathFound = await this.dijkstra();
        }
        
        const endTime = performance.now();
        const executionTime = Math.round(endTime - startTime);
        
        this.statTime.textContent = executionTime + 'ms';
        
        if (pathFound) {
            this.updateStats('Success', 'success');
        } else {
            this.updateStats('No Path!', 'error');
        }
        
        this.isVisualizing = false;
        this.btnVisualize.disabled = false;
        this.btnRandom.disabled = false;
        this.btnClearPath.disabled = false;
        this.btnReset.disabled = false;
    }
    
    // ==================== BFS Algorithm ====================
    async bfs() {
        const queue = [this.startNode];
        const visited = new Set();
        visited.add(this.startNode);
        
        while (queue.length > 0) {
            const current = queue.shift();
            
            if (current === this.endNode) {
                await this.reconstructPath();
                return true;
            }
            
            const neighbors = this.getNeighbors(current);
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor) && !neighbor.isWall) {
                    visited.add(neighbor);
                    neighbor.parent = current;
                    neighbor.isVisited = true;
                    neighbor.element.classList.add('visited');
                    this.visitedCount++;
                    this.statVisited.textContent = this.visitedCount;
                    
                    await this.sleep(this.getDelay());
                    queue.push(neighbor);
                }
            }
        }
        
        return false;
    }
    
    // ==================== DFS Algorithm ====================
    async dfs() {
        const stack = [this.startNode];
        const visited = new Set();
        visited.add(this.startNode);
        
        while (stack.length > 0) {
            const current = stack.pop();
            
            if (current === this.endNode) {
                await this.reconstructPath();
                return true;
            }
            
            const neighbors = this.getNeighbors(current);
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor) && !neighbor.isWall) {
                    visited.add(neighbor);
                    neighbor.parent = current;
                    neighbor.isVisited = true;
                    neighbor.element.classList.add('visited');
                    this.visitedCount++;
                    this.statVisited.textContent = this.visitedCount;
                    
                    await this.sleep(this.getDelay());
                    stack.push(neighbor);
                }
            }
        }
        
        return false;
    }
    
    // ==================== Dijkstra Algorithm ====================
    async dijkstra() {
        // Reset distances
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                this.grid[row][col].distance = Infinity;
            }
        }
        
        this.startNode.distance = 0;
        
        const visited = new Set();
        const pq = [{ node: this.startNode, distance: 0 }];
        
        while (pq.length > 0) {
            // Sort to get minimum distance (simple priority queue)
            pq.sort((a, b) => a.distance - b.distance);
            const { node: current } = pq.shift();
            
            if (visited.has(current)) continue;
            visited.add(current);
            
            if (current.isWall) continue;
            
            current.isVisited = true;
            current.element.classList.add('visited');
            this.visitedCount++;
            this.statVisited.textContent = this.visitedCount;
            
            await this.sleep(this.getDelay());
            
            if (current === this.endNode) {
                await this.reconstructPath();
                return true;
            }
            
            const neighbors = this.getNeighbors(current);
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor) && !neighbor.isWall) {
                    const newDist = current.distance + neighbor.weight;
                    if (newDist < neighbor.distance) {
                        neighbor.distance = newDist;
                        neighbor.parent = current;
                        pq.push({ node: neighbor, distance: newDist });
                    }
                }
            }
        }
        
        return false;
    }
    
    getNeighbors(node) {
        const neighbors = [];
        const { row, col } = node;
        
        // Up
        if (row > 0) neighbors.push(this.grid[row - 1][col]);
        // Down
        if (row < this.gridSize - 1) neighbors.push(this.grid[row + 1][col]);
        // Left
        if (col > 0) neighbors.push(this.grid[row][col - 1]);
        // Right
        if (col < this.gridSize - 1) neighbors.push(this.grid[row][col + 1]);
        
        return neighbors;
    }
    
    async reconstructPath() {
        const path = [];
        let current = this.endNode;
        
        while (current !== this.startNode) {
            path.push(current);
            current = current.parent;
        }
        
        // Reverse to get path from start to end
        path.reverse();
        
        let pathLength = 0;
        for (const node of path) {
            if (node !== this.endNode) {
                node.isPath = true;
                node.element.classList.remove('visited');
                node.element.classList.add('path');
                pathLength += node.weight;
                
                await this.sleep(this.getDelay() * 2);
            }
        }
        
        this.statPath.textContent = pathLength;
    }
    
    generateRandomMaze() {
        if (this.isVisualizing) return;
        
        this.createGrid();
        
        // Place random start and end
        const startRow = Math.floor(Math.random() * (this.gridSize / 3));
        const startCol = Math.floor(Math.random() * this.gridSize);
        this.startNode = this.grid[startRow][startCol];
        this.startNode.isStart = true;
        this.startNode.element.classList.add('start');
        
        const endRow = this.gridSize - 1 - Math.floor(Math.random() * (this.gridSize / 3));
        const endCol = Math.floor(Math.random() * this.gridSize);
        this.endNode = this.grid[endRow][endCol];
        this.endNode.isEnd = true;
        this.endNode.element.classList.add('end');
        
        // Generate walls randomly
        for (let row = 0; row < this.gridSize; row++) {
            for (let col = 0; col < this.gridSize; col++) {
                const node = this.grid[row][col];
                if (node !== this.startNode && node !== this.endNode) {
                    // 30% chance of wall
                    if (Math.random() < 0.3) {
                        node.isWall = true;
                        node.element.classList.add('wall');
                    }
                    // 5% chance of weight
                    else if (Math.random() < 0.05) {
                        node.isWeight = true;
                        node.weight = 5;
                        node.element.classList.add('weight');
                    }
                }
            }
        }
    }
    
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    updateStats(status = 'Ready', statusClass = '') {
        this.statVisited.textContent = this.visitedCount;
        
        if (!this.startNode || !this.endNode) {
            this.statPath.textContent = '0';
        }
        
        this.statStatus.textContent = status;
        this.statStatus.className = 'stat-value status ' + statusClass;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new PathFinder();
});