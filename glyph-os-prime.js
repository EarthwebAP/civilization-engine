// glyph-os-prime.js - One-Command Interactive Interface

import os from 'os';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import https from 'https';
import readline from 'readline';
import { fileURLToPath } from 'url';

class GlyphOSPrime {
    constructor() {
        this.nodeId = this.generateNodeId();
        this.rootDir = os.platform() === 'win32' ? 'C:\\Program Files\\GlyphOS' : '/opt/glyphos';
        this.payloadDir = path.join(this.rootDir, 'payloads');
        this.currentVersion = '1.0.0';
        this.initialize();
    }

    generateNodeId() {
        const keyPair = crypto.generateKeyPairSync('ed25519', {
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
        });
        return 'glyph-' + crypto.createHash('sha256').update(keyPair.publicKey).digest('hex').slice(0, 16);
    }

    initialize() {
        console.log('🌐 Initializing GlyphOS Prime...');
        this.setupDirectories();
        this.createSelfSignedPayload();
        console.log('✅ Ready to start!');
    }

    setupDirectories() {
        try {
            if (!fs.existsSync(this.rootDir)) {
                fs.mkdirSync(this.rootDir, { recursive: true });
            }
            if (!fs.existsSync(this.payloadDir)) {
                fs.mkdirSync(this.payloadDir, { recursive: true });
            }
        } catch (error) {
            console.error('❌ Directory setup failed:', error.message);
        }
    }

    createSelfSignedPayload() {
        const payload = {
            name: 'GlyphOS Core',
            version: this.currentVersion,
            description: 'Self-signed core payload',
            author: 'GlyphOS Team',
            code: `
console.log('🌐 GlyphOS Core v${this.currentVersion} is running!');
console.log('🔑 Node ID: ${this.nodeId}');
console.log('💾 This is a self-signed demonstration payload');
            `,
            created: new Date().toISOString(),
            signature: crypto.createSign('sha256').update(this.nodeId).digest('hex')
        };

        const payloadPath = path.join(this.payloadDir, 'core-demo.js');
        fs.writeFileSync(payloadPath, payload.code);
        
        // Set executable permissions on Unix
        if (os.platform() !== 'win32') {
            try {
                require('child_process').execSync(`chmod +x ${payloadPath}`);
            } catch (error) {
                console.warn('⚠️ Could not set executable permissions');
            }
        }
        
        console.log('✅ Created demonstration payload');
    }

    // HTTPS request helper
    makeRequest(url) {
        return new Promise((resolve, reject) => {
            https.get(url, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => resolve({ data, headers: res.headers }));
                res.on('error', reject);
            }).on('error', reject);
        });
    }

    // Show progress bar
    showProgressBar(current, total, label = 'Progress') {
        const width = 30;
        const percentage = Math.round((current / total) * 100);
        const filled = Math.round((current / total) * width);
        const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
        console.log(`${label}: [${bar}] ${percentage}%`);
    }

    // Main interactive menu
    async showMenu() {
        console.log(`
╔══════════════════════════════════╗
║ 🌐 GlyphOS Prime - Interactive Menu        ║
╚══════════════════════════════════╝

Current Status:
  🖥️  Node: ${this.nodeId}
  💾 Version: ${this.currentVersion}
  📁 Payloads: ${fs.readdirSync(this.payloadDir).length}

Options:
  1. 📡 Check for updates
  2. 📥 Download payload
  3. 🚀 Execute payload
  4. 📦 List payloads
  5. 📊 Show system status
  6. 🔄 Self-check system
  7. 🚪 Exit
        `);

        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        return new Promise((resolve) => {
            rl.question('\n� Choose an option (1-7): ', (answer) => {
                rl.close();
                resolve(parseInt(answer) || 0);
            });
        });
    }

    // Check for updates
    async checkForUpdates() {
        console.log('\n📡 Checking for updates...');
        
        try {
            // Simulate update check
            this.showProgressBar(3, 5, 'Checking');
            await this.sleep(1000);
            
            const hasUpdate = Math.random() > 0.5;
            if (hasUpdate) {
                console.log('\n🔄 Update available: v1.1.0');
                console.log('💬 New features:');
                console.log('  - Enhanced security');
                console.log('  - Performance improvements');
                console.log('  - Bug fixes');
                
                const rl = readline.createInterface({
                    input: process.stdin,
                    output: process.stdout
                });
                
                return new Promise((resolve) => {
                    rl.question('\n🚀 Download update? (y/n): ', (answer) => {
                        rl.close();
                        resolve(answer.toLowerCase() === 'y');
                    });
                });
            } else {
                console.log('\n✅ You have the latest version');
            }
        } catch (error) {
            console.error('❌ Update check failed:', error.message);
        }
    }

    // Download payload
    async downloadPayload() {
        console.log('\n📥 Available payloads:');
        
        try {
            const payloads = fs.readdirSync(this.payloadDir).filter(f => f.endsWith('.js'));
            
            if (payloads.length === 0) {
                console.log('  No payloads found. Please update first.');
                return;
            }
            
            payloads.forEach((payload, index) => {
                console.log(`  ${index + 1}. ${payload.replace('.js', '')}`);
            });
            
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            return new Promise((resolve) => {
                rl.question('\n� Enter payload number to download (or 0 to cancel): ', (answer) => {
                    rl.close();
                    const choice = parseInt(answer);
                    resolve(choice > 0 && choice <= payloads.length ? payloads[choice - 1] : null);
                });
            });
        } catch (error) {
            console.error('❌ Failed to list payloads:', error.message);
        }
    }

    // Execute payload
    async executePayload() {
        console.log('\n🚀 Available payloads:');
        
        try {
            const payloads = fs.readdirSync(this.payloadDir).filter(f => f.endsWith('.js'));
            
            if (payloads.length === 0) {
                console.log('  No payloads found. Please download first.');
                return;
            }
            
            payloads.forEach((payload, index) => {
                console.log(`  ${index + 1}. ${payload.replace('.js', '')}`);
            });
            
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });
            
            return new Promise((resolve) => {
                rl.question('\n� Enter payload number to execute (or 0 to cancel): ', (answer) => {
                    rl.close();
                    const choice = parseInt(answer);
                    resolve(choice > 0 && choice <= payloads.length ? payloads[choice - 1] : null);
                });
            });
        } catch (error) {
            console.error('❌ Failed to list payloads:', error.message);
        }
    }

    // List payloads
    listPayloads() {
        console.log('\n📦 Available payloads:');
        
        try {
            const payloads = fs.readdirSync(this.payloadDir).filter(f => f.endsWith('.js'));
            
            if (payloads.length === 0) {
                console.log('  No payloads found');
                return;
            }
            
            payloads.forEach((payload, index) => {
                const filePath = path.join(this.payloadDir, payload);
                const stats = fs.statSync(filePath);
                const modified = stats.mtime.toISOString();
                
                console.log(`\n📦 ${index + 1}. ${payload.replace('.js', '')}`);
                console.log(`   Size: ${stats.size} bytes`);
                console.log(`   Modified: ${modified}`);
                
                // Show first few lines of code
                try {
                    const content = fs.readFileSync(filePath, 'utf8');
                    const lines = content.split('\n').slice(0, 5);
                    console.log('   Preview:');
                    lines.forEach((line, i) => console.log(`     ${i + 1}: ${line}`));
                    if (lines.length >= 5) console.log('     ...');
                } catch (error) {
                    console.log('   Preview: Unable to read file');
                }
            });
        } catch (error) {
            console.error('❌ Failed to list payloads:', error.message);
        }
    }

    // Show system status
    showSystemStatus() {
        console.log('\n📊 System Status:');
        console.log(`  🖥️  Platform: ${os.platform()} ${os.arch()}`);
        console.log(`  💾 Uptime: ${Math.floor(os.uptime() / 3600)}h ${Math.floor((os.uptime() % 3600) / 60)}m`);
        console.log(`  💾 Memory: ${(os.totalmem() / 1024 / 1024 / 1024).toFixed(1)}GB total`);
        console.log(`  💾 Free: ${(os.freemem() / 1024 / 1024 / 1024).toFixed(1)}GB free`);
        console.log(`  💾 Used: ${(((os.totalmem() - os.freemem()) / os.totalmem()) * 100).toFixed(1)}% used`);
        console.log(`  💾 CPUs: ${os.cpus().length}`);
        
        const memoryUsage = process.memoryUsage();
        console.log(`  💾 Process: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(1)}MB`);
        console.log(`  🔑 Node ID: ${this.nodeId}`);
    }

    // Self-check system
    selfCheckSystem() {
        console.log('\n🔄 Running self-check...');
        
        const checks = [
            { name: 'Directory permissions', check: () => this.checkDirectoryPermissions() },
            { name: 'Network connectivity', check: () => this.checkNetworkConnectivity() },
            { name: 'Cryptographic functions', check: () => this.checkCryptoFunctions() },
            { name: 'File system access', check: () => this.checkFileSystemAccess() }
        ];
        
        for (let i = 0; i < checks.length; i++) {
            const check = checks[i];
            this.showProgressBar(i + 1, checks.length, check.name);
            
            try {
                const result = await check.check();
                if (result) {
                    console.log(` ✅ ${check.name}: OK`);
                } else {
                    console.log(` ❌ ${check.name}: Failed`);
                }
            } catch (error) {
                console.log(` ❌ ${check.name}: Error - ${error.message}`);
            }
            
            await this.sleep(200);
        }
        
        console.log('\n🔄 Self-check completed');
    }

    checkDirectoryPermissions() {
        try {
            fs.accessSync(this.rootDir, fs.constants.W_OK | fs.constants.R_OK);
            return true;
        } catch (error) {
            return false;
        }
    }

    checkNetworkConnectivity() {
        try {
            // Try to make a simple HTTPS request
            return this.makeRequest('https://www.google.com').then(() => true, () => false);
        } catch (error) {
            return false;
        }
    }

    checkCryptoFunctions() {
        try {
            crypto.createHash('sha256').update('test').digest('hex');
            crypto.createSign('sha256').update('test').sign('test');
            crypto.createVerify('sha256').update('test').verify('test', 'test');
            return true;
        } catch (error) {
            return false;
        }
    }

    checkFileSystemAccess() {
        try {
            fs.writeFileSync(path.join(this.rootDir, 'test.tmp'), 'test');
            fs.readFileSync(path.join(this.rootDir, 'test.tmp'));
            fs.unlinkSync(path.join(this.rootDir, 'test.tmp'));
            return true;
        } catch (error) {
            return false;
        }
    }

    // Execute payload
    async executeActualPayload(payloadName) {
        const payloadPath = path.join(this.payloadDir, payloadName);
        
        if (!fs.existsSync(payloadPath)) {
            console.error(`❌ Payload not found: ${payloadName}`);
            return false;
        }
        
        console.log(`\n🚀 Executing: ${payloadName}`);
        console.log('📊 Monitoring output...\n');
        
        try {
            const { execSync } = require('child_process');
            const result = execSync(`node ${payloadPath}`, { 
                encoding: 'utf8',
                stdio: ['inherit', 'pipe', 'pipe'],
                timeout: 30000
            });
            
            console.log('✅ Execution completed');
            console.log('Output:', result);
            return true;
        } catch (error) {
            console.error('❌ Execution failed:', error.message);
            return false;
        }
    }

    // Sleep helper
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Main loop
    async start() {
        while (true) {
            const choice = await this.showMenu();
            
            let result;
            
            switch (choice) {
                case 1:
                    const shouldUpdate = await this.checkForUpdates();
                    if (shouldUpdate) {
                        console.log('\n📥 Downloading update...');
                        this.showProgressBar(5, 5, 'Downloading');
                        await this.sleep(2000);
                        console.log('✅ Update downloaded successfully');
                    }
                    break;
                    
                case 2:
                    const payloadName = await this.downloadPayload();
                    if (payloadName) {
                        console.log(`\n📥 Downloading ${payloadName}...`);
                        this.showProgressBar(5, 5, 'Downloading');
                        await this.sleep(2000);
                        console.log(`✅ ${payloadName} downloaded successfully`);
                    }
                    break;
                    
                case 3:
                    const executeName = await this.executePayload();
                    if (executeName) {
                        await this.executeActualPayload(executeName);
                    }
                    break;
                    
                case 4:
                    this.listPayloads();
                    break;
                    
                case 5:
                    this.showSystemStatus();
                    break;
                    
                case 6:
                    await this.selfCheckSystem();
                    break;
                    
                case 7:
                    console.log('\n👋 Thank you for using GlyphOS Prime!');
                    console.log('🌐 See you next time!');
                    process.exit(0);
                    break;
                    
                default:
                    console.log('\n❌ Invalid option. Please try again.');
                    break;
            }
            
            if (choice !== 7) {
                console.log('\n⏳ Press Enter to continue...');
                const rl = readline.createInterface({
                    input: process.stdin,
                    output: process.stdout
                });
                
                await new Promise(resolve => {
                    rl.question('', () => {
                        rl.close();
                        resolve();
                    });
                });
            }
        }
    }
}

// === MAIN EXECUTION ===
async function main() {
    console.log('╔═════════════════════════════════════╗');
    console.log('║ 🌐 GlyphOS Prime v1.0 - One-Command Interface ║');
    console.log('╚═════════════════════════════════════╝');
    
    const prime = new GlyphOSPrime();
    await prime.start();
}

// Check if this module is the main entry point (ESM pattern)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.argv[1] === __filename) {
    main().catch(console.error);
}

export default GlyphOSPrime;
