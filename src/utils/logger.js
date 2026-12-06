
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
};

class Logger {
  constructor() {
    this.logsDir = path.join(__dirname, '..', '..', 'logs');
    this.ensureLogsDirectory();
  }

  ensureLogsDirectory() {
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
  }

  normalizeMeta(meta) {
    if (meta instanceof Error) {
      return {
        name: meta.name,
        message: meta.message,
        stack: meta.stack,
      };
    }

    if (meta === undefined || meta === null) {
      return {};
    }

    if (typeof meta === 'object') {
      return meta;
    }

    return { details: String(meta) };
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const normalizedMeta = this.normalizeMeta(meta);

    const metaStr = Object.keys(normalizedMeta).length > 0
      ? JSON.stringify(normalizedMeta)
      : '';

    return `[${timestamp}] [${level}] ${message} ${metaStr}`.trim();
  }

  writeToFile(level, message, meta) {
    const logFile = path.join(this.logsDir, `${level.toLowerCase()}.log`);
    const formattedMessage = this.formatMessage(level, message, meta);

    fs.appendFile(logFile, formattedMessage + '\n', (err) => {
      if (err) {
        console.error('Failed to write to log file:', err);
      }
    });
  }

  log(level, message, meta = {}) {
    const formattedMessage = this.formatMessage(level, message, meta);

    if (level === LOG_LEVELS.ERROR) {
      console.error(formattedMessage);
    } else if (level === LOG_LEVELS.WARN) {
      console.warn(formattedMessage);
    } else {
      console.log(formattedMessage);
    }

    if (process.env.NODE_ENV !== 'test') {
      this.writeToFile(level, message, meta);
    }
  }

  error(message, meta) {
    this.log(LOG_LEVELS.ERROR, message, meta);
  }

  warn(message, meta) {
    this.log(LOG_LEVELS.WARN, message, meta);
  }

  info(message, meta) {
    this.log(LOG_LEVELS.INFO, message, meta);
  }

  debug(message, meta) {
    if (process.env.NODE_ENV === 'development') {
      this.log(LOG_LEVELS.DEBUG, message, meta);
    }
  }
}

export const logger = new Logger();
