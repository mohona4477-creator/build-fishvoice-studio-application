/**
 * Process management utilities for Fish Speech engine
 */

const { spawn } = require('child_process');
const EventEmitter = require('events');
const logger = require('./logger');

class ProcessManager extends EventEmitter {
  constructor() {
    super();
    this.process = null;
    this.isRunning = false;
    this.startTime = null;
    this.logs = [];
    this.maxLogs = 1000;
  }

  /**
   * Start a process
   * @param {string} command - Command to run
   * @param {Array<string>} args - Command arguments
   * @param {Object} options - Spawn options
   * @returns {Promise<void>}
   */
  async start(command, args = [], options = {}) {
    if (this.isRunning) {
      throw new Error('Process is already running');
    }

    return new Promise((resolve, reject) => {
      const timeout = options.timeout || 90000;
      const readyPattern = options.readyPattern || /running|started|ready/i;

      logger.info(`Starting process: ${command} ${args.join(' ')}`);

      this.process = spawn(command, args, {
        cwd: options.cwd,
        env: { ...process.env, ...options.env },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let timeoutId = setTimeout(() => {
        reject(new Error('Process start timeout'));
        this.stop();
      }, timeout);

      this.process.stdout.on('data', (data) => {
        const output = data.toString();
        this.addLog('stdout', output);
        this.emit('stdout', output);

        if (readyPattern.test(output)) {
          clearTimeout(timeoutId);
          this.isRunning = true;
          this.startTime = Date.now();
          this.emit('ready');
          resolve();
        }
      });

      this.process.stderr.on('data', (data) => {
        const output = data.toString();
        this.addLog('stderr', output);
        this.emit('stderr', output);

        // Some processes output to stderr even when running correctly
        if (readyPattern.test(output)) {
          clearTimeout(timeoutId);
          this.isRunning = true;
          this.startTime = Date.now();
          this.emit('ready');
          resolve();
        }
      });

      this.process.on('error', (error) => {
        clearTimeout(timeoutId);
        this.isRunning = false;
        this.emit('error', error);
        reject(error);
      });

      this.process.on('close', (code) => {
        clearTimeout(timeoutId);
        this.isRunning = false;
        this.process = null;
        this.emit('close', code);
        logger.info(`Process exited with code ${code}`);
      });
    });
  }

  /**
   * Stop the process
   * @param {string} signal - Kill signal (default: SIGTERM)
   * @returns {Promise<void>}
   */
  async stop(signal = 'SIGTERM') {
    if (!this.process) {
      return;
    }

    return new Promise((resolve) => {
      const forceKillTimeout = setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 5000);

      this.process.once('close', () => {
        clearTimeout(forceKillTimeout);
        this.isRunning = false;
        this.process = null;
        this.startTime = null;
        resolve();
      });

      this.process.kill(signal);
    });
  }

  /**
   * Restart the process
   * @param {string} command - Command to run
   * @param {Array<string>} args - Command arguments
   * @param {Object} options - Spawn options
   */
  async restart(command, args, options) {
    await this.stop();
    await this.start(command, args, options);
  }

  /**
   * Get uptime in seconds
   * @returns {number|null}
   */
  getUptime() {
    if (!this.startTime) return null;
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  /**
   * Add log entry
   * @param {string} type - Log type (stdout/stderr)
   * @param {string} content - Log content
   */
  addLog(type, content) {
    this.logs.push({
      type,
      content,
      timestamp: new Date().toISOString(),
    });

    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  /**
   * Get recent logs
   * @param {number} count - Number of logs to return
   * @returns {Array}
   */
  getLogs(count = 100) {
    return this.logs.slice(-count);
  }

  /**
   * Clear logs
   */
  clearLogs() {
    this.logs = [];
  }
}

module.exports = ProcessManager;
