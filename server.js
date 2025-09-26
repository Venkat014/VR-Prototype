const express = require('express');
const bodyParser = require('body-parser');
const https = require('https');
const path = require('path'); // Not strictly needed, but good practice
const { console } = require('inspector');

const app = express();
const PORT = 3001; // Standard for Node/Express
const SKETCHFAB_TOKEN = "458a385b9ed847168d78c534f02851c9"; // WARNING: This token should be in a .env file!
const SKETCHFAB_BASE_URL = "https://sketchfab.com/3d-models/";

// --- Middleware ---
// To parse JSON data from the client's POST request
app.use(bodyParser.json());

// --- 1. Combined CSS for the Main HTML Page ---
const EMBEDDED_CSS = `
    /* Basic Reset */
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
        font-family: 'Arial', sans-serif;
        background-color: #0d1117; /* Dark background */
        color: #e6edf3;
        min-height: 100vh;
        overflow-x: hidden;
    }

    /* Background Effects */
    .grid-background {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-image: linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px),
                          linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
        background-size: 40px 40px;
        z-index: -2;
        opacity: 0.5;
    }

    .floating-orbs {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: -1;
    }

    .orb {
        position: absolute;
        width: 150px;
        height: 150px;
        border-radius: 50%;
        filter: blur(80px);
        opacity: 0.6;
        animation: float 20s infinite ease-in-out;
    }

    .orb-1 { background: radial-gradient(#0077ff, #001f40); top: 10%; left: 10%; animation-delay: 0s; }
    .orb-2 { background: radial-gradient(#ff00aa, #4d0033); bottom: 15%; right: 5%; animation-delay: 6s; }
    .orb-3 { background: radial-gradient(#00ff88, #004d29); top: 50%; left: 80%; animation-delay: 12s; }

    @keyframes float {
        0% { transform: translate(0, 0); }
        50% { transform: translate(20px, 30px); }
        100% { transform: translate(0, 0); }
    }

    /* Header and Navigation */
    header {
        padding: 20px 5%;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(5px);
        position: sticky;
        top: 0;
        z-index: 10;
        background: rgba(13, 17, 23, 0.9);
    }

    nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        max-width: 1200px;
        margin: 0 auto;
    }

    .logo {
        font-size: 1.8em;
        font-weight: bold;
        color: #00ff88;
        letter-spacing: 1px;
    }

    .nav-links {
        list-style: none;
        display: flex;
    }

    .nav-links li a {
        color: #e6edf3;
        text-decoration: none;
        padding: 10px 15px;
        transition: color 0.3s, background-color 0.3s;
        border-radius: 4px;
    }

    .nav-links li a:hover {
        color: #00ff88;
        background-color: rgba(0, 255, 136, 0.1);
    }

    /* Page Structure */
    .page {
        display: none;
        padding: 40px 5%;
        max-width: 1200px;
        margin: 0 auto;
    }

    .page.active {
        display: block;
    }

    /* Hero Section */
    .hero {
        text-align: center;
        padding: 100px 0;
        margin-bottom: 50px;
        border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
    }

    .hero-title {
        font-size: 3.5em;
        margin-bottom: 20px;
        background: linear-gradient(90deg, #0077ff, #00ff88);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }

    .hero-subtitle {
        font-size: 1.2em;
        max-width: 700px;
        margin: 0 auto 30px;
        color: #b3bcc5;
    }

    .cta-primary {
        display: inline-block;
        padding: 12px 30px;
        background-color: #00ff88;
        color: #0d1117;
        text-decoration: none;
        border-radius: 50px;
        font-weight: bold;
        transition: transform 0.3s, box-shadow 0.3s;
    }

    .cta-primary:hover {
        transform: translateY(-3px);
        box-shadow: 0 5px 15px rgba(0, 255, 136, 0.4);
    }

    /* Topic Grid */
    .section-header {
        text-align: center;
        margin-bottom: 50px;
    }

    .section-title {
        font-size: 2.5em;
        margin-bottom: 10px;
        color: #0077ff;
    }

    .section-subtitle {
        color: #b3bcc5;
    }

    .topics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 30px;
    }

    .topic-card {
        background-color: #161b22;
        padding: 30px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        text-align: center;
        cursor: pointer;
        transition: transform 0.3s, box-shadow 0.3s;
    }

    .topic-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 20px rgba(0, 0, 0, 0.5);
    }

    .topic-icon {
        font-size: 3em;
        display: block;
        margin-bottom: 15px;
    }

    .topic-title {
        font-size: 1.5em;
        margin-bottom: 10px;
        color: #00ff88;
    }

    .topic-description {
        color: #b3bcc5;
        margin-bottom: 15px;
    }

    .topic-examples {
        font-size: 0.9em;
        color: #58a6ff;
        font-style: italic;
    }

    /* Topic Detail Pages */
    .topic-detail {
        padding-top: 50px;
    }

    .back-button {
        display: inline-block;
        margin-bottom: 30px;
        cursor: pointer;
        color: #00ff88;
        transition: color 0.2s;
        font-weight: bold;
    }

    .back-button:hover {
        color: #0077ff;
    }

    .topic-header {
        text-align: center;
        margin-bottom: 40px;
    }

    .topic-header-icon {
        font-size: 4em;
        margin-bottom: 10px;
    }

    .topic-header-title {
        font-size: 3em;
        color: #e6edf3;
        margin-bottom: 10px;
    }

    .input-panel {
        background-color: #161b22;
        padding: 30px;
        border-radius: 8px;
        max-width: 600px;
        margin: 0 auto;
        border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .input-label {
        display: block;
        margin-bottom: 10px;
        font-weight: bold;
        color: #00ff88;
    }

    .text-input {
        width: 100%;
        padding: 12px;
        margin-bottom: 20px;
        border-radius: 4px;
        border: 1px solid #30363d;
        background-color: #0d1117;
        color: #e6edf3;
        font-size: 1em;
    }

    .text-input:focus {
        border-color: #00ff88;
        outline: none;
        box-shadow: 0 0 5px rgba(0, 255, 136, 0.5);
    }

    .generate-button {
        width: 100%;
        padding: 15px;
        background-color: #0077ff;
        color: white;
        border: none;
        border-radius: 4px;
        font-size: 1.1em;
        font-weight: bold;
        cursor: pointer;
        transition: background-color 0.3s;
    }

    .generate-button:hover:not(:disabled) {
        background-color: #0056cc;
    }

    .generate-button:disabled {
        background-color: #30363d;
        cursor: not-allowed;
    }

    /* Placeholder for Results */
    #ar-results {
        margin-top: 40px;
        padding: 20px;
        background-color: #161b22;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        text-align: center;
    }
    
    .model-card {
        margin-bottom: 20px;
        padding: 15px;
        background-color: #0d1117;
        border-radius: 6px;
        border: 1px solid #30363d;
    }
    .model-card h3 {
        color: #00ff88;
        margin-bottom: 10px;
    }
    iframe {
        width: 100%;
        height: 500px;
        border: none;
        border-radius: 4px;
    }
`;

// --- 2. Combined HTML Content for the Frontend ---
const FRONTEND_HTML = (css) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ScienceAR - Transform Science into 3D Reality</title>
    <style>${css}</style>
</head>
<body>
    <div class="grid-background"></div>
    <div class="floating-orbs">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="orb orb-3"></div>
    </div>
    <header>
        <nav>
            <div class="logo">ScienceVR</div>
            <ul class="nav-links">
                <li><a href="#home">Home</a></li>
                <li><a href="#features">Features</a></li>
                <li><a href="#about">About</a></li>
                <li><a href="#contact">Contact</a></li>
            </ul>
        </nav>
    </header>
    <div class="page active" id="home-page">
        <section class="hero" id="home">
            <div class="hero-content">
                <h1 class="hero-title">Science Meets Reality</h1>
                <p class="hero-subtitle">Transform complex scientific concepts into stunning 3D VR experiences. Visualize molecules, explore physics, understand biology like never before.</p>
                <div>
                    <a href="#demo" class="cta-primary">
                        <span>🚀 Start Creating</span>
                    </a>
                </div>
            </div>
        </section>
        <section class="demo-section" id="demo">
            <div class="section-header">
                <h2 class="section-title">Choose Your Science Field</h2>
                <p class="section-subtitle">Select your area of interest and start creating incredible 3D VR visualizations</p>
            </div>
            <div class="topics-grid">
                <div class="topic-card" onclick="showTopicPage('physics')">
                    <span class="topic-icon">⚛</span>
                    <h3 class="topic-title">Physics</h3>
                    <p class="topic-description">Explore quantum mechanics, electromagnetic fields, wave functions, and fundamental forces in stunning 3D detail.</p>
                    <p class="topic-examples">E=mc², Wave Functions, Particle Physics, Quantum States</p>
                </div>
                <div class="topic-card" onclick="showTopicPage('chemistry')">
                    <span class="topic-icon">🧪</span>
                    <h3 class="topic-title">Chemistry</h3>
                    <p class="topic-description">Visualize molecular structures, chemical bonds, reactions, and periodic elements with atomic precision.</p>
                    <p class="topic-examples">Molecular Models, Chemical Bonds, Reaction Mechanisms, Crystal Structures</p>
                </div>
                <div class="topic-card" onclick="showTopicPage('biology')">
                    <span class="topic-icon">🧬</span>
                    <h3 class="topic-title">Biology</h3>
                    <p class="topic-description">Discover cellular structures, DNA sequences, protein folding, and biological processes in vivid 3D.</p>
                    <p class="topic-examples">DNA Helix, Cell Structures, Protein Synthesis, Neural Networks</p>
                </div>
                <div class="topic-card" onclick="showTopicPage('mathematics')">
                    <span class="topic-icon">📊</span>
                    <h3 class="topic-title">Mathematics</h3>
                    <p class="topic-description">Transform equations, geometric forms, and statistical data into interactive mathematical landscapes.</p>
                    <p class="topic-examples">3D Functions, Fractals, Geometric Theorems, Data Visualizations</p>
                </div>
            </div>
        </section>
    </div>
    <div class="page" id="physics-page">
        <div class="topic-detail">
            <div class="back-button" onclick="goHome()">← Back to Topics</div>
            <div class="topic-header">
                <div class="topic-header-icon">⚛</div>
                <h1 class="topic-header-title">Physics</h1>
                <p class="topic-header-desc">Describe your physics concept and generate a 3D VR model.</p>
            </div>
            <div class="input-panel">
                <label class="input-label">Physics Concept</label>
                <input type="text" id="physicsInput" class="text-input" placeholder="e.g., Show electromagnetic field lines around a moving charge"/>
                <button class="generate-button" id="generatePhysicsButton">Generate 3D Model</button>
            </div>
            <div id="physics-results" class="ar-results">
            </div>
        </div>
    </div>
    <div class="page" id="chemistry-page">
        <div class="topic-detail">
            <div class="back-button" onclick="goHome()">← Back to Topics</div>
            <div class="topic-header"><div class="topic-header-icon">🧪</div><h1 class="topic-header-title">Chemistry</h1><p class="topic-header-desc">Describe your chemistry concept and generate a 3D VR model.</p></div>
            <div class="input-panel">
                <label class="input-label">Chemistry Concept</label>
                <input type="text" id="chemistry-input" class="text-input" placeholder="e.g., Visualize the H2O molecule structure"/>
                <button class="generate-button" id="generatedChemistryButton">Generate 3D</button>
            </div>
            <div id="chemistry-results" class="ar-results">
            </div>
        </div>
    </div>
    <div class="page" id="biology-page">
        <div class="topic-detail">
            <div class="back-button" onclick="goHome()">← Back to Topics</div>
            <div class="topic-header"><div class="topic-header-icon">🧬</div><h1 class="topic-header-title">Biology</h1><p class="topic-header-desc">Describe your biology concept and generate a 3D VR model.</p></div>
            <div class="input-panel">
                <label class="input-label">Biology Concept</label>
                <input type="text" id="biology-input" class="text-input" placeholder="e.g., DNA double helix"/>
                <button class="generate-button" id="generatedBiologyButton">Generate 3D</button>
            </div>
            <div id="biology-results" class="ar-results">
            </div>
        </div>
    </div>
    <div class="page" id="mathematics-page">
        <div class="topic-detail">
            <div class="back-button" onclick="goHome()">← Back to Topics</div>
            <div class="topic-header"><div class="topic-header-icon">📊</div><h1 class="topic-header-title">Mathematics</h1><p class="topic-header-desc">Describe your mathematics concept and generate a 3D VR model.</p></div>
            <div class="input-panel">
                <label class="input-label">Mathematics Concept</label>
                <input type="text" id="mathematics-input" class="text-input" placeholder="e.g., Plot 3D function z = x² + y²"/>
                <button class="generate-button" id="generatedMathematicsButton">Generate 3D</button>
            </div>
            <div id="mathematics-results" class="ar-results">
            </div>
        </div>
    </div>

    <script>
        // --- Client-Side Routing Logic ---
        function showTopicPage(topic) {
            const pages = ['home', 'physics', 'chemistry', 'biology', 'mathematics'];
            pages.forEach(t => {
                const element = document.getElementById(t + '-page');
                if (element) {
                    element.classList.remove('active');
                }
            });
            const activePage = document.getElementById(topic + '-page');
            if (activePage) {
                activePage.classList.add('active');
            }
        }
        
        function goHome() {
            showTopicPage('home');
        }

        // --- Client-Side API Integration Logic (for Physics Page) ---
        const BACKEND_URL = '/find-3d-model'; // Relative path to the Express route

        document.getElementById('generatePhysicsButton').addEventListener('click', async () => {
            const userTopic = document.getElementById('physicsInput').value;
            const resultsContainer = document.getElementById('physics-results');
            const button = document.getElementById('generatePhysicsButton');
            
            if (!userTopic) {
                alert("Please enter a topic before generating the 3D models.");
                return;
            }
            
            // UI Feedback
            button.disabled = true;
            button.textContent = 'Generating... Please Wait';
            resultsContainer.innerHTML = '<h2>Searching Sketchfab for 3D Models...</h2>';

            try {
                const response = await fetch(BACKEND_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ topic: userTopic })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: 'Unknown server error.' }));
                    throw new Error(errorData.error || \`HTTP error! Status: \${response.status}\`);
                }

                const data = await response.json();
                
                if (data.models && data.models.length > 0) {
                    let html = '<h2>Top 5 3D Models Found:</h2>';
                    data.models.forEach(model => {
                        html += \`
                            <div class="model-card">
                                <h3>\${model.name}</h3>
                                <iframe 
                                    title="\${model.name} 3D Viewer" 
                                    width="100%" 
                                    height="400" 
                                    frameborder="0" 
                                    allow="autoplay; fullscreen; vr" 
                                    mozallowfullscreen="true" 
                                    webkitallowfullscreen="true"
                                    src="https://sketchfab.com/models/\${model.uid}/embed?autostart=0&ui_theme=dark&camera_controls=1">
                                </iframe>
                            </div>
                        \`;
                    });
                    resultsContainer.innerHTML = html;
                } else {
                    resultsContainer.innerHTML = '<h2>No 3D Models found for that concept. Try a different search!</h2>';
                }

            } catch (error) {
                console.error('Error during 3D model request:', error);
                resultsContainer.innerHTML = \`<div class="model-card" style="color: #ff4d4f;">Error: \${error.message}. Please check your server log.</div>\`;
            } finally {
                // Reset the button state
                button.disabled = false;
                button.textContent = 'Generate 3D Model';
            }
        });

        // chemistry
        document.getElementById('generatedChemistryButton').addEventListener('click', async () => {
            const userTopic = document.getElementById('chemistry-input').value;
            const resultsContainer = document.getElementById('chemistry-results');
            const button = document.getElementById('generatedChemistryButton');
            
            if (!userTopic) {
                alert("Please enter a topic before generating the 3D models.");
                return;
            }
            
            // UI Feedback
            button.disabled = true;
            button.textContent = 'Generating... Please Wait';
            resultsContainer.innerHTML = '<h2>Searching Sketchfab for 3D Models...</h2>';

            try {
                const response = await fetch(BACKEND_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ topic: userTopic })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: 'Unknown server error.' }));
                    throw new Error(errorData.error || \`HTTP error! Status: \${response.status}\`);
                }

                const data = await response.json();
                
                if (data.models && data.models.length > 0) {
                    let html = '<h2>Top 5 3D Models Found:</h2>';
                    data.models.forEach(model => {
                        html += \`
                            <div class="model-card">
                                <h3>\${model.name}</h3>
                                <iframe 
                                    title="\${model.name} 3D Viewer" 
                                    width="100%" 
                                    height="400" 
                                    frameborder="0" 
                                    allow="autoplay; fullscreen; vr" 
                                    mozallowfullscreen="true" 
                                    webkitallowfullscreen="true"
                                    src="https://sketchfab.com/models/\${model.uid}/embed?autostart=0&ui_theme=dark&camera_controls=1">
                                </iframe>
                            </div>
                        \`;
                    });
                    resultsContainer.innerHTML = html;
                } else {
                    resultsContainer.innerHTML = '<h2>No 3D Models found for that concept. Try a different search!</h2>';
                }

            } catch (error) {
                console.error('Error during 3D model request:', error);
                resultsContainer.innerHTML = \`<div class="model-card" style="color: #ff4d4f;">Error: \${error.message}. Please check your server log.</div>\`;
            } finally {
                // Reset the button state
                button.disabled = false;
                button.textContent = 'Generate 3D Model';
            }
        });

        //biology
        document.getElementById('generatedBiologyButton').addEventListener('click', async () => {
            const userTopic = document.getElementById('biology-input').value;
            const resultsContainer = document.getElementById('biology-results');
            const button = document.getElementById('generatedBiologyButton');
            
            if (!userTopic) {
                alert("Please enter a topic before generating the 3D models.");
                return;
            }
            
            // UI Feedback
            button.disabled = true;
            button.textContent = 'Generating... Please Wait';
            resultsContainer.innerHTML = '<h2>Searching Sketchfab for 3D Models...</h2>';

            try {
                const response = await fetch(BACKEND_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ topic: userTopic })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: 'Unknown server error.' }));
                    throw new Error(errorData.error || \`HTTP error! Status: \${response.status}\`);
                }

                const data = await response.json();
                
                if (data.models && data.models.length > 0) {
                    let html = '<h2>Top 5 3D Models Found:</h2>';
                    data.models.forEach(model => {
                        html += \`
                            <div class="model-card">
                                <h3>\${model.name}</h3>
                                <iframe 
                                    title="\${model.name} 3D Viewer" 
                                    width="100%" 
                                    height="400" 
                                    frameborder="0" 
                                    allow="autoplay; fullscreen; vr" 
                                    mozallowfullscreen="true" 
                                    webkitallowfullscreen="true"
                                    src="https://sketchfab.com/models/\${model.uid}/embed?autostart=0&ui_theme=dark&camera_controls=1">
                                </iframe>
                            </div>
                        \`;
                    });
                    resultsContainer.innerHTML = html;
                } else {
                    resultsContainer.innerHTML = '<h2>No 3D Models found for that concept. Try a different search!</h2>';
                }

            } catch (error) {
                console.error('Error during 3D model request:', error);
                resultsContainer.innerHTML = \`<div class="model-card" style="color: #ff4d4f;">Error: \${error.message}. Please check your server log.</div>\`;
            } finally {
                // Reset the button state
                button.disabled = false;
                button.textContent = 'Generate 3D Model';
            }
        });

        //mathematics
        document.getElementById('generatedMathematicsButton').addEventListener('click', async () => {
            const userTopic = document.getElementById('mathematics-input').value;
            const resultsContainer = document.getElementById('mathematics-results');
            const button = document.getElementById('generatedMathematicsButton');
            
            if (!userTopic) {
                alert("Please enter a topic before generating the 3D models.");
                return;
            }
            
            // UI Feedback
            button.disabled = true;
            button.textContent = 'Generating... Please Wait';
            resultsContainer.innerHTML = '<h2>Searching Sketchfab for 3D Models...</h2>';

            try {
                const response = await fetch(BACKEND_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ topic: userTopic })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: 'Unknown server error.' }));
                    throw new Error(errorData.error || \`HTTP error! Status: \${response.status}\`);
                }

                const data = await response.json();
                
                if (data.models && data.models.length > 0) {
                    let html = '<h2>Top 5 3D Models Found:</h2>';
                    data.models.forEach(model => {
                        html += \`
                            <div class="model-card">
                                <h3>\${model.name}</h3>
                                <iframe 
                                    title="\${model.name} 3D Viewer" 
                                    width="100%" 
                                    height="400" 
                                    frameborder="0" 
                                    allow="autoplay; fullscreen; vr" 
                                    mozallowfullscreen="true" 
                                    webkitallowfullscreen="true"
                                    src="https://sketchfab.com/models/\${model.uid}/embed?autostart=0&ui_theme=dark&camera_controls=1">
                                </iframe>
                            </div>
                        \`;
                    });
                    resultsContainer.innerHTML = html;
                } else {
                    resultsContainer.innerHTML = '<h2>No 3D Models found for that concept. Try a different search!</h2>';
                }

            } catch (error) {
                console.error('Error during 3D model request:', error);
                resultsContainer.innerHTML = \`<div class="model-card" style="color: #ff4d4f;">Error: \${error.message}. Please check your server log.</div>\`;
            } finally {
                // Reset the button state
                button.disabled = false;
                button.textContent = 'Generate 3D Model';
            }
        });
    </script>
</body>
</html>
`;


// --- 3. BACKEND API LOGIC (Sketchfab Fetch) ---

/**
 * Fetches models from the Sketchfab API based on a topic.
 * @param {string} topic - The search query.
 * @returns {Promise<Array<Object>>} - Promise that resolves to an array of model objects.
 */
function fetchModels(topic) {
    return new Promise((resolve, reject) => {
        const path = `/v3/search?type=models&q=${encodeURIComponent(topic)}&downloadable=true&sort_by=-relevance`;
        const options = {
            hostname: 'api.sketchfab.com',
            path: path,
            method: 'GET',
            // CORRECTED CODE for the Authorization header
            headers: {
                // Use the defined variable name inside the template literal
                'Authorization': `Token ${SKETCHFAB_TOKEN}` 
            }
        };
    
        const req = https.get(options, (res) => {
            let data = '';
            
            if (res.statusCode !== 200) {
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    reject(`API Error: Status ${res.statusCode}. Check token permissions. Server response: ${data}`);
                });
                return;
            }

            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    const models = (json.results || []).slice(0, 5).map(model => ({
                        name: model.name,
                        uid: model.uid
                    }));
                    resolve(models);
                } catch (e) {
                    reject("Error parsing JSON response from Sketchfab: " + e.message);
                }
            });
        });

        req.on('error', (err) => {
            reject(`Network/DNS Error: \${err.message}`);
        });
    });
}


// --- 4. EXPRESS ROUTES

// Route for the main application page
app.get('/', (req, res) => {
    // Serve the combined HTML with the embedded CSS
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(FRONTEND_HTML(EMBEDDED_CSS));
});

// Route to handle the client's API request
app.post('/find-3d-model', async (req, res) => {
    const { topic } = req.body;
    
    if (!topic) {
        return res.status(400).json({ error: "Missing 'topic' in request body." });
    }
    
    console.log(`[API] Received request for topic: \${topic}`);

    try {
        const models = await fetchModels(topic);
        // Send the found models back to the frontend
        res.status(200).json({ models: models, message: "Models fetched successfully." });

    } catch (error) {
        console.error("Sketchfab API Fetch Error:", error);
        // Send a 500 error response to the client
        res.status(500).json({ error: `Failed to fetch 3D models: \${error}` });
    }
});

app.listen(PORT, () => {
    console.log(`\nScienceAR Server is running!`);
    console.log(`Open your browser to: u001b[36mhttp://localhost:\${PORT}\u001b[39m`); // Cyan text for the URL
    // console.log(`Open your browser to: http://localhost:3000`)
    console.log(`\nNOTE: The Sketchfab API token is hardcoded. Use a .env file for production!`);
});

